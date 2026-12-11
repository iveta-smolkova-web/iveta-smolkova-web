# Okamžitý odhad ceny na /odhad-ceny

Stav k 11. 12. 2026.

Kdo vyplní formulář ocenění i s plochou, uvidí hned po odeslání rozmezí, za kolik se podobné nemovitosti v jeho okrese nabízejí. Přesnou cenu řekne Iveta osobně na schůzce. Kde je málo dat, formulář funguje jako dřív, bez čísla.

## Jak to funguje

1. **Sběr (Mac Mini, každou noc ve 3:40).** `scripts/irmonitor-ceny/sber_cen.py` stáhne z IRmonitor Export API inzeráty za poslední tři dny a z prodejních inzerátů bytů, domů a pozemků uloží do místní databáze `~/cuzk-pipedrive/irmonitor-ceny/nabidky.db` typ, okres, cenu, plochu, dispozici, stav a datum. Kontakty ani texty inzerátů se neukládají. Plochu čte z titulku a textu inzerátu, když ji nenajde spolehlivě, inzerát se do výpočtu nepoužije.
2. **Výpočet.** Pro každý typ a okres spočítá decily nabídkové ceny za m² z inzerátů za posledních 365 dní. Stejná cena a plocha ve stejném okrese (jeden byt na více portálech) se počítá jednou. Ceny mimo rozumné meze (cena za měsíc, plocha pozemku místo bytu) se vyřadí.
3. **Nahrání.** Decily jdou přes wrangler do tabulky `price_index` v D1 `ivetasmolkova-web` (migrace `0003_price_index.sql`). Na web jdou jen souhrnná čísla.
4. **Web.** `worker/odhad.ts` podle obce z formuláře najde okres (`src/data/obce-okresy.json`), vezme řádek z `price_index` a vynásobí ceny za m² plochou. `worker/api/lead.ts` rozmezí vrátí formuláři, uloží ho k leadu do `payload_json` a připíše do zprávy, takže je vidět i v puls-crm. `src/components/ValuationForm.astro` ho ukáže místo formuláře a změří konverzi `generate_lead`.

## Pravidla rozmezí

- Rozmezí se ukáže od 15 nabídek v okrese (`MIN_NABIDEK` ve `worker/odhad.ts`).
- Kde v rozdělení cen nemovitost leží, určuje stav z formuláře. Je to pravidlo, ne naměřená hodnota:

| Stav | Dolní hranice | Horní hranice |
|---|---|---|
| Novostavba | 60. percentil | 90. percentil |
| Po rekonstrukci | medián | 80. percentil |
| Udržovaný | 30. percentil | 70. percentil |
| Před rekonstrukcí | 10. percentil | 40. percentil |
| Neuvedeno | 30. percentil | 80. percentil |

- Nad milion se zaokrouhluje na statisíce, pod milion na desetitisíce. Dolní hranice dolů, horní nahoru.
- Na webu je vždy napsané, že jde o ceny z inzerátů, z kolika nabídek, z jakého okresu a období. Skutečná prodejní cena bývá jiná.

## Pokrytí

IRmonitor vrací hlavně inzeráty soukromých prodejců a jen za poslední tři dny. V okrese Olomouc to jsou zhruba tři až čtyři byty s uvedenou plochou měsíčně. Při spuštění (11. 12. 2026) byla historie doplněná z leadů z IRmonitoru v puls-crm od dubna 2026 a rozmezí šlo ukázat u bytů v okresech Olomouc, Brno-město a Zlín. Domy, pozemky a menší okresy se doplní, jak budou přibývat nabídky.

Přehled, kolik nabídek je kde: `python3 ~/cuzk-pipedrive/irmonitor-ceny/sber_cen.py --prehled`

## Instalace na Mac Mini

```bash
mkdir -p ~/cuzk-pipedrive/irmonitor-ceny
curl -fsSL -o ~/cuzk-pipedrive/irmonitor-ceny/sber_cen.py \
  https://raw.githubusercontent.com/iveta-smolkova-web/iveta-smolkova-web/main/scripts/irmonitor-ceny/sber_cen.py
cp scripts/irmonitor-ceny/cz.ivetasmolkova.irmonitor-ceny.plist ~/Library/LaunchAgents/
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/cz.ivetasmolkova.irmonitor-ceny.plist
# jednou na začátku: historie z puls-crm
python3 ~/cuzk-pipedrive/irmonitor-ceny/sber_cen.py --backfill-crm
```

Skript potřebuje `IRMONITOR_PASSWORD` v `~/cuzk-pipedrive/.env`, klienta `~/cuzk-pipedrive/irmonitor/irmonitor_client.py` a přihlášený wrangler (`/opt/homebrew/bin/wrangler`). Log je v `~/Library/Logs/irmonitor-ceny.log`.

## Seznam obcí

`src/data/obce-okresy.json` vzniká skriptem `node scripts/obce-okresy.mjs` z uloženého seznamu obcí `scripts/data/obce-wikidata.json` (Wikidata) a ručně dopsaných částí měst. Obec, která je stejně pojmenovaná ve dvou okresech, se vynechá. Když člověk napíše i město („Olomouc, Topolany“), okres se najde podle něj.
