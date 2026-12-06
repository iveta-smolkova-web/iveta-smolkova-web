// Noční stažení čísel z Google Search Console. Za den uloží součet za web („celkem“)
// a padesát nejčastějších dotazů („dotaz:prodej bytu olomouc“): kliknutí, zobrazení a průměrnou pozici.
import { googleToken, type MetricRow } from './google';

interface SearchRow {
  keys?: string[];
  clicks: number;
  impressions: number;
  position: number;
}

export async function fetchGsc(serviceAccount: string, siteUrl: string, day: string): Promise<MetricRow[]> {
  const token = await googleToken(serviceAccount, 'https://www.googleapis.com/auth/webmasters.readonly');
  const query = async (body: object): Promise<SearchRow[]> => {
    const res = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate: day, endDate: day, ...body }),
      },
    );
    if (!res.ok) throw new Error(`GSC ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return ((await res.json()) as { rows?: SearchRow[] }).rows ?? [];
  };

  const rows: MetricRow[] = [];
  const add = (dimension: string, r: SearchRow) => {
    rows.push({ day, source: 'gsc', dimension, metric: 'clicks', value: r.clicks });
    rows.push({ day, source: 'gsc', dimension, metric: 'impressions', value: r.impressions });
    rows.push({ day, source: 'gsc', dimension, metric: 'position', value: Math.round(r.position * 10) / 10 });
  };

  const [total] = await query({});
  if (total) add('celkem', total);
  for (const r of await query({ dimensions: ['query'], rowLimit: 50 })) add(`dotaz:${r.keys?.[0] ?? ''}`, r);
  return rows;
}
