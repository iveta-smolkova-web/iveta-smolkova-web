// Upozornění na nový lead e-mailem.
// Posílá se přes Cloudflare Email Service (vazba NOTIFY). Na bezplatném tarifu jde poslat
// jen na adresu ověřenou v Email Routing a jen z domény, která má Email Routing zapnutý.
// Adresy jsou secrets NOTIFY_TO a NOTIFY_FROM, do repozitáře nepatří.
// Když vazba nebo některá adresa chybí, upozornění se přeskočí a lead zůstává v D1 a v puls-crm.

import type { Env } from './index';

export interface LeadNotice {
  id: number;
  type: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  payload: Record<string, unknown> | null;
  listingTitle: string | null;
  landingPage: string | null;
  utmSource: string | null;
  test: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  odhad: 'Ocenění nemovitosti',
  poptavka: 'Zájem o nemovitost z nabídky',
  ebook: 'E-book',
  kontakt: 'Dotaz z kontaktního formuláře',
  chat: 'Chat',
};

// Hlavička e-mailu nesmí obsahovat konec řádku, jinak by šla podvrhnout další hlavička.
const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();

export function buildNotice(lead: LeadNotice): { subject: string; text: string } {
  const label = TYPE_LABELS[lead.type] ?? lead.type;
  const subject = oneLine(`${lead.test ? '[TEST] ' : ''}Nová poptávka z webu, ${lead.name ?? 'bez jména'} (${label})`);

  const lines: string[] = [label, ''];
  const row = (name: string, value: string | null | undefined) => {
    if (value) lines.push(`${name}: ${value}`);
  };
  row('Jméno', lead.name);
  row('Telefon', lead.phone);
  row('E-mail', lead.email);
  row('Nemovitost', lead.listingTitle);
  if (lead.message) lines.push('', 'Zpráva:', lead.message);

  const details = Object.entries(lead.payload ?? {}).filter(([, v]) => v !== null && v !== '');
  if (details.length) {
    lines.push('', 'Odpovědi z formuláře:');
    for (const [key, value] of details) {
      lines.push(`${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`);
    }
  }

  lines.push('');
  row('Stránka', lead.landingPage);
  row('Zdroj', lead.utmSource);
  lines.push(`Číslo leadu: ${lead.id}`);
  if (lead.test) lines.push('', 'Zkušební odeslání z testovací adresy, ne skutečný zájemce.');

  return { subject, text: lines.join('\n') };
}

/** Vrací true, když se e-mail odeslal, false, když upozornění není nastavené. */
export async function notifyLead(env: Env, lead: LeadNotice): Promise<boolean> {
  if (!env.NOTIFY || !env.NOTIFY_TO || !env.NOTIFY_FROM) return false;
  const { subject, text } = buildNotice(lead);
  await env.NOTIFY.send({
    from: env.NOTIFY_FROM,
    to: env.NOTIFY_TO,
    subject,
    text,
    // Odpověď na upozornění jde rovnou zájemci.
    ...(lead.email ? { replyTo: lead.email } : {}),
  });
  return true;
}
