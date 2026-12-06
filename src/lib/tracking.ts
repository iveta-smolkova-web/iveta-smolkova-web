// Měření návštěvnosti a reklamy. Běží jen v prohlížeči.
// Žádný měřicí kód se nenačte dřív, než k němu návštěvník dá souhlas v cookie liště.
// Identifikátory jsou v `tracking` v site.ts. Nástroj s prázdným identifikátorem se přeskočí.
import { tracking } from './site';

export interface Consent {
  /** Statistika návštěvnosti (Google Analytics). */
  analytics: boolean;
  /** Reklama a její vyhodnocení (Sklik, Meta). */
  marketing: boolean;
}

// Uložená volba. Při změně toho, k čemu souhlas je, zvýšit VERSION, lišta se pak zeptá znovu.
const KEY = 'souhlas-cookies';
const VERSION = 1;

/** Je nastavený aspoň jeden měřicí nástroj? Bez toho se lišta neukazuje. */
export const trackingEnabled = Object.values(tracking).some(Boolean);

type Win = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void; loaded?: boolean; version?: string; push?: unknown };
  _fbq?: unknown;
  rc?: { retargetingHit?: (conf: object) => void; conversionHit?: (conf: object) => void };
};
const w = window as Win;

export function readConsent(): Consent | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!saved || saved.v !== VERSION) return null;
    return { analytics: Boolean(saved.analytics), marketing: Boolean(saved.marketing) };
  } catch {
    return null;
  }
}

/** Uloží volbu. Když návštěvník něco odvolá, smaže cookies měření a stránku načte znovu bez skriptů. */
export function saveConsent(consent: Consent): void {
  const before = readConsent();
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...consent, at: new Date().toISOString() }));
  } catch {
    // Bez úložiště volba vydrží jen do načtení další stránky. Měření se i tak řídí tím, co člověk zvolil teď.
  }
  const revoked = before && ((before.analytics && !consent.analytics) || (before.marketing && !consent.marketing));
  if (revoked) {
    clearCookies();
    location.reload();
    return;
  }
  applyConsent(consent);
}

function clearCookies(): void {
  const host = location.hostname;
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
  document.cookie.split(';').forEach((pair) => {
    const name = pair.split('=')[0].trim();
    if (!/^(_ga|_gid|_gat|_gcl|_fbp|_fbc)/.test(name)) return;
    domains.forEach((domain) => {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`;
    });
  });
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(src));
    document.head.append(script);
  });
}

let gaLoaded = false;
let gaAds = false;
let sklikHit = false;
let metaLoaded = false;
let sklik: Promise<void> | null = null;

function gtag(..._args: unknown[]): void {
  // Google čeká objekt `arguments`, ne pole.
  // eslint-disable-next-line prefer-rest-params
  (w.dataLayer ??= []).push(arguments);
}

function googleConsent(consent: Consent) {
  const ads = consent.marketing ? 'granted' : 'denied';
  return { analytics_storage: 'granted', ad_storage: ads, ad_user_data: ads, ad_personalization: ads };
}

function loadSklik(): Promise<void> {
  // Když se skript nenačte (blokování reklam), měření se tiše přeskočí.
  return (sklik ??= loadScript('https://c.seznam.cz/js/rc.js').catch(() => undefined));
}

/** Načte nástroje, ke kterým je souhlas. Dá se volat opakovaně, nic se nenačte dvakrát. */
export function applyConsent(consent: Consent | null = readConsent()): void {
  if (!consent) return;

  if (consent.analytics && tracking.ga4) {
    if (!gaLoaded) {
      gaLoaded = true;
      gaAds = consent.marketing;
      w.gtag = gtag;
      gtag('consent', 'default', googleConsent(consent));
      gtag('js', new Date());
      gtag('config', tracking.ga4);
      loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tracking.ga4)}`).catch(() => undefined);
    } else if (gaAds !== consent.marketing) {
      gaAds = consent.marketing;
      gtag('consent', 'update', googleConsent(consent));
    }
  }

  if (consent.marketing && tracking.metaPixel && !metaLoaded) {
    metaLoaded = true;
    // Zkrácená podoba oficiálního kódu Meta Pixelu: fronta volání, dokud se skript nenačte.
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as NonNullable<Win['fbq']> & { queue: unknown[] };
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.push = fbq;
    w.fbq = fbq;
    w._fbq = fbq;
    fbq('init', tracking.metaPixel);
    fbq('track', 'PageView');
    loadScript('https://connect.facebook.net/en_US/fbevents.js').catch(() => undefined);
  }

  if (consent.marketing && tracking.sklikRetargeting && !sklikHit) {
    sklikHit = true;
    const rtgId = Number(tracking.sklikRetargeting);
    loadSklik().then(() => w.rc?.retargetingHit?.({ rtgId, consent: 1 }));
  }
}

/** Drobná událost do statistiky (klik na telefon, otevření asistentky). Bez souhlasu neudělá nic. */
export function trackEvent(name: string, params: Record<string, string> = {}): void {
  const consent = readConsent();
  if (!consent?.analytics || !tracking.ga4) return;
  applyConsent(consent);
  gtag('event', name, params);
}

/** Konverze: návštěvník odeslal formulář. `type` je typ leadu (odhad, poptavka, kontakt, chat…). */
export function trackLead(type: string): void {
  const consent = readConsent();
  if (!consent) return;
  applyConsent(consent);

  if (consent.analytics && tracking.ga4) gtag('event', 'generate_lead', { lead_type: type });
  if (consent.marketing && tracking.metaPixel) w.fbq?.('track', 'Lead', { content_category: type });
  if (consent.marketing && tracking.sklikConversion) {
    const id = Number(tracking.sklikConversion);
    loadSklik().then(() => w.rc?.conversionHit?.({ id, value: null, consent: 1 }));
  }
}
