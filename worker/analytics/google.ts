// Přihlášení ke Google API servisním účtem. Klíč je secret GOOGLE_SERVICE_ACCOUNT
// (celý JSON soubor staženého klíče). Servisní účet musí mít v Google Analytics roli Čtenář
// a v Search Console přístup k webu.

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

const TOKEN_URL = 'https://oauth2.googleapis.com/token';

const base64url = (data: ArrayBuffer | string): string => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Vymění podepsaný JWT za krátkodobý přístupový token pro dané oprávnění. */
export async function googleToken(serviceAccountJson: string, scope: string): Promise<string> {
  const account = JSON.parse(serviceAccountJson) as ServiceAccount;
  const pem = account.private_key.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    'pkcs8',
    der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${base64url(
    JSON.stringify({ iss: account.client_email, scope, aud: TOKEN_URL, iat: now, exp: now + 600 }),
  )}`;
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${base64url(signature)}`,
    }),
  });
  if (!res.ok) throw new Error(`Google token ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

export interface MetricRow {
  day: string;
  source: 'ga4' | 'gsc';
  dimension: string;
  metric: string;
  value: number;
}

/** Den ve tvaru RRRR-MM-DD, `daysAgo` dní před dneškem (UTC). */
export function dayAgo(daysAgo: number, now = new Date()): string {
  return new Date(now.getTime() - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

/** Zapíše řádky do metrics_daily. Opakované stažení téhož dne hodnoty přepíše. */
export async function saveMetrics(db: D1Database, rows: MetricRow[]): Promise<void> {
  if (!rows.length) return;
  const statement = db.prepare(
    'INSERT OR REPLACE INTO metrics_daily (day, source, dimension, metric, value) VALUES (?, ?, ?, ?, ?)',
  );
  const batch = rows.map((r) => statement.bind(r.day, r.source, r.dimension, r.metric, r.value));
  // D1 bere v jedné dávce omezený počet příkazů, proto po stovkách.
  for (let i = 0; i < batch.length; i += 100) await db.batch(batch.slice(i, i + 100));
}
