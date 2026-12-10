# Přepnutí ivetasmolkova.cz na nový web

Připraveno 6. 12. 2026. Přepnutí proběhne sloučením PR a připojením domény k Workeru.

## Předem (hotovo)

- Záloha starého webu je na Mac mini v `~/Documents/iveta-web/zaloha-stareho-webu-2026-12-06` (statická kopie, texty z WordPressu, fotky v plném rozlišení).
- Přesměrování starých adres je v `redirects/_redirects`.
- Turnstile má povolenou doménu ivetasmolkova.cz.
- GA4 je stejná vlastnost jako na starém webu.

## Postup v den přepnutí

1. **Export DNS.** Cloudflare, doména ivetasmolkova.cz, DNS, Records, Import and Export, Export. Soubor uložit k záloze. Jsou v něm původní záznamy A a CNAME, podle kterých jde starý web vrátit.
2. **Plná záloha WordPressu** z administrace hostingu nebo od podpory Mioweb (databáze a soubory), pokud ještě není.
3. **Odpojit Netlify od repozitáře** (nebo projekt na Netlify smazat). Jinak by po sloučení vystavil na své adrese kopii webu bez ochrany proti vyhledávačům.
4. **Sloučit PR s přepnutím.** Zapne indexování (`indexable = true`), Worker přesměruje www na hlavní doménu a testovací adresu drží mimo vyhledávače. Počkat na nasazení.
5. **Smazat staré záznamy webu v DNS.** Jen záznamy A, AAAA a CNAME pro `ivetasmolkova.cz` a `www`. **MX, TXT (SPF, ověření Google) a vše pro poštu u WEDOS nechat beze změny.**
6. **Připojit doménu k Workeru.** Workers & Pages, iveta-smolkova-web, Settings, Domains & Routes, Add, Custom domain. Přidat `ivetasmolkova.cz` a potom `www.ivetasmolkova.cz`. Cloudflare sám založí DNS záznamy a certifikát.
7. **Kontrola** (dělá Claude):
   - `https://ivetasmolkova.cz` vrací nový web, bez `noindex`, robots.txt pouští vyhledávače.
   - `https://www.ivetasmolkova.cz/...` přesměruje na hlavní doménu.
   - Staré adresy (`/about`, `/nabidka-nemovitosti`, `/prodane-nemovitosti`, staré články) vedou 301 na nové.
   - Pošta na @ivetasmolkova.cz dál chodí (MX u WEDOS).
   - Jeden testovací lead z telefonu, ten už na ostré doméně nebude mít `[TEST]`. Po kontrole ho smazat.
   - GA4 v Realtime vidí ostrou doménu.
8. **Search Console.** Odeslat `https://ivetasmolkova.cz/sitemap.xml`. Zkontrolovat, že blokování robotů AI je v Cloudflare vypnuté (Security, Bots).
9. Projít oddíl „Při přepnutí domény“ v `docs/profily-a-ai.md`.

## Návrat ke starému webu

1. V nastavení Workeru odebrat obě Custom domains.
2. V DNS obnovit původní záznamy A a CNAME podle exportu z kroku 1 (proxy zapnutá jako předtím).
3. Starý hosting nerušit, dokud nový web nepoběží aspoň měsíc bez potíží.
