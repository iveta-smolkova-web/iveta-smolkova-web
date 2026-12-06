// Zápis leadu z webu do puls-crm (databáze D1 „puls-crm“, vazba CRM).
// Mapování odsouhlasené 6. 12. 2026:
// - kontakt: najít podle e-mailu nebo telefonu, jinak založit se zdrojem „web ivetasmolkova.cz“,
// - odhad ceny, obecný dotaz, chat: obchod v pipeline 7 „Web — Prodej nemovitosti“, fáze 45 „Nový lead“,
// - dotaz na pronájem: pipeline 6 „Web — Pronájem bytu“, fáze 39 „Nový lead“,
// - e-book: pipeline 3, fáze 37 „Odeslaný e-book - prodej“,
// - zájem o prohlídku inzerátu: kontakt a záznam v poptávkách (demands), bez obchodu,
// - zpráva a zdroj návštěvy: poznámka (notes).
// U obchodů subjekt iveta_smolkova a zdroj leadu „Web“.

export const CRM_SOURCE = 'web ivetasmolkova.cz';
const ENTITY = 'iveta_smolkova';

export interface CrmLead {
  id: number;
  type: 'odhad' | 'poptavka' | 'ebook' | 'kontakt' | 'chat';
  name: string;
  email: string | null;
  phone: string | null;
  message: string | null;
  payload: Record<string, unknown> | null;
  utm: Record<string, string | null>;
  referrer: string | null;
  landingPage: string | null;
  consentMarketing: boolean;
  /** Inzerát, ke kterému poptávka patří, pokud ho známe. */
  listing: { title: string; deal_type: string; property_type: string; city: string | null } | null;
  /** Lead z testovací adresy nebo náhledu, v CRM se označí. */
  test: boolean;
}

/** Devět číslic českého čísla bez předvolby a mezer, pro porovnání. */
function phoneKey(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : null;
}

async function findOrCreateContact(db: D1Database, lead: CrmLead): Promise<number> {
  const email = lead.email?.toLowerCase() ?? null;
  const phone = phoneKey(lead.phone);
  const found = await db
    .prepare(
      `SELECT id FROM contacts
       WHERE (?1 IS NOT NULL AND lower(email) = ?1)
          OR (?2 IS NOT NULL AND substr(replace(replace(replace(replace(coalesce(phone, ''), ' ', ''), '-', ''), '/', ''), '+', ''), -9) = ?2)
       ORDER BY id LIMIT 1`,
    )
    .bind(email, phone)
    .first<{ id: number }>();
  if (found) {
    // Chybějící údaj doplníme, nic nepřepisujeme.
    await db
      .prepare(
        `UPDATE contacts SET email = coalesce(email, ?1), phone = coalesce(phone, ?2),
           gdpr_consent_at = coalesce(gdpr_consent_at, ?3), updated_at = datetime('now') WHERE id = ?4`,
      )
      .bind(lead.email, lead.phone, lead.consentMarketing ? new Date().toISOString() : null, found.id)
      .run();
    return found.id;
  }
  const created = await db
    .prepare(`INSERT INTO contacts (name, phone, email, source, gdpr_consent_at) VALUES (?, ?, ?, ?, ?)`)
    .bind(lead.name, lead.phone, lead.email, CRM_SOURCE, lead.consentMarketing ? new Date().toISOString() : null)
    .run();
  return created.meta.last_row_id;
}

function dealTarget(lead: CrmLead): { pipeline: number; stage: number; caseType: string; label: string } {
  if (lead.type === 'ebook') return { pipeline: 3, stage: 37, caseType: 'prodej', label: 'E-book' };
  if (lead.payload?.deal === 'pronajem') return { pipeline: 6, stage: 39, caseType: 'pronajem', label: 'Pronájem' };
  const label = lead.type === 'odhad' ? 'Odhad ceny' : lead.type === 'chat' ? 'Chat' : 'Dotaz';
  return { pipeline: 7, stage: 45, caseType: 'prodej', label };
}

function noteText(lead: CrmLead): string {
  const utm = Object.entries(lead.utm)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
  return [
    `Lead z webu ivetasmolkova.cz (č. ${lead.id}, formulář „${lead.type}“).`,
    lead.listing && `Inzerát: ${lead.listing.title}`,
    lead.message && `Zpráva: ${lead.message}`,
    lead.payload && `Údaje z formuláře: ${JSON.stringify(lead.payload)}`,
    lead.landingPage && `Stránka: ${lead.landingPage}`,
    lead.referrer && `Přišel z: ${lead.referrer}`,
    utm && `Kampaň: ${utm}`,
    `Souhlas s novinkami: ${lead.consentMarketing ? 'ano' : 'ne'}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Zapíše lead do puls-crm. Vrací id kontaktu a případně obchodu. */
export async function syncLeadToCrm(db: D1Database, lead: CrmLead): Promise<{ contactId: number; dealId: number | null }> {
  const contactId = await findOrCreateContact(db, lead);
  const mark = lead.test ? '[TEST] ' : '';
  let dealId: number | null = null;

  if (lead.type === 'poptavka') {
    await db
      .prepare(`INSERT INTO demands (contact_id, deal_type, property_type, localities, notes) VALUES (?, ?, ?, ?, ?)`)
      .bind(
        contactId,
        lead.listing?.deal_type ?? null,
        lead.listing?.property_type ?? null,
        lead.listing?.city ?? null,
        `${mark}Zájem o prohlídku${lead.listing ? `: ${lead.listing.title}` : ''} (web ivetasmolkova.cz)`,
      )
      .run();
  } else {
    const t = dealTarget(lead);
    const deal = await db
      .prepare(
        `INSERT INTO deals (title, pipeline_id, stage_id, contact_id, status, source, lead_source, case_type,
           acting_entity, stage_changed_at)
         VALUES (?, ?, ?, ?, 'open', ?, 'Web', ?, ?, datetime('now'))`,
      )
      .bind(`${mark}[Web ivetasmolkova.cz] ${t.label} — ${lead.name}`, t.pipeline, t.stage, contactId, CRM_SOURCE, t.caseType, ENTITY)
      .run();
    dealId = deal.meta.last_row_id;
  }

  await db
    .prepare(`INSERT INTO notes (deal_id, contact_id, content) VALUES (?, ?, ?)`)
    .bind(dealId, contactId, mark + noteText(lead))
    .run();
  return { contactId, dealId };
}
