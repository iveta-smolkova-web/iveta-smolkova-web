import { handleLead } from './api/lead';

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  /** Databáze puls-crm. Když vazba chybí, lead zůstane jen v DB. */
  CRM?: D1Database;
  /** Secret: wrangler secret put TURNSTILE_SECRET */
  TURNSTILE_SECRET?: string;
  /** Jen pro lokální testy. V provozu nenastavovat. */
  TURNSTILE_VERIFY_URL?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/lead') return handleLead(request, env);

    if (pathname.startsWith('/api/')) {
      return Response.json({ error: 'not_found' }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
