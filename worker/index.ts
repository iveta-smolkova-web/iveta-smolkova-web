import { runAnalytics } from './analytics';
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
  /** Secret: JSON klíč servisního účtu Google pro noční stahování čísel (worker/analytics). */
  GOOGLE_SERVICE_ACCOUNT?: string;
  /** Číslo služby (property) v Google Analytics 4. Vars nebo secret. */
  GA4_PROPERTY_ID?: string;
  /** Web v Search Console, například sc-domain:ivetasmolkova.cz. Vars nebo secret. */
  GSC_SITE_URL?: string;
}

// Ostrá doména. Varianta s www se na ni přesměruje, ostatní adresy (testovací workers.dev, náhledy,
// localhost) dál fungují, ale nesmí do vyhledávačů, aby nevznikl duplicitní web.
const MAIN_HOST = 'ivetasmolkova.cz';

function testOnly(response: Response): Response {
  const res = new Response(response.body, response);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (url.hostname === `www.${MAIN_HOST}`) {
      url.hostname = MAIN_HOST;
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    if (pathname === '/api/lead') return handleLead(request, env, ctx);
    if (pathname === '/api/chat') return handleChat(request, env);

    if (pathname.startsWith('/api/')) {
      return Response.json({ error: 'not_found' }, { status: 404 });
    }

    if (url.hostname === MAIN_HOST) return env.ASSETS.fetch(request);

    if (pathname === '/robots.txt') {
      return testOnly(
        new Response('# Testovací adresa, web je na https://ivetasmolkova.cz\nUser-agent: *\nDisallow: /\n', {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }),
      );
    }
    return testOnly(await env.ASSETS.fetch(request));
  },

  // Cron: noční stažení čísel z Google Analytics a Search Console do metrics_daily.
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runAnalytics(env));
  },
} satisfies ExportedHandler<Env>;
