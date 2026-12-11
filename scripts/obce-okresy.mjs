// Vytvoří src/data/obce-okresy.json: název obce nebo části města -> kód okresu.
// Kódy okresů jsou stejné jako DistrictId v IRmonitoru (číselník ČSÚ).
// Podle toho Worker pozná, ze kterého okresu brát ceny pro okamžitý odhad (worker/odhad.ts).
//
// Seznam obcí je uložený v scripts/data/obce-wikidata.json (stav k prosinci 2026). Vznikl z Wikidat
// dotazem na obce (Q5153359) ležící v daném okrese (Q548611) přes vlastnost P131, s popisky v češtině.
// Obce se mění jen výjimečně, proto se seznam nestahuje při každém sestavení.
//
// Části velkých měst jsou dopsané ručně níže, protože je lidé píšou místo názvu města.
//
// Spuštění: node scripts/obce-okresy.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const OKRESY = {
  3805: 'okres Olomouc',
  3808: 'okres Přerov',
  3709: 'okres Prostějov',
  3809: 'okres Šumperk',
  3811: 'okres Jeseník',
  3702: 'okres Brno-město',
  3703: 'okres Brno-venkov',
  3705: 'okres Zlín',
  3712: 'okres Vyškov',
  3708: 'okres Kroměříž',
};

// Části měst a sídliště, která lidé píšou místo názvu obce.
const CASTI = {
  3805: [
    'Bělidla', 'Černovír', 'Chomoutov', 'Chválkovice', 'Droždín', 'Hejčín', 'Hodolany', 'Holice',
    'Klášterní Hradisko', 'Lazce', 'Lošov', 'Nedvězí', 'Nemilany', 'Neředín', 'Nová Ulice', 'Nové Sady',
    'Nový Svět', 'Pavlovičky', 'Povel', 'Řepčín', 'Slavonín', 'Svatý Kopeček', 'Topolany', 'Týneček',
    'Šibeník',
  ],
  3702: [
    'Brno', 'Bohunice', 'Bosonohy', 'Bystrc', 'Černá Pole', 'Černovice', 'Chrlice', 'Dolní Heršpice',
    'Horní Heršpice', 'Husovice', 'Ivanovice', 'Jehnice', 'Jundrov', 'Kníničky', 'Kohoutovice',
    'Královo Pole', 'Lesná', 'Líšeň', 'Maloměřice', 'Medlánky', 'Mokrá Hora', 'Nový Lískovec', 'Obřany',
    'Ořešín', 'Pisárky', 'Ponava', 'Přízřenice', 'Řečkovice', 'Sadová', 'Slatina', 'Soběšice',
    'Starý Lískovec', 'Staré Brno', 'Štýřice', 'Trnitá', 'Tuřany', 'Útěchov', 'Veveří', 'Vinohrady',
    'Zábrdovice', 'Žabovřesky', 'Žebětín', 'Židenice', 'Juliánov', 'Kamechy', 'Brno-střed', 'Brno-sever',
    'Brno-jih', 'Brno-město',
  ],
  3705: [
    'Malenovice', 'Louky', 'Prštné', 'Jaroslavice', 'Kudlov', 'Příluky', 'Mladcová', 'Štípa', 'Klečůvka',
    'Lužkovice', 'Velíková', 'Salaš', 'Jižní Svahy', 'Podvesná',
  ],
  3808: ['Předmostí', 'Lověšice', 'Žeravice', 'Henčlov', 'Dluhonice', 'Vinary', 'Lýsky', 'Čekyně', 'Penčice', 'Újezdec'],
  3703: ['Brno-venkov'],
  3709: ['Krasice', 'Čechovice', 'Domamyslice', 'Žešov', 'Vrahovice', 'Čechůvky'],
  3809: ['Temenice', 'Horní Temenice', 'Dolní Temenice'],
};

// Stejně jako ve Workeru (worker/odhad.ts): malá písmena, bez diakritiky,
// jen písmena a číslice oddělené jednou mezerou.
function klic(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const obceZdroj = JSON.parse(readFileSync(new URL('./data/obce-wikidata.json', import.meta.url), 'utf8'));
const idPodleJmena = Object.fromEntries(Object.entries(OKRESY).map(([id, name]) => [name, Number(id)]));

const map = {};
const ambiguous = new Set();
const add = (name, district) => {
  const k = klic(name);
  if (!k) return;
  if (map[k] !== undefined && map[k] !== district) ambiguous.add(k);
  else map[k] = district;
};

for (const [okres, obce] of Object.entries(obceZdroj)) {
  const id = idPodleJmena[okres];
  if (!id) throw new Error(`Neznámý okres ve zdroji: ${okres}`);
  obce.forEach((o) => add(o, id));
}
// Části měst mají přednost před stejně pojmenovanou obcí jinde (Nové Sady, Topolany, Komárov…),
// protože v textu „Olomouc, Nové Sady“ je stejně rozhodne název města, který se najde taky.
for (const [id, casti] of Object.entries(CASTI)) {
  for (const c of casti) {
    const k = klic(c);
    ambiguous.delete(k);
    map[k] = Number(id);
  }
}

// Stejný název ve dvou okresech nejde rozhodnout. Takové obce vynecháme, odhad se pak neukáže,
// pokud člověk nenapíše i město nebo okres.
for (const k of ambiguous) delete map[k];

const okresy = Object.fromEntries(Object.entries(OKRESY).map(([id, n]) => [id, n.replace(/^okres /, '')]));
const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(
  new URL('../src/data/obce-okresy.json', import.meta.url),
  JSON.stringify({ okresy, obce: sorted }) + '\n',
);
console.error(
  `Zapsáno ${Object.keys(sorted).length} názvů, vynecháno ${ambiguous.size} nejednoznačných: ${[...ambiguous].join(', ')}`,
);
