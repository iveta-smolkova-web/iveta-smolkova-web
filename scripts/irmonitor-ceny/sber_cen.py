#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Nabídkové ceny z IRmonitoru pro okamžitý odhad na ivetasmolkova.cz.

Běží na Mac Mini jednou za noc (launchd, viz README.md vedle). Co dělá:

1. Stáhne z IRmonitor Export API inzeráty za poslední tři dny (víc API nedovolí).
   Používá klienta ~/cuzk-pipedrive/irmonitor/irmonitor_client.py a heslo z ~/cuzk-pipedrive/.env.
   Volá se s exnewonly=0, takže neovlivní, co uvidí ranní synchronizace leadů.
2. Z prodejních inzerátů bytů, domů a pozemků uloží do místní databáze nabidky.db jen to,
   co je potřeba pro ceny: typ, okres, cenu, plochu, dispozici, stav a datum.
   Kontakty ani texty inzerátů se neukládají.
3. Spočítá pro každý typ a okres decily nabídkové ceny za m² za posledních 365 dní.
4. Nahraje je do tabulky price_index v D1 ivetasmolkova-web (přes wrangler).
   Worker z nich na webu ukáže rozmezí (worker/odhad.ts).

    sber_cen.py                 # noční běh: stáhnout, uložit, spočítat, nahrát
    sber_cen.py --backfill-crm  # jednorázově doplnit historii z puls-crm (leady z IRmonitoru od dubna 2026)
    sber_cen.py --bez-nahrani   # jen spočítat a vypsat, nic nenahrávat
    sber_cen.py --bez-stazeni   # nestahovat z IRmonitoru, jen přepočítat a nahrát
    sber_cen.py --prehled       # vypsat, kolik nabídek je kde

Nic se nedomýšlí. Když se plocha nebo cena z inzerátu nedá spolehlivě přečíst, inzerát se nepoužije.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sqlite3
import statistics
import subprocess
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

HOME = Path.home()
IRM_DIR = Path(os.environ.get("IRMONITOR_DIR", str(HOME / "cuzk-pipedrive" / "irmonitor")))
ENV_FILE = Path(os.environ.get("IRMONITOR_ENV", str(HOME / "cuzk-pipedrive" / ".env")))
DB_PATH = Path(os.environ.get("CENY_DB", str(Path(__file__).resolve().parent / "nabidky.db")))
WRANGLER = os.environ.get("WRANGLER", "/opt/homebrew/bin/wrangler")
WEB_DB = "ivetasmolkova-web"
CRM_DB = "puls-crm"

# Typ reality v IRmonitoru -> typ na webu. Prodej je Activity 1 („Prodávám“).
TYPES = {1: "byt", 2: "dum", 4: "pozemek"}
SALE_ACTIVITY = 1

# Okresy, pro které se index nahrává na web. Kódy jsou DistrictId z IRmonitoru (ČSÚ).
# Stejný seznam je v scripts/obce-okresy.mjs a v src/data/obce-okresy.json.
DISTRICTS = {
    3805: "Olomouc", 3808: "Přerov", 3709: "Prostějov", 3809: "Šumperk", 3811: "Jeseník",
    3702: "Brno-město", 3703: "Brno-venkov", 3705: "Zlín", 3712: "Vyškov", 3708: "Kroměříž",
}

# Rozumné meze plochy (m²) a ceny za m² (Kč). Co je mimo, je skoro jistě chyba v inzerátu
# (cena za měsíc, cena v tisících, plocha pozemku místo bytu) a do výpočtu nejde.
BOUNDS = {
    "byt": ((15, 250), (15_000, 300_000)),
    "dum": ((40, 600), (5_000, 200_000)),
    "pozemek": ((100, 20_000), (50, 20_000)),
}

# Index se spočítá a nahraje od tohoto počtu nabídek. Kolik je potřeba pro zobrazení
# na webu, rozhoduje Worker (MIN_NABIDEK ve worker/odhad.ts).
MIN_PUBLISH = 5
WINDOW_DAYS = 365

SCHEMA = """
CREATE TABLE IF NOT EXISTS nabidky (
  irm_id INTEGER PRIMARY KEY,     -- Id inzerátu v IRmonitoru
  zdroj TEXT NOT NULL,            -- api (noční sběr) nebo crm (doplněno z puls-crm)
  typ TEXT NOT NULL,              -- byt, dum, pozemek
  okres_id INTEGER,
  obec_id INTEGER,
  lokalita TEXT,
  cena INTEGER,
  plocha REAL,
  dispozice TEXT,
  stav TEXT,                      -- novostavba, po_rekonstrukci, pred_rekonstrukci, nebo prázdné
  portal INTEGER,
  datum TEXT NOT NULL,            -- datum inzerátu YYYY-MM-DD
  nazev TEXT,
  ulozeno TEXT NOT NULL
);
"""

# -------------------- čtení údajů z inzerátu --------------------

_NUM = r"(\d{1,3}(?:[  .]\d{3})+|\d+)(?:[.,](\d{1,2}))?"
_M2_STRICT = re.compile(_NUM + r"\s*(?:m2|m²|m\^2|mˇ2|metrů\s+čtverečních|metru\s+čtverečního)", re.I)
# V titulku se píše i „67 m Brno“. V textu ne, tam „500 m“ bývá vzdálenost.
_M2_TITLE = re.compile(_NUM + r"\s*(?:m2|m²|m\^2|m)(?![a-zá-ž0-9])", re.I)
_DISP = re.compile(r"\b([1-7])\s*\+\s*(kk|1)\b", re.I)

_KEYWORDS = {
    "byt": re.compile(r"(užitn|obytn|podlahov|plocha\s+bytu|celkov\w*\s+plocha|výměr\w*\s+bytu|velikost)", re.I),
    "dum": re.compile(r"(užitn|obytn|podlahov|plocha\s+domu|celkov\w*\s+plocha)", re.I),
    "pozemek": re.compile(r"(výměr|rozloh|plocha\s+pozemku|pozemek|parcel)", re.I),
}
# Čísla, která nejsou plocha nemovitosti samotné.
_NOT_MAIN = {
    "byt": re.compile(r"(sklep|balkon|balkón|lodži|lódži|teras|zahrad|pozem|garáž|komor|kuchyň|kuchyn|pokoj|ložnic|koupeln|předsí|obývac|dětsk|chodb|šatn|dům|domu)", re.I),
    "dum": re.compile(r"(pozem|zahrad|parcel|zastav|garáž|sklep|teras|pokoj|ložnic|kuchyň|koupeln|obývac|dílna|stodol)", re.I),
    "pozemek": re.compile(r"(dům|domu|chat|garáž|stavb|užitn)", re.I),
}


def _to_float(whole: str, dec: str | None) -> float:
    return float(re.sub(r"[  .]", "", whole) + ("." + dec if dec else ""))


def parse_area(typ: str, title: str, text: str) -> float | None:
    """Plocha v m². Nejdřív u klíčového slova v textu, pak v titulku, pak největší rozumné číslo v textu."""
    (lo, hi), _ = BOUNDS[typ]
    title = title or ""
    text = text or ""
    kw = _KEYWORDS[typ]
    # 1) „užitná plocha 74 m2“, „výměra pozemku 850 m²“
    for m in _M2_STRICT.finditer(text):
        before = text[max(0, m.start() - 40):m.start()]
        if kw.search(before) and not _NOT_MAIN[typ].search(before[-20:]):
            v = _to_float(m.group(1), m.group(2))
            if lo <= v <= hi:
                return v
    # 2) titulek „Prodej bytu 2+kk, 57,7 m2, Olomouc“
    for m in _M2_TITLE.finditer(title):
        before = title[max(0, m.start() - 20):m.start()]
        if _NOT_MAIN[typ].search(before):
            continue
        v = _to_float(m.group(1), m.group(2))
        if lo <= v <= hi:
            return v
    # 3) Byt a dům: největší rozumné číslo s m² v textu, které nepatří ke sklepu, pokoji ani pozemku.
    #    Pokoje a balkony jsou menší než celý byt, takže největší číslo bývá celková plocha.
    if typ == "pozemek":
        return None
    best = None
    for m in _M2_STRICT.finditer(text):
        before = text[max(0, m.start() - 25):m.start()]
        if _NOT_MAIN[typ].search(before):
            continue
        v = _to_float(m.group(1), m.group(2))
        if lo <= v <= hi and (best is None or v > best):
            best = v
    return best


def parse_condition(title: str, text: str) -> str | None:
    t = f"{title or ''}\n{text or ''}".lower()
    if re.search(r"k rekonstrukci|před rekonstrukcí|nutn\w* rekonstrukc|vyžaduj\w* rekonstrukc|k celkové rekonstrukci|původní stav", t):
        return "pred_rekonstrukci"
    if re.search(r"novostavb|kolaudac\w* (v )?(roce )?202[2-7]", t):
        return "novostavba"
    if re.search(r"po (celkové |kompletní |částečné )?rekonstrukci|zrekonstruovan", t):
        return "po_rekonstrukci"
    return None


def parse_disposition(title: str, text: str) -> str | None:
    m = _DISP.search(title or "") or _DISP.search(text or "")
    return f"{m.group(1)}+{m.group(2).lower()}" if m else None


def type_from_title(title: str) -> str | None:
    t = (title or "").lower()
    if re.search(r"\bbyt|garsonk|garsoni", t):
        return "byt"
    if re.search(r"\bdům\b|\bdum\b|\brd\b|rodinn|\bvil[ay]\b|dvougenera|bungalov|řadov", t):
        return "dum"
    if re.search(r"\b[1-7]\s*\+\s*(kk|1)\b", t):
        return "byt"
    if re.search(r"pozem|parcel|stavební místo", t):
        return "pozemek"
    return None


# -------------------- místní databáze --------------------

def db() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.executescript(SCHEMA)
    return con


def save(con: sqlite3.Connection, row: dict) -> bool:
    cur = con.execute(
        "INSERT OR IGNORE INTO nabidky (irm_id, zdroj, typ, okres_id, obec_id, lokalita, cena, plocha, dispozice,"
        " stav, portal, datum, nazev, ulozeno) VALUES (:irm_id, :zdroj, :typ, :okres_id, :obec_id, :lokalita, :cena,"
        " :plocha, :dispozice, :stav, :portal, :datum, :nazev, :ulozeno)",
        row,
    )
    return cur.rowcount == 1


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


# -------------------- 1) noční stažení z IRmonitoru --------------------

def load_env() -> None:
    if not ENV_FILE.exists():
        return
    for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        k, v = k.strip(), v.strip().strip('"').strip("'")
        if k and v and k not in os.environ:
            os.environ[k] = v


def fetch_from_irmonitor(con: sqlite3.Connection) -> tuple[int, int]:
    load_env()
    password = os.environ.get("IRMONITOR_PASSWORD", "")
    if not password:
        raise SystemExit(f"Chybí IRMONITOR_PASSWORD (hledám v {ENV_FILE}).")
    sys.path.insert(0, str(IRM_DIR))
    from irmonitor_client import fetch_xml, parse_adverts  # noqa: E402  (klient ranní synchronizace)

    # API vrací nejvýš tři dny zpátky. Necháme malou rezervu, ať se nezlobí.
    since = (datetime.now() - timedelta(days=2, hours=23)).strftime("%Y-%m-%dT%H:%M:%S")
    adverts = parse_adverts(fetch_xml(password, since=since, new_only=False))
    added = 0
    for a in adverts:
        typ = TYPES.get(a.get("reality_type_id"))
        if a.get("activity_id") != SALE_ACTIVITY or not typ or not a.get("id"):
            continue
        price = a.get("price")
        title, text = a.get("name") or "", a.get("text") or ""
        row = {
            "irm_id": a["id"],
            "zdroj": "api",
            "typ": typ,
            "okres_id": a.get("district_id"),
            "obec_id": a.get("village_id"),
            "lokalita": (a.get("locality") or "")[:120],
            "cena": int(price) if price and price > 0 else None,
            "plocha": parse_area(typ, title, text),
            "dispozice": parse_disposition(title, text) if typ == "byt" else None,
            "stav": parse_condition(title, text),
            "portal": a.get("server_id"),
            "datum": (a.get("date") or now_iso())[:10],
            "nazev": title[:200],
            "ulozeno": now_iso(),
        }
        added += save(con, row)
    con.commit()
    return len(adverts), added


# -------------------- jednorázové doplnění z puls-crm --------------------

def wrangler_json(database: str, sql: str) -> list[dict]:
    p = subprocess.run(
        [WRANGLER, "d1", "execute", database, "--remote", "--json", "--command", sql],
        capture_output=True, text=True, timeout=300,
    )
    if p.returncode != 0:
        raise SystemExit(f"wrangler selhal: {(p.stderr or p.stdout)[-600:]}")
    out = p.stdout
    return json.loads(out[out.index("["):])[0]["results"]


# Štítek regionu u leadu z IRmonitoru -> okres. Brno je společný štítek pro město i venkov,
# rozhoduje PSČ v lokalitě (Brno-město má PSČ 600 až 659).
_REGION_TO_DISTRICT = {"Olomouc": 3805, "Zlín": 3705, "Prostějov": 3709, "Vyškov": 3712}


def district_from_crm(region: str, lokalita: str, title: str) -> int | None:
    if region in _REGION_TO_DISTRICT:
        return _REGION_TO_DISTRICT[region]
    if region == "Brno":
        if re.search(r"venkov", f"{lokalita} {title}", re.I):
            return 3703
        m = re.search(r"\b(\d{3})\s?\d{2}\b", lokalita or "")
        if m:
            return 3702 if 600 <= int(m.group(1)) <= 659 else 3703
    return None


def backfill_from_crm(con: sqlite3.Connection) -> tuple[int, int]:
    rows = wrangler_json(
        CRM_DB,
        "SELECT d.title, d.value, d.created_at, n.content FROM deals d JOIN notes n ON n.deal_id = d.id "
        "WHERE d.pipeline_id = 3 AND n.content LIKE '%IRmonitor ID%'",
    )
    added = 0
    for r in rows:
        c = re.sub(r"\s+", " ", r.get("content") or "")
        m_id = re.search(r"IRmonitor ID: (\d+)", c)
        if not m_id:
            continue
        title = r.get("title") or ""
        typ = type_from_title(title)
        region = (re.search(r"Region: (\S+)", c) or [None, ""])[1]
        lokalita = (re.search(r"Lokalita: (.+?) Region:", c) or [None, ""])[1]
        datum = (re.search(r"Datum inzerátu: (\d{4}-\d{2}-\d{2})", c) or [None, (r.get("created_at") or "")[:10]])[1]
        if not typ or not datum:
            continue
        value = r.get("value")
        row = {
            "irm_id": int(m_id.group(1)),
            "zdroj": "crm",
            "typ": typ,
            "okres_id": district_from_crm(region, lokalita, title),
            "obec_id": None,
            "lokalita": lokalita[:120],
            "cena": int(value) if value and value > 0 else None,
            # V CRM je jen titulek, text inzerátu už ne. Plocha se proto bere jen z titulku.
            "plocha": parse_area(typ, title, ""),
            "dispozice": parse_disposition(title, "") if typ == "byt" else None,
            "stav": parse_condition(title, ""),
            "portal": None,
            "datum": datum,
            "nazev": title[:200],
            "ulozeno": now_iso(),
        }
        added += save(con, row)
    con.commit()
    return len(rows), added


# -------------------- 3) výpočet indexu --------------------

def build_index(con: sqlite3.Connection) -> list[dict]:
    since = (datetime.now() - timedelta(days=WINDOW_DAYS)).strftime("%Y-%m-%d")
    rows = con.execute(
        "SELECT typ, okres_id, cena, plocha, datum FROM nabidky "
        "WHERE datum >= ? AND cena IS NOT NULL AND plocha IS NOT NULL AND okres_id IS NOT NULL "
        "ORDER BY datum DESC",
        (since,),
    ).fetchall()
    groups: dict[tuple[str, int], list[tuple[float, str]]] = {}
    seen = set()
    for typ, okres, cena, plocha, datum in rows:
        if okres not in DISTRICTS:
            continue
        # Stejný byt na více portálech: stejná cena a plocha ve stejném okrese počítáme jednou.
        key = (typ, okres, cena, round(plocha))
        if key in seen:
            continue
        seen.add(key)
        (alo, ahi), (plo, phi) = BOUNDS[typ]
        per_m2 = cena / plocha
        if not (alo <= plocha <= ahi and plo <= per_m2 <= phi):
            continue
        groups.setdefault((typ, okres), []).append((per_m2, datum))

    stamp = now_iso()
    index = []
    for (typ, okres), vals in sorted(groups.items()):
        if len(vals) < MIN_PUBLISH:
            continue
        prices = sorted(v for v, _ in vals)
        dates = sorted(d for _, d in vals)
        deciles = [int(round(x)) for x in statistics.quantiles(prices, n=10, method="inclusive")]
        index.append({
            "property_type": typ,
            "district_id": okres,
            "district_name": DISTRICTS[okres],
            "n": len(prices),
            "q_json": json.dumps(deciles),
            "sample_from": dates[0],
            "sample_to": dates[-1],
            "updated_at": stamp,
        })
    return index


# -------------------- 4) nahrání do D1 --------------------

def _lit(v) -> str:
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def push_index(index: list[dict]) -> None:
    if not index:
        print("Index je prázdný, nic se nenahrává (na webu zůstane, co tam bylo).")
        return
    cols = ["property_type", "district_id", "district_name", "n", "q_json", "sample_from", "sample_to", "updated_at"]
    lines = []
    for r in index:
        vals = ", ".join(_lit(r[c]) for c in cols)
        updates = ", ".join(f"{c} = excluded.{c}" for c in cols[2:])
        lines.append(
            f"INSERT INTO price_index ({', '.join(cols)}) VALUES ({vals}) "
            f"ON CONFLICT(property_type, district_id) DO UPDATE SET {updates};"
        )
    # Kombinace, které z výpočtu vypadly (málo nabídek), smažeme až po zápisu nových řádků,
    # takže web nikdy neuvidí prázdnou tabulku.
    lines.append(f"DELETE FROM price_index WHERE updated_at <> {_lit(index[0]['updated_at'])};")
    with tempfile.NamedTemporaryFile("w", suffix=".sql", delete=False, encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
        path = f.name
    try:
        p = subprocess.run(
            [WRANGLER, "d1", "execute", WEB_DB, "--remote", "--file", path, "--yes"],
            capture_output=True, text=True, timeout=300,
        )
        if p.returncode != 0:
            raise SystemExit(f"Nahrání indexu selhalo: {(p.stderr or p.stdout)[-600:]}")
    finally:
        os.unlink(path)
    print(f"Nahráno {len(index)} řádků do {WEB_DB}.price_index.")


def print_index(index: list[dict]) -> None:
    for r in index:
        q = json.loads(r["q_json"])
        print(f"{r['property_type']:8} {r['district_name']:12} n={r['n']:4}  medián {q[4]:>7} Kč/m²  "
              f"p10 {q[0]:>7}  p90 {q[8]:>7}  ({r['sample_from']} až {r['sample_to']})")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--backfill-crm", action="store_true", help="doplnit historii z puls-crm")
    ap.add_argument("--bez-stazeni", action="store_true", help="nestahovat z IRmonitoru")
    ap.add_argument("--bez-nahrani", action="store_true", help="nenahrávat do D1")
    ap.add_argument("--prehled", action="store_true", help="vypsat počty nabídek a skončit")
    args = ap.parse_args()

    con = db()
    if args.prehled:
        for row in con.execute(
            "SELECT typ, okres_id, COUNT(*), SUM(plocha IS NOT NULL AND cena IS NOT NULL), MIN(datum), MAX(datum) "
            "FROM nabidky GROUP BY typ, okres_id ORDER BY COUNT(*) DESC LIMIT 40"
        ):
            print(row)
        return 0

    print(f"[{now_iso()}] Ceny z IRmonitoru, databáze {DB_PATH}")
    if args.backfill_crm:
        total, added = backfill_from_crm(con)
        print(f"puls-crm: {total} leadů z IRmonitoru, nově uloženo {added}")
    if not args.bez_stazeni:
        total, added = fetch_from_irmonitor(con)
        print(f"IRmonitor: {total} inzerátů za tři dny, nově uloženo {added} prodejních")
    index = build_index(con)
    print_index(index)
    if not args.bez_nahrani:
        push_index(index)
    return 0


if __name__ == "__main__":
    sys.exit(main())
