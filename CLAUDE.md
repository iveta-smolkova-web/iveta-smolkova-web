# ivetasmolkova-web

Web realitní makléřky Ivety Smolkové. Astro (statický výstup) + Tailwind,
API a cron v Cloudflare Workeru, data v D1, fotky v R2.
Leady se zapisují do D1 a do puls-crm. Pipedrive se nepoužívá.

## Pravidla

- Jazyk webu je čeština, tón lidský, ne úřední.
- Jméno vždy s titulem: Mgr. Iveta Smolková. V kódu brát ze `site.name`.
- Žádná placená služba ze zahraničí na Diamond Living.
- Vše musí běžet na bezplatném tarifu Cloudflare. Stránky generovat staticky.
- Žádné tajné klíče v repozitáři, jen jako secrets ve Workeru.
- Před odesláním čehokoli ven nebo smazáním dat se zeptat.

## Design

Postup a měřítka jsou ve skillech v `.claude/skills/` (art direction, návrh stránky, implementace, kritika, kontrola před spuštěním) a v `docs/design/`.

- Směr „sebevědomě a barevně“ (prosinec 2026, na přání zadavatele, vzor dataclub.cz, nahrazuje „čistě a moderně“): tučné nadpisy (Montserrat 800), velké a těsně prostrkané. Úvod, služby a závěr na tmavé petrolejové ploše s měkkým světlem (`hero-dark`), mezi nimi bílé a světlé sekce. Tlačítka plně zaoblená. Karty a fotky s velkým zaoblením. Služby jako dlaždice v jednom systému: tmavé sklo se zlatým piktogramem, zlatou plochu má jen první (celek). Na telefonu jsou z nich řádky s popisem. Velké číslice u kroků a rozdílů. Bez patek a bez kurzívy.
- Pořadí sekcí, texty i grafika vycházejí z `docs/analyza-oboru.md` (data o tom, jak lidé vybírají makléře). Změna má jít obhájit bodem z analýzy, jinak ji označit jako předpoklad k ověření. Na úvodní stránce jdou reference hned za ocenění, nabídka pro kupující až za služby.
- Hlavní tlačítko je na světlé ploše petrolejové, na tmavé zlaté (rodič má třídu `on-dark`). Zlatá jinak jen v logu a drobných akcentech, žádné velké zlaté plochy.
- Žádné linky před nadtitulky, nakloněné tvary ani stíny.
- Tvary rovné s malým zaoblením (`rounded-sm`, `rounded-md`). Vedlejší výzvy jako `.link-arrow`, ne druhé tlačítko.
- Lidé nejsou na webu jako vložená fotka v rámečku. Postava je vyříznutá (průhledné pozadí), stojí přímo na ploše stránky a spodní hranou sedí na lince nebo na konci sekce. Na světlé ploše je za ní jeden plný rovný obdélník, na tmavé ploše stojí bez něj (`tone="none"`). Dělá to `src/components/Cutout.astro`.
- Grafika má být čistá a nesmí působit jako z generátoru. Vyříznutá postava jen tam, kde nese sdělení (úvod, sekce o Ivetě, závěrečná výzva), ne na každé stránce. Plochy bez stínů, dlaždice jen s tenkou linkou.
- Pohyb je jen jemný: bloky sekcí pod první obrazovkou nastoupí při rolování (třída `.reveal`, skript v `Base.astro`), fotka v kartě inzerátu se při najetí lehce přiblíží a stránky se při přechodu prolnou. Při omezeném pohybu v systému se nic z toho nespouští.
- Třída `.tilt-frame` zůstává pro obdélníkové fotky bez lidí.
- Nejdřív směr a stavba stránky, potom kód. Větší změnu vzhledu nechat schválit.
- Žádný generický vzhled: opakované karty, mřížky ikon, všude zaoblené pilulky, stejná šablona sekce pod sebou.
- Nic nevymýšlet: reference, čísla, loga ani ocenění bez podkladu.
- Vzhled hodnotit jen podle snímku vykreslené stránky na počítači i mobilu, podle `docs/design/design-review-scorecard.md`.
- Netvrdit, že je něco otestované nebo přístupné, pokud kontrola neproběhla.

## Jak je to poskládané

- `src/` – stránky, layouty a komponenty Astro. Sestaví se do `dist/`.
- `worker/` – Worker. Obsluhuje jen `/api/*` a cron, zbytek jde ze statických souborů.
- `migrations/` – schéma D1.
- `redirects/_redirects` – přesměrování starých adres z WordPressu. `npm run build` ho kopíruje do `dist/`. Staré články z roku 2019, rubriky a štítky vedou na `/blog`, e-book zatím dočasně (302) na úvod. Pravidlo `/blog/*` tam být nesmí, přebilo by převedené články.
- `public/brand/` – logo, portrét, favicon. Na webu je logo jako SVG, obkreslené z původního `iveta-logo.png` (tvar beze změny). `iveta-logo.svg` je pro světlou plochu (zlatá `brand-600` kvůli kontrastu, jméno lehce zesílené obrysem), `iveta-logo-tmave.svg` pro tmavou (světlé jméno, zlatá `brand-400`). PNG zůstávají jako zdroj, `iveta-logo-full.png` s okraji pro strukturovaná data.
- Na telefonu stojí Iveta v úvodu hned vedle textu (malý výřez na lince nad tlačítkem), velký výřez je až od šířky `md`.
- Karty inzerátů mají fotku v poměru 4 : 3 (`ratio="classic"`), stejně jako zdrojové fotky, ať se neořízne vodoznak vizualizace.
- `src/lib/site.ts` – telefon, e-mail, navigace a hlavní výzva (`mainCta`). Kontaktní údaje nepsat do stránek natvrdo.
- Fotky jdou vždy přes `src/components/Photo.astro` (jednotný ořez, WebP), vyříznuté postavy přes `src/components/Cutout.astro`. Originály do `src/assets/photos/`.
- Piktogramy jen přes `src/components/Icon.astro` (sada Lucide). Žádné emoji místo ikon.
- Výjimka: piktogramy služeb jsou vlastní kresby v `src/components/Pictogram.astro` (podrobnější linka s motivem nemovitostí, jednobarevné v barvě textu). Inspirace původním webem, kresby jsou naše.
- Písmo Montserrat je v balíčku `@fontsource`, nenačítá se z cizích serverů.

Původní web (Astro 5, Netlify, Pipedrive) je v historii větve `main` před touto kostrou.
Texty z něj lze převzít, kód ne.

## Příkazy

- `npm run dev` – vývoj stránek
- `npm run build` – sestavení do `dist/`
- `npm run preview` – sestavení a lokální běh i s Workerem
- `npm run check` – kontrola typů
- `npm run deploy` – nasazení (jinak se nasazuje z GitHubu po commitu do `main`)

## Odchylky od původní kostry

- `ListingGallery` a `ListingFilter` nejsou ostrůvky `.tsx`, ale komponenty `.astro` se skriptem. Web tak nepotřebuje React.
- Tailwind 4 nemá `tailwind.config.mjs`. Barvy a písma značky jsou v `src/styles/global.css` v bloku `@theme`.
- Adaptér `@astrojs/cloudflare` se nepoužívá. Stránky jsou čistě statické a API má vlastní Worker ve `worker/`.

## Leady a formuláře

- Formulář je `src/components/LeadForm.astro`, zpracování `worker/api/lead.ts`, cíl `POST /api/lead`.
- Hlavní výzva webu (`mainCta`) vede na `/odhad-ceny`. Formulář ocenění `src/components/ValuationForm.astro` má tři kroky, kontakt až v posledním. Plocha (`area`) a dispozice (`layout`) jsou nepovinné, plocha je potřeba pro okamžitý odhad. Odpovědi z prvních kroků jdou v poli `payload` a shrnuté ve zprávě. Text o zpracování údajů má stejný jako `LeadForm`.
- Databáze D1 `ivetasmolkova-web` je v evropské jurisdikci. Migrace: `npx wrangler d1 migrations apply ivetasmolkova-web --remote`.
- Text o zpracování údajů u formuláře musí odpovídat konstantám ve `worker/api/lead.ts`; při změně zvýšit `CONSENT_TEXT_VERSION`.
- Údaje o zdroji návštěvy (UTM) se berou jen z aktuální adresy. Do prohlížeče se bez souhlasu nic neukládá.
- Lokální test: `npm run preview`. Turnstile se lokálně neověří bez internetu, pro testy jde nastavit `TURNSTILE_VERIFY_URL`.

## Okamžitý odhad

- Formulář ocenění se ptá i na plochu. S ní Worker po odeslání vrátí rozmezí nabídkových cen podobných nemovitostí v okrese (`worker/odhad.ts`) a formulář ho ukáže místo sebe. Bez plochy, u neznámé obce nebo při málo nabídkách (méně než `MIN_NABIDEK`) jde člověk na `/dekujeme` jako dřív.
- Ceny za m² jsou v tabulce `price_index` (migrace `0003`). Plní ji každou noc skript `scripts/irmonitor-ceny/sber_cen.py` na Mac Mini z IRmonitoru, ne Worker (parsování XML by se nevešlo do limitu bezplatného tarifu). Postup, pravidla rozmezí a pokrytí jsou v `docs/odhad-ceny.md`.
- Jsou to nabídkové ceny z inzerátů a na webu se to tak vždy píše, i s počtem nabídek, okresem a obdobím. Číslo se nenadsazuje ani neupravuje mimo pravidla v `docs/odhad-ceny.md`. Rozmezí, které člověk viděl, se ukládá k leadu (`payload.odhad`) a jde do zprávy v puls-crm.
- Okres se hledá podle `src/data/obce-okresy.json` (skript `scripts/obce-okresy.mjs`). Kódy okresů jsou stejné jako DistrictId v IRmonitoru.

## Asistentka

- AI asistentka je `src/components/ChatWidget.astro` (vkládá ji `Base.astro`), logika ve `worker/api/chat.ts` a `worker/chat/` (zadání, nástroje, smyčka). Volá Claude API přes `@anthropic-ai/sdk`.
- Klíč je secret `ANTHROPIC_API_KEY`. Bez něj `GET /api/chat` vrátí `enabled: false` a tlačítko se na webu neukáže. Model je ve `vars` jako `CHAT_MODEL`.
- Zadání se skládá z `src/lib/content.ts` a `src/lib/site.ts`. Asistentka nesmí říkat cenu nemovitosti, výši provize, lhůty ani nic, co není na webu. Představuje se jako AI, ne jako Iveta.
- Nabídku hledá nástrojem `vyhledej_nabidku`, zatím v `src/data/nabidka.json`. Po importu (krok 6) přepnout na D1.
- Kontakt se do chatu nepíše. Nástroj `nabidni_kontakt` zobrazí formulář, který jde na `/api/lead` s typem `chat`, s Turnstile a stejným textem o údajích jako `LeadForm`.
- Rozhovory se neukládají. Tabulka `chat_usage` v D1 počítá zprávy za den (strop na návštěvníka a celkem je ve `worker/api/chat.ts`), klíč je otisk IP adresy. Když počítadlo selže, asistentka neodpoví.
- Rozhovor se drží v `sessionStorage` do zavření karty, ukládá se až po první zprávě. Je to nutné pro službu, o kterou si člověk sám řekl, ne měření.
- Při změně toho, co asistentka zpracovává, upravit oddíl „AI asistentka“ v zásadách ochrany osobních údajů.

## Měření a cookies

- GA4 je `G-F8JNV3ZNJM`, stejná vlastnost jako na starém webu (tam přes Tag Manager GTM-P2TNRZ9V), historie zůstává. Identifikátory (GA4, Sklik retargeting a konverze, Meta Pixel) jsou v `tracking` v `src/lib/site.ts`. Prázdný identifikátor znamená, že se nástroj nenačte. Když jsou prázdné všechny, cookie lišta se neukáže.
- Načítání a události řeší `src/lib/tracking.ts`. Měřicí kódy se vkládají jen odtud a jen po souhlasu, nikdy přímo do stránek ani přes Google Tag Manager.
- Lišta je `src/components/CookieBanner.astro` (vkládá ji `Base.astro`). Odmítnutí musí být stejně snadné jako povolení. Volba je v `localStorage` pod klíčem `souhlas-cookies`. Znovu ji otevře prvek s atributem `data-cookie-settings` (patička, stránka `/cookies`). Odvolání smaže cookies měření a načte stránku znovu.
- Konverze `generate_lead` se měří na `/dekujeme` (typ leadu jde v adrese jako `?typ=`) a po odeslání formuláře v asistentce. Drobné události: `contact_click` (telefon, e-mail, WhatsApp) a `chat_open`.
- Stránka `/cookies` vypisuje jen nástroje, které jsou v `tracking` nastavené. Nový nástroj přidat do `tracking`, `tracking.ts`, lišty i na tuto stránku.
- Noční stahování čísel je ve `worker/analytics/`, spouští ho cron ve `wrangler.jsonc` a zapisuje do `metrics_daily`. Potřebuje secret `GOOGLE_SERVICE_ACCOUNT` (JSON klíč servisního účtu s přístupem ke čtení v Google Analytics a Search Console) a hodnoty `GA4_PROPERTY_ID` a `GSC_SITE_URL`. Bez nich neudělá nic. Proti skutečnému Google API zatím neběželo, ověřené je jen s napodobenými odpověďmi. Čísla ze Skliku se nestahují.

## Rozhodnutí zadavatele

- Výši provize na webu neuvádět (6. 12. 2026).
- Kroky pronájmu, stránka O mně, šest převzatých článků a body „V čem je to u mě jinak“ schváleny (6. 12. 2026).
- Upozornění na nový lead e-mailem jde na adresu zadavatele (secret `NOTIFY_TO`), odesílá se z domény honzakeller.cz (`NOTIFY_FROM`). Doména ivetasmolkova.cz má poštu u WEDOS, Email Routing se na ní zapnout nesmí, přepsal by MX záznamy.
- Web jde na ostrou doménu se zástupnými obrázky z Higgsfieldu, fotky z focení se doplní později (10. 12. 2026).
- Zásady ochrany osobních údajů prošly právní kontrolou (6. 12. 2026). Po ní se měnil jen oddíl „Cookies a měření“ a přibyla stránka `/cookies`.

## puls-crm

- Po uložení do D1 zapíše Worker lead i do databáze `puls-crm` (vazba `CRM`, kód `worker/crm.ts`) a vyplní `crm_synced_at`. Když to selže, formulář projde a lead zůstane v D1 s prázdným `crm_synced_at`.
- Mapování: kontakt se hledá podle e-mailu nebo telefonu, jinak se založí (zdroj `web ivetasmolkova.cz`). Odhad a dotaz jdou jako obchod do pipeline 7 (fáze 45), pronájem do pipeline 6 (fáze 39), e-book do pipeline 3 (fáze 37). Zájem o prohlídku je záznam v `demands` bez obchodu. Zpráva a zdroj návštěvy jsou v `notes`. Obchody mají subjekt `iveta_smolkova` a zdroj leadu „Web“.
- Leady odeslané mimo ostrou doménu (testovací adresa, náhledy) mají v CRM před názvem `[TEST]`.
- Schéma puls-crm patří jinému projektu. Neměnit ho odsud; když se tam změní, upravit `worker/crm.ts`.
- Lokální test: `scripts/crm-local.sql` založí v lokální kopii potřebné tabulky.

## Nabídka

- Stránky berou inzeráty jen přes `src/lib/db.ts`. Tvar odpovídá tabulkám `listings` a `listing_photos`.
- Zatím jsou zdrojem dva soubory v `src/data/`: `prodane-nemovitosti.json` (skutečné prodané nemovitosti a jejich fotky z původního webu, id od 101) a `nabidka.json` (skutečná nabídka opsaná ručně z uložených stránek reality-proradost.cz, id je číslo zakázky, fotky jsou malé náhledy 600 × 450 v `src/assets/photos/nabidka/`, popis má zatím jen pozemek v Kuníně). Fotky s vodoznakem AI VIZUALIZACE mají v popisku slovo vizualizace. Do D1 se nahrají přes `npm run seed:local` / `npm run seed:remote`.
- Zkušební inzeráty mají na webu štítek „Ukázka“ a upozornění (`TestNotice.astro`). Popisy a ceny jsou vymyšlené, fotky si půjčují z prodaných nemovitostí.
- U prodaných nemovitostí uvádět jen to, co je doložené (typ, dispozice, ulice, město). Nic nedomýšlet.
- Fotky nemovitostí jsou v `src/assets/photos/prodano/`. Na web jen vlastní fotky Ivety, žádné fotobanky. Obrázky z generátorů jen jako zástupné, viz níže.
- Filtr a galerie jsou komponenty Astro s malým skriptem, bez Reactu. Volba filtru se drží v adrese. Filtr se ukáže až od osmi inzerátů.
- U inzerátu bytu a domu musí být energetická třída (zákon o hospodaření energií). Import ji musí plnit.

## Zástupné obrázky

- `src/assets/placeholder/` – obrázky vygenerované v Higgsfieldu z modelu Ivetiny podoby, s jejím souhlasem. Jen pro návrhy a testovací adresu.
- Stránky je berou jen přes `src/assets/placeholder/index.ts` (soubor, popis `alt`, případná vada) a zobrazují přes `Photo.astro`, výřezy (`vyrez/`) přes `Cutout.astro`.
- Obrázky s polem `defect` (vložený nesmyslný text) se na webu nepoužívají.
- Odkazy na úložiště Higgsfieldu na web nikdy nevkládat, vždy stáhnout do repozitáře.

## Ostrá doména

- Od 10. 12. 2026 běží web na ivetasmolkova.cz. Doména i www jsou připojené k Workeru jako vlastní domény (Cloudflare, Worker, Domains & Routes), www přesměruje Worker na hlavní doménu. Pošta zůstala u WEDOS (MX beze změny).
- Aplikace Netlify je na GitHubu pozastavená (10. 12. 2026), starý projekt cool-speculoos-90047e už nestaví.
- Postup návratu je v `docs/prepnuti-domeny.md`. Starý web běžel na 89.221.213.63 (záznamy A pro ivetasmolkova.cz a www, s proxy). Starý hosting nerušit aspoň měsíc.
- `indexable` v `src/lib/site.ts` je `true`. Testovací adresu a náhledy drží mimo vyhledávače Worker (`X-Robots-Tag` a vlastní robots.txt). Proto Worker běží i pro stránky (`run_worker_first`), statické soubory jdou mimo něj.
- V nastavení domény na Cloudflare nesmí být zapnuté blokování robotů AI (ověřeno 10. 12. 2026, vše povoleno).
- Kanonická adresa stránky je bez přípony `.html` a úvod je `/`, stejně jako v sitemap.xml.
- Na web nedávat konkrétní lhůty prodeje ani jiné sliby, které nejdou doložit. Reference jsou skutečné, převzaté z původního webu ivetasmolkova.cz/reference.

## Zbývá po přepnutí

- Nahradit zástupné obrázky ze `src/assets/placeholder/` fotkami z profesionálního focení.
- Doplnit identifikátory Skliku do `tracking` v `src/lib/site.ts` a přihlášení pro noční stahování čísel (viz Měření).
- Projít oddíl „Při přepnutí domény“ v `docs/profily-a-ai.md` (Search Console, Bing, Seznam, mapa webu, kontrola odpovědí AI).
- Jednotné údaje pro profily mimo web (Google, Firmy.cz, Sreality, sociální sítě) jsou v `docs/profily-a-ai.md`.

## Dočasná řešení

- Upozornění na nový lead e-mailem je připravené ve `worker/notify.ts`, ale vypnuté. Zapne se vazbou `send_email` (`NOTIFY`) ve `wrangler.jsonc` a secrets `NOTIFY_TO` a `NOTIFY_FROM`. Potřebuje zapnutý Email Routing a ověřenou cílovou adresu v Cloudflare. Do té doby je nový lead vidět v puls-crm.

## Pořadí prací

1. Repozitář, Astro, Tailwind, nasazení na testovací adresu.
2. Značka v Tailwindu, layout, úvod a kontakt.
3. Migrace databáze, formulář leadu s Turnstile a zápisem do D1.
4. Zápis leadu do puls-crm. Nejdřív přečíst jeho schéma a navrhnout mapování.
5. Stránky nabídky nad ručně vloženými zkušebními inzeráty.
6. Import ze zdroje, až bude jasné, co dá Proradost.
7. Chatbot s odhadem jako ostrůvek, logika do Workeru. Hotovo jako komponenta Astro se skriptem, bez Reactu.
8. Měření, cookie lišta, noční stahování čísel. Hotovo, čeká na identifikátory a přihlášení ke Google.
9. Přesměrování starých adres a přepnutí domény. Hotovo 10. 12. 2026.

## Vyhledávače a AI

- Web má být dobře čitelný i pro AI (ChatGPT, Claude, Perplexity, Gemini). Důležitá fakta psát jako prostý text ve stránce, ne jen v obrázku nebo skriptu.
- `/llms.txt` (`src/pages/llms.txt.ts`) je shrnutí pro jazykové modely. Skládá se z `src/lib/content.ts` a `src/lib/site.ts`, texty se nepíšou dvakrát.
- `/robots.txt` a `/sitemap.xml` se generují v `src/pages/`. Strukturovaná data jsou v `src/lib/seo.ts`.
- Na úvodní stránce je prvních šest častých dotazů, všechny jsou na `/caste-dotazy`. Strukturovaná data na každé z obou stránek obsahují jen otázky, které na ní jsou vidět.
- Odlišení od konkurence je sekce „V čem je to u mě jinak“ na úvodu, body jsou v `differences` v `src/lib/content.ts`. Každý bod je konkrétní závazek, který jde ověřit, ne přídavné jméno. O jiných makléřích nic netvrdit. Body potvrdil zadavatel 6. 12. 2026.
- Služby, postup, reference a časté dotazy jsou v `src/lib/content.ts`. Do strukturovaných dat ani do llms.txt nedávat nic, co není i na webu.

## Stránky služeb

- `/prodej-nemovitosti`, `/pronajem-nemovitosti`, `/o-mne` a `/reference`. Texty kroků jsou v `saleSteps` a `rentSteps`, celé reference v `refsFull` v `src/lib/content.ts`.
- Kroky pronájmu (`rentSteps`), stránka O mně a převzaté články jsou schválené (6. 12. 2026). O mně obsahuje jen doložená fakta, vlastní příběh se doplní, až ho Iveta dodá.
- Závěrečná výzva na podstránkách je `src/components/CtaBand.astro` (bez postavy).
- Hodnocení (Review) do strukturovaných dat nedávat, vlastní reference na vlastním webu vyhledávače neberou.

## Články

- `/blog` a `/blog/<slug>`. Šest článků z roku 2026 je převzatých ze starého webu na stejných adresách. Metadata jsou v `src/data/clanky.json`, texty jako vyčištěné HTML v `src/data/clanky/`, obrázky v `public/clanky/`. Načítá je `src/lib/clanky.ts`, vzhled textu je třída `.article` v `global.css`.
- Při převodu se měnily jen titulky, pomlčky v textu (nahrazené čárkou), závěrečná výzva starého webu a ilustrační obrázky (pryč). Odkazy na zdroje zůstaly.
- Články z roku 2019 (autor „admin“, zastaralé nebo mimo obor) se nepřevádějí.
- U článku je vždy datum a upozornění, že sazby a zákony platí k datu vydání.

## Adresa

- Adresu kanceláře (ulici) na web nikde neuvádět, ani v patičce, na Kontaktu nebo ve strukturovaných datech. Stačí „Olomouc a okolí“. Sídlo podnikání z ARES v patičce zůstává jako zákonný údaj.

## WhatsApp

- Tlačítka na WhatsApp mají jeho zelenou (`bg-whatsapp`) s tmavým textem, bílý text by na ní nebyl čitelný.
- Odkaz na WhatsApp jde vždy přes `site.whatsappHref` nebo `whatsappLink(text)` v `src/lib/site.ts` (stejné číslo jako telefon).
- Plovoucí tlačítko je v `src/components/WhatsAppButton.astro` a vkládá ho `Base.astro` na každou stránku. Ukazuje se jen od šířky `md`.
- Na telefonu je místo něj pevná lišta dole `src/components/MobileBar.astro` (zavolat, WhatsApp, hlavní výzva), objeví se po odrolování úvodu. Na `/odhad-ceny` a `/dekujeme` hlavní výzvu nemá. Tlačítko asistentky sedí nad ní.
