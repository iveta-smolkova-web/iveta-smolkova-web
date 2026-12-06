// Mapa webu pro vyhledávače a roboty AI.
import type { APIRoute } from 'astro';
import { getPublicListings } from '../lib/db';
import { articles } from '../lib/clanky';

export const GET: APIRoute = ({ site }) => {
  const paths = ['/', '/odhad-ceny', '/prodej-nemovitosti', '/pronajem-nemovitosti', '/reference', '/o-mne', '/nabidka', '/prodano', '/caste-dotazy', '/blog', '/kontakt', '/zasady-ochrany-osobnich-udaju', '/cookies'];
  // Zkušební inzeráty do mapy nepatří.
  for (const l of getPublicListings()) if (!l.isTest) paths.push(`/nabidka/${l.slug}`);
  for (const a of articles) paths.push(`/blog/${a.slug}`);
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
