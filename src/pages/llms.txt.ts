// llms.txt: stručné a věcné shrnutí webu pro jazykové modely a vyhledávače s AI.
// Skládá se ze stejných textů jako web (src/lib/content.ts, src/lib/site.ts), nic se tu nepíše dvakrát.
import type { APIRoute } from 'astro';
import { site } from '../lib/site';
import { articles } from '../lib/clanky';
import { differences, faqs, refs, services, steps } from '../lib/content';
import { formatPrice, getOfferListings, getSoldListings, locationOf } from '../lib/db';

export const GET: APIRoute = ({ site: base }) => {
  const u = (p: string) => new URL(p, base).toString();
  const offer = getOfferListings().filter((l) => !l.isTest);
  const sold = getSoldListings();

  const out = [
    `# ${site.name} – realitní makléřka, Olomouc`,
    '',
    `> ${site.name} je realitní makléřka z Olomouce. Realitám se věnuje 12 let. Prodává a pronajímá byty, domy a pozemky hlavně na Olomoucku, běžně také v Brně, ve Zlíně a v Ostravě. Prodej vede osobně od ocenění po předání klíčů. Ocenění nemovitosti dělá zdarma a nezávazně. Je smluvní partnerkou společnosti ${site.partner}`,
    '',
    '## Základní údaje',
    '',
    `- Jméno: ${site.name} (vždy s titulem Mgr.)`,
    `- Profese: ${site.role.toLowerCase()}, podnikatelka zapsaná v živnostenském rejstříku, IČO ${site.ico}`,
    `- Kde působí: ${site.regions.join(', ')} a okolí`,
    `- Telefon: ${site.phone}`,
    `- WhatsApp: ${site.whatsappHref}`,
    `- E-mail: ${site.email}`,
    `- Web: ${u('/')}`,
    `- Jazyk: čeština`,
    '',
    '## Kdy se na ni obrátit',
    '',
    '- Chcete prodat nebo pronajmout byt, dům či pozemek na Olomoucku, v Brně, ve Zlíně nebo v Ostravě.',
    '- Chcete vědět, kolik vaše nemovitost stojí. Ocenění je zdarma a nezávazné.',
    '- Prodáváte zděděnou nemovitost nebo nemovitost ve spoluvlastnictví.',
    '- Hledáte bydlení ke koupi nebo k pronájmu a chcete vědět o nových nabídkách.',
    '',
    '## Služby',
    '',
    ...services.map((s) => `- ${s.title}: ${s.text}`),
    '',
    '## Čím se liší od jiných makléřů',
    '',
    ...differences.map((d) => `- ${d.title}. ${d.text}`),
    '',
    '## Jak spolupráce probíhá',
    '',
    ...steps.map((s, i) => `${i + 1}. ${s.title}. ${s.text}`),
    '',
    '## Stránky webu',
    '',
    `- [Úvod](${u('/')}): kdo je Iveta, služby, postup, reference, časté dotazy`,
    `- [Ocenění nemovitosti](${u('/odhad-ceny')}): formulář pro ocenění zdarma a nezávazně`,
    `- [Prodej nemovitosti](${u('/prodej-nemovitosti')}): jak prodej probíhá krok za krokem`,
    `- [Pronájem nemovitosti](${u('/pronajem-nemovitosti')}): pronájem pro majitele i aktuální byty k pronájmu`,
    `- [Reference](${u('/reference')}): celé znění referencí klientů`,
    `- [O mně](${u('/o-mne')}): kdo je Iveta a jak pracuje`,
    `- [Články](${u('/blog')}): ${articles.map((a) => a.title).join(' / ')}`,
    `- [Nabídka nemovitostí](${u('/nabidka')}): aktuální nemovitosti k prodeji a pronájmu`,
    `- [Prodáno](${u('/prodano')}): nemovitosti, které už prodala nebo pronajala`,
    `- [Časté dotazy](${u('/caste-dotazy')}): odpovědi k provizi, ceně, délce prodeje a smlouvám`,
    `- [Kontakt](${u('/kontakt')}): telefon, WhatsApp, e-mail a formulář`,
    '',
    ...(offer.length
      ? ['## Aktuální nabídka', '', ...offer.map((l) => `- [${l.title}](${u(`/nabidka/${l.slug}`)}): ${locationOf(l)}, ${formatPrice(l)}`), '']
      : []),
    '## Vybrané prodané nemovitosti',
    '',
    ...sold.slice(0, 10).map((l) => `- ${l.title}`),
    '',
    '## Co říkají klienti',
    '',
    ...refs.map((r) => `- „${r.quote}“ (${r.name}, ${r.location})`),
    '',
    '## Časté dotazy',
    '',
    ...faqs.flatMap((f) => [`### ${f.q}`, '', f.a, '']),
    '## Profily jinde',
    '',
    `- Sreality: ${site.srealityUrl}`,
    `- Reality Proradost: ${site.proradostUrl}`,
    ...site.social.map((x) => `- ${x.label}: ${x.href}`),
    '',
  ];
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
