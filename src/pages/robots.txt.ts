// robots.txt. Na testovací adrese zakazuje vše, na ostré doméně pouští vyhledávače
// a výslovně i roboty AI (aby Ivetu našly ChatGPT, Claude, Perplexity, Gemini a další).
import type { APIRoute } from 'astro';
import { indexable } from '../lib/site';

const aiBots = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
  'SeznamBot',
  'CCBot',
  'meta-externalagent',
  'MistralAI-User',
  'DuckAssistBot',
];

export const GET: APIRoute = ({ site }) => {
  const lines = indexable
    ? [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /dekujeme',
        '',
        ...aiBots.flatMap((bot) => [`User-agent: ${bot}`, 'Allow: /', 'Disallow: /api/', '']),
        `Sitemap: ${new URL('/sitemap.xml', site)}`,
      ]
    : ['# Testovací adresa: web se zatím nemá nikde objevit.', 'User-agent: *', 'Disallow: /'];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
