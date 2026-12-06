// Čtení inzerátů při sestavení stránek. Tvar odpovídá tabulkám listings a listing_photos v D1.
//
// Dočasně jsou zdrojem dva soubory (stejná data se do D1 nahrají přes `npm run seed:local` / `seed:remote`):
// - src/data/prodane-nemovitosti.json – skutečné prodané nemovitosti převzaté z původního webu,
// - src/data/nabidka.json – skutečná nabídka, ručně opsaná z uložených stránek reality-proradost.cz s fotkami z výpisu (600 × 450).
// Až poběží import (krok 6), bude se tady číst z D1 a tenhle soubor zůstane jediným místem,
// odkud stránky inzeráty berou.
import type { ImageMetadata } from 'astro';
import soldRows from '../data/prodane-nemovitosti.json';
import offerRows from '../data/nabidka.json';

export type ListingStatus = 'active' | 'reserved' | 'sold' | 'hidden';
export type DealType = 'prodej' | 'pronajem';
export type PropertyType = 'byt' | 'dum' | 'pozemek' | 'komercni';

export interface ListingPhoto {
  src: ImageMetadata;
  alt: string;
}

export interface Listing {
  id: number;
  source: string;
  slug: string;
  status: ListingStatus;
  deal_type: DealType;
  property_type: PropertyType;
  layout: string | null;
  title: string;
  description: string;
  price: number | null;
  price_note: string | null;
  area_m2: number | null;
  land_m2: number | null;
  city: string | null;
  district: string | null;
  energy_class: string | null;
  params: Record<string, string>;
  first_seen_at: string;
  sold_at: string | null;
  photos: ListingPhoto[];
  /** Zkušební inzerát, ne skutečná nabídka. */
  isTest: boolean;
}

const photoFiles = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/{prodano,nabidka}/*.jpg', {
  eager: true,
});

function photo(file: string): ImageMetadata {
  const found = photoFiles[`../assets/photos/${file}`];
  if (!found) throw new Error(`Chybí fotka inzerátu: ${file}`);
  return found.default;
}

interface Row {
  id: number;
  source: string;
  source_id: string;
  slug: string;
  status: string;
  deal_type: string;
  property_type: string;
  layout: string | null;
  title: string;
  description_source: string | null;
  description_own: string | null;
  price: number | null;
  price_note: string | null;
  area_m2: number | null;
  land_m2: number | null;
  city: string | null;
  district: string | null;
  energy_class: string | null;
  params: object;
  first_seen_at: string;
  sold_at: string | null;
  photos: { file: string; alt: string }[];
}

const rows: Row[] = [...soldRows, ...offerRows];

const all: Listing[] = rows.map((row) => ({
  id: row.id,
  source: row.source,
  slug: row.slug,
  status: row.status as ListingStatus,
  deal_type: row.deal_type as DealType,
  property_type: row.property_type as PropertyType,
  layout: row.layout,
  title: row.title,
  description: row.description_own ?? row.description_source ?? '',
  price: row.price,
  price_note: row.price_note,
  area_m2: row.area_m2,
  land_m2: row.land_m2,
  city: row.city,
  district: row.district,
  energy_class: row.energy_class,
  params: { ...row.params } as Record<string, string>,
  first_seen_at: row.first_seen_at,
  sold_at: row.sold_at,
  photos: row.photos.map((p) => ({ src: photo(p.file), alt: p.alt })),
  isTest: row.source === 'manual' && row.source_id.startsWith('test-'),
}));

const newestFirst = (a: Listing, b: Listing) => b.first_seen_at.localeCompare(a.first_seen_at);

/** Aktuální nabídka: volné a rezervované inzeráty, nejnovější první. */
export function getOfferListings(): Listing[] {
  return all.filter((l) => l.status === 'active' || l.status === 'reserved').sort(newestFirst);
}

/** Prodané a pronajaté. Kde je známé datum, jdou naposledy uzavřené první, jinak podle pořadí v datech. */
export function getSoldListings(): Listing[] {
  return all
    .filter((l) => l.status === 'sold')
    .sort((a, b) => (b.sold_at ?? '').localeCompare(a.sold_at ?? '') || a.id - b.id);
}

/** Inzeráty, které mají vlastní stránku (všechny kromě skrytých). */
export function getPublicListings(): Listing[] {
  return all.filter((l) => l.status !== 'hidden');
}

export const dealLabels: Record<DealType, string> = { prodej: 'Prodej', pronajem: 'Pronájem' };
export const propertyLabels: Record<PropertyType, string> = {
  byt: 'Byt',
  dum: 'Dům',
  pozemek: 'Pozemek',
  komercni: 'Komerční prostor',
};

const nbsp = ' ';
const number = new Intl.NumberFormat('cs-CZ');

export function formatPrice(listing: Pick<Listing, 'price' | 'deal_type'>): string {
  if (listing.price == null) return 'Cena na dotaz';
  const amount = `${number.format(listing.price)}${nbsp}Kč`;
  return listing.deal_type === 'pronajem' ? `${amount} / měsíc` : amount;
}

export function formatArea(value: number): string {
  return `${number.format(value)}${nbsp}m²`;
}

export function locationOf(listing: Pick<Listing, 'city' | 'district'>): string {
  return [listing.city, listing.district].filter(Boolean).join(' – ');
}

/** Stav uzavřeného obchodu podle typu: „Prodáno“ nebo „Pronajato“. */
export function closedLabel(listing: Pick<Listing, 'deal_type'>): string {
  return listing.deal_type === 'pronajem' ? 'Pronajato' : 'Prodáno';
}
