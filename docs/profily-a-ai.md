# Profily mimo web a viditelnost v AI

AI (ChatGPT, Claude, Perplexity, Gemini) skládá odpovědi z webu Ivety i z toho, co o ní najde jinde.
Všude proto musí být stejné údaje. Tenhle soubor je jejich jediný zdroj; na webu jsou v `src/lib/site.ts`.

## Jednotné údaje

| Údaj | Přesné znění |
|---|---|
| Jméno | Mgr. Iveta Smolková |
| Co dělá | realitní makléřka |
| Kde působí | Olomouc a okolí, Brno, Zlín |
| Telefon a WhatsApp | +420 777 879 317 |
| E-mail | iveta.smolkova@email.cz (viz otevřené body) |
| Web | https://ivetasmolkova.cz |
| Partner | REALITY PRORADOST s.r.o. |
| Adresa | neuvádět ulici, jen „Olomouc a okolí“ |

Krátký popis (do 160 znaků):
> Mgr. Iveta Smolková, realitní makléřka z Olomouce. Prodej a pronájem bytů, domů a pozemků na Olomoucku, v Brně a Zlíně. Ocenění zdarma.

Delší popis:
> Jsem Mgr. Iveta Smolková, realitní makléřka z Olomouce. Realitám se věnuji 12 let. Prodávám a pronajímám byty, domy a pozemky hlavně na Olomoucku, běžně také v Brně a ve Zlíně. Celý prodej vedu osobně, od ocenění přes prohlídky a smlouvy po předání klíčů. Ocenění nemovitosti dělám zdarma a nezávazně.

## Stav k 6. 12. 2026 (ověřeno vyhledáváním, do profilů jsme nesahali)

| Kde | Stav | Co upravit |
|---|---|---|
| Sreality (adresář makléřů) | profil existuje, telefon sedí | uvádí pobočku Trnkova a e-mail smolkova@reality-proradost.cz; doplnit titul, popis a odkaz na web |
| reality-proradost.cz | profil existuje („Mgr. Iveta Smolková“) | doplnit odkaz na web a stejný popis |
| Starý web ivetasmolkova.cz | stále běží | v údajích pro vyhledávače má Moravskoslezský kraj a adresu v Horce; zmizí přepnutím domény |
| Firmy.cz | vlastní zápis jsme nenašli | založit |
| Firemní profil na Googlu | neověřeno | založit nebo převzít |
| Facebook, Instagram, YouTube | neověřeno (bez přihlášení nejdou přečíst) | zkontrolovat jméno, popis, telefon a odkaz na web |

## Co založit

1. **Firemní profil na Googlu** (business.google.com). Název „Mgr. Iveta Smolková – realitní makléřka“, kategorie „Realitní makléř“. Zvolit „firma bez provozovny, jezdím za zákazníky“ a oblast Olomouc, Brno, Zlín: adresa se pak nezobrazuje. Ověření přijde na telefon nebo poštou a musí ho udělat Iveta.
2. **Firmy.cz** (firmy.cz, „Přidat firmu“, účet Seznam). Stejný název, popis, telefon, web. Adresu lze skrýt volbou „bez provozovny“.
3. Do obou nahrát logo a portrét z focení a popis výše.

## Recenze

Po každém dokončeném obchodu poslat klientovi odkaz na recenzi na Googlu a na Firmy.cz.
Na web dávat jen skutečné recenze se souhlasem klienta.

## Při přepnutí domény

- `indexable` v `src/lib/site.ts` na `true`.
- Cloudflare, doména ivetasmolkova.cz: vypnuté „Block AI bots“ i spravovaný `robots.txt`, jinak roboty AI zastaví dřív, než se dostanou k našemu.
- Po přepnutí ověřit `https://ivetasmolkova.cz/robots.txt`, `/llms.txt` a `/sitemap.xml`.
- Přidat web do Google Search Console, Bing Webmaster Tools a Seznam Webmaster a odeslat mapu webu. Bing je zdrojem pro ChatGPT a Copilot.
- Za 3 až 4 týdny se zeptat ChatGPT, Claude, Perplexity a Gemini na „realitní makléřka Olomouc“ a „Iveta Smolková“ a zapsat, co odpoví.

## Odloženo

- Články s konkrétními odpověďmi (prodej zděděného bytu, ceny bytů v Olomouci). Přijdou s blogem.

## Otevřené body

- Který e-mail je hlavní: iveta.smolkova@email.cz (web), nebo smolkova@reality-proradost.cz (Sreality)? Všude má být jeden.
- Sreality a Proradost uvádějí pobočku Trnkova. Jestli se má skrýt i tam, musí to změnit Proradost.
