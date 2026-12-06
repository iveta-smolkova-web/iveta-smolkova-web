// Noční stažení čísel z Google Analytics 4 (Data API). Za každý den uloží návštěvy, uživatele
// a konverze podle kanálu (dimenze „kanal:Organic Search“) a součet za celý web („celkem“).
import { googleToken, type MetricRow } from './google';

const METRICS = ['sessions', 'totalUsers', 'keyEvents'] as const;

interface Report {
  rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[];
}

export async function fetchGa4(serviceAccount: string, propertyId: string, day: string): Promise<MetricRow[]> {
  const token = await googleToken(serviceAccount, 'https://www.googleapis.com/auth/analytics.readonly');
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dateRanges: [{ startDate: day, endDate: day }],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }],
      metrics: METRICS.map((name) => ({ name })),
      limit: 50,
    }),
  });
  if (!res.ok) throw new Error(`GA4 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const report = (await res.json()) as Report;

  const rows: MetricRow[] = [];
  const total = METRICS.map(() => 0);
  for (const row of report.rows ?? []) {
    METRICS.forEach((metric, i) => {
      const value = Number(row.metricValues[i]?.value ?? 0);
      total[i] += value;
      rows.push({ day, source: 'ga4', dimension: `kanal:${row.dimensionValues[0].value}`, metric, value });
    });
  }
  // Součet uživatelů přes kanály není přesný počet lidí (jeden může přijít dvěma kanály), na trend stačí.
  METRICS.forEach((metric, i) => rows.push({ day, source: 'ga4', dimension: 'celkem', metric, value: total[i] }));
  return rows;
}
