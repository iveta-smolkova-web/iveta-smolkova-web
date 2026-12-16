// Údaje, které se opakují napříč webem. Měnit jen tady.
export const site = {
  // Jméno vždy s titulem Mgr.
  name: 'Mgr. Iveta Smolková',
  role: 'Realitní makléřka',
  partner: 'REALITY PRORADOST s.r.o.',
  // Ověřeno v ARES: fyzická osoba podnikající, zapsaná v živnostenském rejstříku od 17. 6. 2014.
  ico: '03113884',
  seat: 'V Lukách 795/29, 783 35 Horka nad Moravou',
  phone: '+420 777 879 317',
  phoneHref: 'tel:+420777879317',
  // WhatsApp na stejném čísle jako telefon.
  whatsappHref: 'https://wa.me/420777879317',
  email: 'iveta.smolkova@email.cz',
  regions: ['Olomouc', 'Brno', 'Zlín', 'Ostrava'],
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/ivetasmolkova.cz/' },
    { label: 'Instagram', href: 'https://www.instagram.com/iveta.smolkova/' },
    { label: 'YouTube', href: 'https://www.youtube.com/channel/UCxUh6EISdRrd9ZESKqE8X4A' },
  ],
  proradostUrl: 'https://www.reality-proradost.cz/reality/vse/?uzivatel=98',
  amlUrl: '/dokumenty/aml-smernice.pdf',
  srealityUrl:
    'https://www.sreality.cz/adresar/iveta-smolkova-reality-proradost-olomouc-nove-sady/38508',
} as const;

/** Odkaz, který otevře WhatsApp s předepsanou zprávou. */
export function whatsappLink(text: string): string {
  return `${site.whatsappHref}?text=${encodeURIComponent(text)}`;
}

// Veřejný klíč widgetu Cloudflare Turnstile „iveta-smolkova-web“ (platí pro ivetasmolkova.cz
// a honza-keller.workers.dev). Tajný klíč je ve Workeru jako secret TURNSTILE_SECRET.
export const turnstileSiteKey = '0x4AAAAAAGh0ZkmpAek_8joy';

// Měřicí kódy. Prázdná hodnota znamená, že se daný nástroj nenačte. Když jsou prázdné všechny,
// cookie lišta se vůbec neukáže. Nic z toho není tajné, identifikátory jsou vidět i v prohlížeči.
// Načítání a události řeší src/lib/tracking.ts, vždy až po souhlasu návštěvníka.
export const tracking = {
  /** Google Analytics 4, tvar G-XXXXXXXXXX. */
  ga4: 'G-F8JNV3ZNJM',
  /** Sklik retargeting, číslo z Nástroje > Retargeting. */
  sklikRetargeting: '',
  /** Sklik konverze, číslo konverzního kódu pro odeslaný formulář. */
  sklikConversion: '',
  /** Meta Pixel (Facebook a Instagram), číselné ID. */
  metaPixel: '',
};

// Smí web do vyhledávačů a k robotům AI? Od přepnutí na ostrou doménu ano.
// Testovací adresu a náhledy drží mimo vyhledávače Worker (hlavička X-Robots-Tag a vlastní robots.txt).
export const indexable = true;

// Hlavní výzva webu vede na formulář ocenění.
export const mainCta = {
  href: '/odhad-ceny',
  label: 'Zjistit cenu nemovitosti',
} as const;

export const nav = [
  { href: '/prodej-nemovitosti', label: 'Prodej' },
  { href: '/pronajem-nemovitosti', label: 'Pronájem' },
  { href: '/nabidka', label: 'Nabídka' },
  { href: '/prodano', label: 'Prodáno' },
  { href: '/reference', label: 'Reference' },
  { href: '/o-mne', label: 'O mně' },
  { href: '/kontakt', label: 'Kontakt' },
] as const;
