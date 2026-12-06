// GET  /api/chat  řekne, jestli je asistentka zapnutá (je nastavený klíč ke Claude API).
// POST /api/chat  přijme rozhovor a vrátí další odpověď asistentky.
// Rozhovory se nikam neukládají. Do D1 jde jen počítadlo zpráv, které hlídá denní strop.
// Kontakt se přes chat nesbírá, asistentka jen nechá zobrazit formulář, který jde na /api/lead.

import Anthropic from '@anthropic-ai/sdk';
import type { Env } from '../index';
import { DEFAULT_MODEL, runChat, type ChatTurn } from '../chat/run';

const MAX_TURNS = 30;
const MAX_CHARS = 1000;
// Denní stropy. Jeden návštěvník a celý web dohromady.
const LIMIT_VISITOR = 40;
const LIMIT_ALL = 600;

const CONTACT_HINT = 'Zkuste to prosím za chvíli, nebo Ivetě napište či zavolejte přímo.';

function parseTurns(data: unknown): ChatTurn[] | null {
  const raw = (data as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_TURNS) return null;
  const turns: ChatTurn[] = [];
  for (const item of raw) {
    const role = (item as ChatTurn)?.role;
    const text = (item as ChatTurn)?.text;
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') return null;
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > (role === 'user' ? MAX_CHARS : 6000)) return null;
    const shown = (item as ChatTurn).shown;
    const cards = Array.isArray(shown?.cards) ? shown.cards.filter((id) => Number.isInteger(id)).slice(0, 5) : [];
    turns.push(
      role === 'assistant' && (shown?.form === true || cards.length)
        ? { role, text: trimmed, shown: { form: shown?.form === true, cards } }
        : { role, text: trimmed },
    );
  }
  if (turns[0].role !== 'user' || turns[turns.length - 1].role !== 'user') return null;
  return turns;
}

async function visitorKey(request: Request, day: string): Promise<string> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}:${ip}`));
  return [...new Uint8Array(digest).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Započítá zprávu a vrátí, jestli se ještě vejde do denních stropů. */
async function countMessage(env: Env, request: Request): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const bump =
    'INSERT INTO chat_usage (day, key, count) VALUES (?, ?, 1) ON CONFLICT (day, key) DO UPDATE SET count = count + 1 RETURNING count';
  const [all, visitor] = await env.DB.batch<{ count: number }>([
    env.DB.prepare(bump).bind(day, 'all'),
    env.DB.prepare(bump).bind(day, await visitorKey(request, day)),
  ]);
  const total = all.results[0]?.count ?? 0;
  // S první zprávou dne uklidíme staré dny.
  if (total === 1) await env.DB.prepare('DELETE FROM chat_usage WHERE day < ?').bind(day).run();
  return total <= LIMIT_ALL && (visitor.results[0]?.count ?? 0) <= LIMIT_VISITOR;
}

export async function handleChat(request: Request, env: Env): Promise<Response> {
  const enabled = Boolean(env.ANTHROPIC_API_KEY);

  if (request.method === 'GET') {
    return Response.json({ enabled }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  }
  if (request.method !== 'POST') {
    return Response.json({ error: 'Metoda není povolena.' }, { status: 405, headers: { Allow: 'GET, POST' } });
  }
  if (!enabled) return Response.json({ error: `Asistentka teď není k dispozici. ${CONTACT_HINT}` }, { status: 503 });

  // Jen dotazy z našeho webu.
  const origin = request.headers.get('Origin');
  if (!origin || new URL(origin).host !== new URL(request.url).host) {
    return Response.json({ error: 'Nepovolený původ dotazu.' }, { status: 403 });
  }

  let turns: ChatTurn[] | null = null;
  try {
    turns = parseTurns(await request.json());
  } catch {
    turns = null;
  }
  if (!turns) {
    return Response.json(
      { error: 'Zprávu se nepodařilo přečíst. Je možné, že je rozhovor už příliš dlouhý. Zkuste prosím začít nový.' },
      { status: 400 },
    );
  }

  try {
    if (!(await countMessage(env, request))) {
      return Response.json(
        { error: 'Pro dnešek už asistentka vyčerpala svůj počet zpráv. Ivetě můžete napsat nebo zavolat přímo.' },
        { status: 429 },
      );
    }
  } catch (err) {
    // Bez počítadla neumíme hlídat útratu, raději neodpovídat.
    console.error('Počítadlo zpráv asistentky selhalo', err);
    return Response.json({ error: `Asistentka teď není k dispozici. ${CONTACT_HINT}` }, { status: 503 });
  }

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 40_000 });
  try {
    return Response.json(await runChat(client, env.CHAT_MODEL || DEFAULT_MODEL, turns));
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.error('Claude API hlásí překročený limit', err.message);
    } else if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      console.error('Claude API odmítlo klíč', err.message);
    } else if (err instanceof Anthropic.APIError) {
      console.error(`Chyba Claude API ${err.status}`, err.message);
    } else {
      console.error('Asistentka selhala', err);
    }
    // Mimo ostrou doménu vracíme i příčinu, ať jde chyba dohledat bez přístupu k logům.
    const host = new URL(request.url).hostname;
    const test = host !== 'ivetasmolkova.cz' && host !== 'www.ivetasmolkova.cz';
    const detail = test ? String(err instanceof Error ? err.message : err).slice(0, 600) : undefined;
    return Response.json({ error: `Omlouvám se, teď se mi nepodařilo odpovědět. ${CONTACT_HINT}`, detail }, { status: 502 });
  }
}
