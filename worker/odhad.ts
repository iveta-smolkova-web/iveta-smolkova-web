// Okamžitý odhad pro formulář ocenění (/odhad-ceny).
//
// Z typu nemovitosti, obce a plochy spočítá rozmezí nabídkových cen podobných nemovitostí v okrese.
// Ceny za m² bere z tabulky price_index, kterou každou noc plní scripts/irmonitor-ceny/sber_cen.py
// z IRmonitoru. Jsou to nabídkové ceny z inzerátů, ne prodejní. Tak se to na webu i píše.
//
// Odhad se neukáže (vrátí null), když chybí plocha, obec nejde přiřadit k okresu nebo je v okrese
// málo nabídek. Formulář pak funguje jako dřív a cenu řekne Iveta osobně. Nic se nedomýšlí.
import obceData from '../src/data/obce-okresy.json';

/** Od kolika nabídek v okrese se rozmezí ukáže. Méně by bylo spíš náhoda než trh. */
export const MIN_NABIDEK = 15;

type Typ = 'byt' | 'dum' | 'pozemek';
const TYP_Z_FORMULARE: Record<string, Typ> = { Byt: 'byt', Dům: 'dum', Pozemek: 'pozemek' };

// Kde v rozdělení nabídkových cen okresu leží nemovitost podle stavu, který člověk vybral.
// Čísla jsou pořadí decilu v q_json: 0 = p10, 4 = medián, 8 = p90.
// Horní hranice odpovídá dobře připraveným nemovitostem v daném stavu, dolní těm slabším.
// Je to pravidlo, ne naměřená hodnota. Při změně upravit i popis v docs/odhad-ceny.md.
const OKNO: Record<string, [number, number]> = {
  Novostavba: [5, 8], // p60 až p90
  'Po rekonstrukci': [4, 7], // p50 až p80
  Udržovaný: [2, 6], // p30 až p70
  'Před rekonstrukcí': [0, 3], // p10 až p40
};
const OKNO_BEZ_STAVU: [number, number] = [2, 7]; // p30 až p80

const PLOCHA: Record<Typ, [number, number]> = { byt: [15, 250], dum: [40, 600], pozemek: [100, 20_000] };

export interface Odhad {
  /** Dolní a horní hranice v Kč, zaokrouhlené. */
  od: number;
  do: number;
  typ: Typ;
  plocha: number;
  okres: string;
  /** Počet nabídek ve vzorku a období, ze kterého jsou. */
  n: number;
  obdobiOd: string;
  obdobiDo: string;
}

const obce = (obceData as { obce: Record<string, number> }).obce;
const okresy = (obceData as { okresy: Record<string, string> }).okresy;

/** Malá písmena, bez diakritiky, jen písmena a číslice oddělené mezerou. Stejně jako scripts/obce-okresy.mjs. */
export function klic(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Okres podle textu z pole „Kde nemovitost je?“. Hledá známé obce a části měst jako celá slova.
 * Když jich najde víc z různých okresů, rozhodne nejdelší název („Brno-venkov, Ostopovice“ → Ostopovice).
 */
export function najdiOkres(text: string): number | null {
  const hay = ` ${klic(text)} `;
  if (hay.trim() === '') return null;
  let best: { delka: number; okres: number } | null = null;
  for (const [nazev, okres] of Object.entries(obce)) {
    if (!hay.includes(` ${nazev} `)) continue;
    if (!best || nazev.length > best.delka) best = { delka: nazev.length, okres };
  }
  return best?.okres ?? null;
}

/** Plocha z formuláře: „68“, „68,5“, „68 m2“. Mimo rozumné meze vrací null. */
export function plochaZTextu(value: unknown, typ: Typ): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const m = String(value).replace(/\s/g, '').match(/^(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.'));
  const [lo, hi] = PLOCHA[typ];
  return v >= lo && v <= hi ? v : null;
}

interface Radek {
  district_name: string;
  n: number;
  q_json: string;
  sample_from: string;
  sample_to: string;
}

export async function spocitejOdhad(db: D1Database, payload: Record<string, unknown>): Promise<Odhad | null> {
  const typ = TYP_Z_FORMULARE[String(payload.property_type ?? '')];
  if (!typ) return null;
  const plocha = plochaZTextu(payload.area, typ);
  if (plocha === null) return null;
  const okres = najdiOkres(String(payload.locality ?? ''));
  if (okres === null) return null;

  const row = await db
    .prepare('SELECT district_name, n, q_json, sample_from, sample_to FROM price_index WHERE property_type = ? AND district_id = ?')
    .bind(typ, okres)
    .first<Radek>();
  if (!row || row.n < MIN_NABIDEK) return null;

  const q = JSON.parse(row.q_json) as number[];
  if (!Array.isArray(q) || q.length !== 9 || q.some((x) => typeof x !== 'number' || x <= 0)) return null;

  const [i, j] = OKNO[String(payload.condition ?? '')] ?? OKNO_BEZ_STAVU;
  // Nad milion na statisíce, pod milion na desetitisíce. Na webu se pak ukazuje „4,2 mil.“ nebo „850 tis.“.
  const zaokrouhli = (v: number, nahoru: boolean) => {
    const krok = v >= 1_000_000 ? 100_000 : 10_000;
    return (nahoru ? Math.ceil(v / krok) : Math.floor(v / krok)) * krok;
  };
  const od = zaokrouhli(q[i] * plocha, false);
  const doKc = zaokrouhli(q[j] * plocha, true);
  if (od <= 0 || doKc <= od) return null;

  return {
    od,
    do: doKc,
    typ,
    plocha,
    okres: okresy[String(okres)] ?? row.district_name,
    n: row.n,
    obdobiOd: row.sample_from,
    obdobiDo: row.sample_to,
  };
}

/** „4,2 až 5,6 mil. Kč“ nebo „850 tis. až 1,2 mil. Kč“. Pro zprávu do CRM a upozornění. */
export function rozmeziTextem(o: Odhad): string {
  const mil = (v: number) => (Math.round(v / 100_000) / 10).toString().replace('.', ',');
  const tis = (v: number) => String(Math.round(v / 1000));
  if (o.od >= 1_000_000) return `${mil(o.od)} až ${mil(o.do)} mil. Kč`;
  if (o.do >= 1_000_000) return `${tis(o.od)} tis. až ${mil(o.do)} mil. Kč`;
  return `${tis(o.od)} až ${tis(o.do)} tis. Kč`;
}
