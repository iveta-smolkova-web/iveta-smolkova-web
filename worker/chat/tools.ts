// Nástroje asistentky. Nabídku zatím bere ze stejného souboru jako web (src/data/nabidka.json).
// Až bude import do D1 (krok 6), přepne se hledání na tabulku listings.
import type Anthropic from '@anthropic-ai/sdk';
import offerRows from '../../src/data/nabidka.json';

export interface OfferCard {
  id: number;
  title: string;
  price: string;
  place: string;
  url: string;
}

export interface ContactForm {
  reason: 'odhad' | 'prohlidka' | 'dotaz';
  summary: string;
  listingId: number | null;
}

interface OfferRow {
  id: number;
  slug: string;
  status: string;
  deal_type: string;
  property_type: string;
  layout: string | null;
  title: string;
  price: number | null;
  price_note: string | null;
  area_m2: number | null;
  land_m2: number | null;
  city: string | null;
  district: string | null;
}

const offers = (offerRows as OfferRow[]).filter((row) => row.status === 'active' || row.status === 'reserved');

export const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: 'vyhledej_nabidku',
    description:
      'Vyhledá v aktuální nabídce Ivety Smolkové. Použij, jakmile víš aspoň, jestli člověk hledá koupi nebo pronájem. Vrací nejvýš pět nabídek, které se návštěvníkovi zobrazí jako karty. Nabídka je malá, takže když nic nenajdeš, zkus hledat volněji (jen typ obchodu).',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        obchod: { type: 'string', enum: ['prodej', 'pronajem'], description: 'Koupě je prodej.' },
        druh: {
          type: ['string', 'null'],
          enum: ['byt', 'dum', 'pozemek', 'komercni', null],
          description: 'Druh nemovitosti, null když na něm nezáleží.',
        },
        misto: { type: ['string', 'null'], description: 'Obec nebo čtvrť, null když na ní nezáleží.' },
        cena_max: { type: ['integer', 'null'], description: 'Nejvyšší cena v Kč (u pronájmu za měsíc), null když není dána.' },
      },
      required: ['obchod', 'druh', 'misto', 'cena_max'],
      additionalProperties: false,
    },
  },
  {
    name: 'nabidni_kontakt',
    description:
      'Zobrazí návštěvníkovi pod odpovědí krátký kontaktní formulář, který odešle jeho kontakt Ivetě. Použij, když chce ocenění, prohlídku nebo aby se mu Iveta ozvala. Shrnutí uvidí Iveta, napiš do něj vše podstatné, co v rozhovoru zaznělo.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        duvod: { type: 'string', enum: ['odhad', 'prohlidka', 'dotaz'] },
        shrnuti: {
          type: 'string',
          description: 'Dvě až čtyři věty pro Ivetu. Co člověk chce, jaká nemovitost a kde, stav, kdy to řeší.',
        },
        nabidka_id: { type: ['integer', 'null'], description: 'Id nabídky z vyhledej_nabidku, když jde o konkrétní nabídku.' },
      },
      required: ['duvod', 'shrnuti', 'nabidka_id'],
      additionalProperties: false,
    },
  },
];

const plain = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const DRUHY: Record<string, string[]> = {
  byt: ['byt'],
  dum: ['dum', 'dům'],
  pozemek: ['pozemek'],
  komercni: ['komercni', 'komerční'],
};

function priceOf(row: OfferRow): string {
  if (row.price == null) return 'cena na dotaz';
  const amount = `${row.price.toLocaleString('cs-CZ').replace(/ /g, ' ')} Kč`;
  return row.deal_type === 'pronajem' ? `${amount} za měsíc` : amount;
}

function placeOf(row: OfferRow): string {
  return [row.city, row.district].filter(Boolean).join(', ');
}

export function searchOffers(input: Record<string, unknown>): { cards: OfferCard[]; result: string } {
  const deal = input.obchod === 'pronajem' ? 'pronajem' : 'prodej';
  const kind = typeof input.druh === 'string' ? (DRUHY[input.druh] ?? []) : [];
  const place = typeof input.misto === 'string' ? plain(input.misto).trim() : '';
  const max = typeof input.cena_max === 'number' && input.cena_max > 0 ? input.cena_max : null;

  const found = offers
    .filter((row) => row.deal_type === deal)
    .filter((row) => kind.length === 0 || kind.includes(row.property_type) || kind.some((k) => plain(row.title).includes(plain(k))))
    .filter((row) => !place || plain(`${row.city ?? ''} ${row.district ?? ''} ${row.title}`).includes(place))
    .filter((row) => max === null || row.price == null || row.price <= max)
    .slice(0, 5);

  const cards = found.map((row) => ({
    id: row.id,
    title: row.title,
    price: priceOf(row),
    place: placeOf(row),
    url: `/nabidka/${row.slug}`,
  }));

  if (found.length === 0) {
    const total = offers.filter((row) => row.deal_type === deal).length;
    return {
      cards,
      result: JSON.stringify({
        nalezeno: 0,
        poznamka: `Podmínkám nic neodpovídá. V nabídce je celkem ${total} nemovitostí na ${deal === 'pronajem' ? 'pronájem' : 'prodej'}.`,
      }),
    };
  }

  return {
    cards,
    result: JSON.stringify({
      nalezeno: found.length,
      nabidky: found.map((row) => ({
        id: row.id,
        nazev: row.title,
        cena: priceOf(row) + (row.price_note ? ` (${row.price_note})` : ''),
        misto: placeOf(row),
        dispozice: row.layout,
        plocha_m2: row.area_m2,
        pozemek_m2: row.land_m2,
        stav: row.status === 'reserved' ? 'rezervováno' : 'volné',
      })),
    }),
  };
}

export function contactForm(input: Record<string, unknown>): ContactForm {
  const reason = input.duvod === 'odhad' || input.duvod === 'prohlidka' ? input.duvod : 'dotaz';
  const id = typeof input.nabidka_id === 'number' && offers.some((row) => row.id === input.nabidka_id) ? input.nabidka_id : null;
  return {
    reason,
    summary: typeof input.shrnuti === 'string' ? input.shrnuti.slice(0, 1500) : '',
    listingId: id,
  };
}
