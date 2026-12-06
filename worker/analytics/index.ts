// Noční stahování čísel do tabulky metrics_daily. Spouští ho cron (wrangler.jsonc, triggers).
// Zdroj se stahuje jen tehdy, když má nastavené přihlášení. Chyba jednoho zdroje nezastaví druhý.
import type { Env } from '../index';
import { fetchGa4 } from './ga4';
import { fetchGsc } from './gsc';
import { dayAgo, saveMetrics } from './google';

export async function runAnalytics(env: Env, now = new Date()): Promise<string[]> {
  const log: string[] = [];
  const account = env.GOOGLE_SERVICE_ACCOUNT;
  if (!account) return ['Chybí GOOGLE_SERVICE_ACCOUNT, nic se nestahuje.'];

  const job = async (name: string, run: () => Promise<number>) => {
    try {
      log.push(`${name}: ${await run()} řádků`);
    } catch (error) {
      log.push(`${name}: chyba ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  if (env.GA4_PROPERTY_ID) {
    await job('ga4', async () => {
      const rows = await fetchGa4(account, env.GA4_PROPERTY_ID!, dayAgo(1, now));
      await saveMetrics(env.DB, rows);
      return rows.length;
    });
  }
  if (env.GSC_SITE_URL) {
    // Search Console má data se zpožděním dvou až tří dnů.
    await job('gsc', async () => {
      const rows = await fetchGsc(account, env.GSC_SITE_URL!, dayAgo(3, now));
      await saveMetrics(env.DB, rows);
      return rows.length;
    });
  }
  log.forEach((line) => console.log(`[analytics] ${line}`));
  return log;
}
