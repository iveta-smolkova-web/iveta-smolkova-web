// POST /api/lead
// Přijme formulář z webu, ověří Turnstile a zapíše lead do D1.
// Potom ho zapíše i do puls-crm (worker/crm.ts) a poznamená si čas do crm_synced_at.
// Když zápis do puls-crm selže, lead zůstává v D1 s prázdným crm_synced_at a formulář i tak projde.
// Nakonec pošle upozornění e-mailem (worker/notify.ts), na které odpověď formuláře nečeká.

import type { Env } from '../index';
import { syncLeadToCrm } from '../crm';
import { notifyLead } from '../notify';
import { rozmeziTextem, spocitejOdhad, type Odhad } from '../odhad';

const TYPES = ['odhad', 'poptavka', 'ebook', 'kontakt', 'chat'] as const;
type LeadType = (typeof TYPES)[number];

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Znění informace u formuláře. Ukládá se ke každému leadu, aby šlo doložit,
// co člověk při odeslání viděl. Při změně textu ve formuláři změnit i tady.
export const CONSENT_TEXT_VERSION = '2026-12-06';
const CONSENT_INFO =
  'Odesláním formuláře beru na vědomí zpracování osobních údajů za účelem vyřízení dotazu podle Zásad ochrany osobních údajů.';
const CONSENT_MARKETING =
  'Souhlasím se zasíláním novinek a tipů k nemovitostem e-mailem. Souhlas mohu kdykoli odvolat.';

interface LeadInput {
  type: LeadType;
  name: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  listingId: number | null;
  payload: Record<string, unknown> | null;
  utm: Record<'source' | 'medium' | 'campaign' | 'content' | 'term', string | null>;
  referrer: string | null;
  landingPage: string | null;
  consentMarketing: boolean;
}

class InputError extends Error {}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function parseLead(data: Record<string, unknown>): LeadInput {
  const type = text(data.type, 20) ?? 'kontakt';
  if (!TYPES.includes(type as LeadType)) throw new InputError('Neznámý typ formuláře.');

  const name = text(data.name, 120);
  const email = text(data.email, 200);
  const phone = text(data.phone, 40);

  if (!name) throw new InputError('Napište prosím své jméno.');
  if (!email && !phone) throw new InputError('Nechte mi prosím telefon nebo e-mail, ať se vám můžu ozvat.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError('E-mail nevypadá správně.');
  if (phone && !/^[+\d][\d\s()/-]{7,}$/.test(phone)) throw new InputError('Telefon nevypadá správně.');

  const listingId = Number(data.listing_id);
  const payload =
    data.payload && typeof data.payload === 'object' && !Array.isArray(data.payload)
      ? (data.payload as Record<string, unknown>)
      : null;
  if (payload && JSON.stringify(payload).length > 8000) throw new InputError('Formulář je příliš dlouhý.');

  return {
    type: type as LeadType,
    name,
    email,
    phone,
    message: text(data.message, 4000),
    listingId: Number.isInteger(listingId) && listingId > 0 ? listingId : null,
    payload,
    utm: {
      source: text(data.utm_source, 200),
      medium: text(data.utm_medium, 200),
      campaign: text(data.utm_campaign, 200),
      content: text(data.utm_content, 200),
      term: text(data.utm_term, 200),
    },
    referrer: text(data.referrer, 500),
    landingPage: text(data.landing_page, 500),
    consentMarketing: data.consent_marketing === true || data.consent_marketing === 'on' || data.consent_marketing === '1',
  };
}

async function verifyTurnstile(token: string | null, request: Request, env: Env): Promise<boolean> {
  if (!token || !env.TURNSTILE_SECRET) return false;
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.set('remoteip', ip);
  try {
    // TURNSTILE_VERIFY_URL slouží jen pro lokální testy bez přístupu k internetu.
    const res = await fetch(env.TURNSTILE_VERIFY_URL || VERIFY_URL, { method: 'POST', body });
    const result = (await res.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

async function insertLead(db: D1Database, lead: LeadInput): Promise<{ id: number; lead: LeadInput }> {
  // Inzerát mezitím mohl z databáze zmizet (stará stránka v mezipaměti). Poptávku kvůli tomu
  // neztratíme: uloží se bez vazby na inzerát, odkud přišla, je vidět v landing_page.
  if (lead.listingId !== null) {
    const exists = await db.prepare('SELECT 1 FROM listings WHERE id = ?').bind(lead.listingId).first();
    if (!exists) lead = { ...lead, listingId: null };
  }

  const consentText = lead.consentMarketing
    ? `[${CONSENT_TEXT_VERSION}] ${CONSENT_INFO} ${CONSENT_MARKETING}`
    : `[${CONSENT_TEXT_VERSION}] ${CONSENT_INFO}`;

  const result = await db
    .prepare(
      `INSERT INTO leads (
        created_at, type, name, email, phone, message, listing_id, payload_json,
        utm_source, utm_medium, utm_campaign, utm_content, utm_term,
        referrer, landing_page, consent_marketing, consent_text
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      new Date().toISOString(),
      lead.type,
      lead.name,
      lead.email,
      lead.phone,
      lead.message,
      lead.listingId,
      lead.payload ? JSON.stringify(lead.payload) : null,
      lead.utm.source,
      lead.utm.medium,
      lead.utm.campaign,
      lead.utm.content,
      lead.utm.term,
      lead.referrer,
      lead.landingPage,
      lead.consentMarketing ? 1 : 0,
      consentText,
    )
    .run();
  return { id: result.meta.last_row_id, lead };
}

type ListingInfo = { title: string; deal_type: string; property_type: string; city: string | null };

async function findListing(env: Env, lead: LeadInput): Promise<ListingInfo | null> {
  if (lead.listingId === null) return null;
  return env.DB.prepare('SELECT title, deal_type, property_type, city FROM listings WHERE id = ?')
    .bind(lead.listingId)
    .first<ListingInfo>();
}

// Všechno mimo ostrou doménu je zkouška a v CRM i v upozornění se tak označí.
function isTest(request: Request): boolean {
  const host = new URL(request.url).hostname;
  return host !== 'ivetasmolkova.cz' && host !== 'www.ivetasmolkova.cz';
}

async function pushToCrm(
  env: Env,
  id: number,
  lead: LeadInput,
  listing: ListingInfo | null,
  test: boolean,
): Promise<void> {
  if (!env.CRM) return;
  await syncLeadToCrm(env.CRM, {
    id,
    type: lead.type,
    name: lead.name ?? '',
    email: lead.email,
    phone: lead.phone,
    message: lead.message,
    payload: lead.payload,
    utm: lead.utm,
    referrer: lead.referrer,
    landingPage: lead.landingPage,
    consentMarketing: lead.consentMarketing,
    listing,
    test,
  });
  await env.DB.prepare('UPDATE leads SET crm_synced_at = ? WHERE id = ?').bind(new Date().toISOString(), id).run();
}

export async function handleLead(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Metoda není povolena.' }, { status: 405, headers: { Allow: 'POST' } });
  }

  // Formulář posílá JSON. Bez JavaScriptu přijde běžné odeslání formuláře,
  // na které odpovídáme přesměrováním místo JSON.
  const isJson = (request.headers.get('Content-Type') ?? '').includes('application/json');
  const fail = (message: string, status: number) =>
    isJson
      ? Response.json({ error: message }, { status })
      : new Response(`${message}\n\nVraťte se prosím zpět a zkuste to znovu.`, {
          status,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });

  let data: Record<string, unknown>;
  try {
    data = isJson
      ? ((await request.json()) as Record<string, unknown>)
      : Object.fromEntries(await request.formData());
  } catch {
    return fail('Formulář se nepodařilo přečíst.', 400);
  }
  if (!data || typeof data !== 'object') return fail('Formulář se nepodařilo přečíst.', 400);

  // Past na roboty: pole, které člověk nevidí. Tváříme se, že vše proběhlo.
  if (text(data.website, 10)) {
    return isJson ? Response.json({ ok: true }) : Response.redirect(new URL('/dekujeme', request.url).toString(), 303);
  }

  let lead: LeadInput;
  try {
    lead = parseLead(data);
  } catch (err) {
    if (err instanceof InputError) return fail(err.message, 400);
    throw err;
  }

  const token = text(data['cf-turnstile-response'], 4000);
  if (!(await verifyTurnstile(token, request, env))) {
    return fail('Nepodařilo se ověřit, že nejste robot. Zkuste to prosím znovu, nebo mi zavolejte.', 403);
  }

  // Okamžitý odhad (worker/odhad.ts). Ukázané rozmezí se uloží k leadu, ať Iveta na schůzce ví,
  // jaké číslo člověk viděl. Když se odhad spočítat nedá nebo výpočet selže, formulář projde bez něj.
  let odhad: Odhad | null = null;
  if (lead.type === 'odhad' && lead.payload) {
    try {
      odhad = await spocitejOdhad(env.DB, lead.payload);
    } catch (err) {
      console.error('Výpočet odhadu selhal', err);
    }
    if (odhad) {
      lead = {
        ...lead,
        payload: { ...lead.payload, odhad },
        message: [
          lead.message,
          `Na webu ukázané rozmezí: ${rozmeziTextem(odhad)} (nabídkové ceny, okres ${odhad.okres}, ${odhad.n} nabídek)`,
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }
  }

  let saved: { id: number; lead: LeadInput };
  try {
    saved = await insertLead(env.DB, lead);
  } catch (err) {
    console.error('Zápis leadu selhal', err);
    return fail('Zprávu se nepodařilo uložit. Zkuste to prosím znovu, nebo mi zavolejte.', 500);
  }

  const test = isTest(request);
  let listing: ListingInfo | null = null;
  try {
    listing = await findListing(env, saved.lead);
    await pushToCrm(env, saved.id, saved.lead, listing, test);
  } catch (err) {
    // Lead je bezpečně v D1, do CRM se dá doplnit později podle prázdného crm_synced_at.
    console.error(`Zápis leadu ${saved.id} do puls-crm selhal`, err);
  }

  // Upozornění běží na pozadí, ať člověk nečeká na poštu. Chyba se jen zapíše do logu.
  ctx.waitUntil(
    notifyLead(env, {
      id: saved.id,
      type: saved.lead.type,
      name: saved.lead.name,
      email: saved.lead.email,
      phone: saved.lead.phone,
      message: saved.lead.message,
      payload: saved.lead.payload,
      listingTitle: listing?.title ?? null,
      landingPage: saved.lead.landingPage,
      utmSource: saved.lead.utm.source,
      test,
    }).catch((err) => console.error(`Upozornění na lead ${saved.id} se neodeslalo`, err)),
  );

  if (!isJson) return Response.redirect(new URL('/dekujeme', request.url).toString(), 303);
  return Response.json(odhad ? { ok: true, odhad } : { ok: true });
}
