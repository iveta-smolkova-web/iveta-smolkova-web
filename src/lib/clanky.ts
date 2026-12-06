// Články převzaté z původního webu (WordPress). Metadata jsou v src/data/clanky.json,
// texty jako vyčištěné HTML v src/data/clanky/<slug>.html. Adresy /blog/<slug> zůstaly stejné jako na starém webu.
import meta from '../data/clanky.json';

const bodies = import.meta.glob<string>('../data/clanky/*.html', { query: '?raw', import: 'default', eager: true });

export interface Article {
  slug: string;
  title: string;
  date: string;
  modified: string;
  topic: string;
  description: string;
  minutes: number;
  html: string;
}

export const articles: Article[] = meta
  .map((m) => ({ ...m, html: bodies[`../data/clanky/${m.slug}.html`] ?? '' }))
  .sort((a, b) => b.date.localeCompare(a.date));

export function formatDate(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
}
