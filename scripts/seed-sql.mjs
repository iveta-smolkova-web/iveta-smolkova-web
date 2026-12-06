// Vypíše SQL, které nahraje inzeráty ze src/data/*.json (prodané i zkušební) do D1.
// Použití: npm run seed:local  nebo  npm run seed:remote
// Opakované spuštění je bezpečné: řádky se stejným id se přepíšou, nic dalšího se nemaže.
import { readFileSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const rows = [...read('prodane-nemovitosti.json'), ...read('zkusebni-inzeraty.json')];

const q = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return `'${String(v).replaceAll("'", "''")}'`;
};

const out = [];
for (const r of rows) {
  const cols = {
    id: r.id, source: r.source, source_id: r.source_id, slug: r.slug, status: r.status,
    deal_type: r.deal_type, property_type: r.property_type, layout: r.layout, title: r.title,
    description_source: r.description_source, description_own: r.description_own,
    price: r.price, price_note: r.price_note, area_m2: r.area_m2, land_m2: r.land_m2,
    city: r.city, district: r.district, street: r.street, lat: r.lat, lng: r.lng,
    energy_class: r.energy_class, params_json: JSON.stringify(r.params), source_url: r.source_url,
    first_seen_at: r.first_seen_at, updated_at: r.updated_at, sold_at: r.sold_at,
  };
  const names = Object.keys(cols);
  const updates = names.filter((n) => n !== 'id').map((n) => `${n} = excluded.${n}`).join(', ');
  out.push(
    `INSERT INTO listings (${names.join(', ')}) VALUES (${names.map((n) => q(cols[n])).join(', ')}) ` +
      `ON CONFLICT(id) DO UPDATE SET ${updates};`,
  );
}
console.log(out.join('\n'));
