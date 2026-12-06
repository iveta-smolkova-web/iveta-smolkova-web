import { handleChat } from './api/chat';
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
  /** Odesílání e-mailů (send_email ve wrangler.jsonc). Bez vazby se upozornění neposílá. */
  NOTIFY?: SendEmail;
  /** Secrets: kam a odkud jde upozornění na nový lead. Viz worker/notify.ts. */
  NOTIFY_TO?: string;
  NOTIFY_FROM?: string;
  /** Secret: klíč ke Claude API pro asistentku. Bez něj se asistentka na webu neukáže. */
  ANTHROPIC_API_KEY?: string;
  /** Model asistentky (vars ve wrangler.jsonc). */
  CHAT_MODEL?: string;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/lead') return handleLead(request, env, ctx);
    if (pathname === '/api/chat') return handleChat(request, env);

    if (pathname.startsWith('/api/')) {
      return Response.json({ error: 'not_found' }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
