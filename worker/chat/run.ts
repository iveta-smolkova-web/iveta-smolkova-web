// Jedna odpověď asistentky. Pošle rozhovor do Claude API, vyřídí volání nástrojů a vrátí text,
// případné karty nabídek a pokyn zobrazit kontaktní formulář.
import type Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './prompt';
import { TOOLS, contactForm, searchOffers, type ContactForm, type OfferCard } from './tools';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  /** U odpovědi asistentky: co se pod ní návštěvníkovi zobrazilo. */
  shown?: { form?: boolean; cards?: number[] };
}

// Rozhovor chodí z prohlížeče jen jako text, volání nástrojů v něm nejsou. Aby asistentka věděla,
// co už návštěvník pod jejími odpověďmi viděl, připíše se to k odpovědi jako poznámka.
function withNote(turn: ChatTurn): string {
  if (turn.role !== 'assistant' || !turn.shown) return turn.text;
  const notes: string[] = [];
  if (turn.shown.cards?.length) notes.push(`zobrazily se karty nabídek s id ${turn.shown.cards.join(', ')}`);
  if (turn.shown.form) notes.push('zobrazil se kontaktní formulář, zatím neodeslaný');
  return notes.length ? `${turn.text}\n\n[Poznámka systému, návštěvník ji nevidí: pod touto odpovědí ${notes.join(' a ')}.]` : turn.text;
}

export interface ChatAnswer {
  reply: string;
  cards: OfferCard[];
  form: ContactForm | null;
}

export const DEFAULT_MODEL = 'claude-opus-5-5';
const MAX_STEPS = 4;
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

// Když model žádost odmítne, umí ji API u těchto modelů samo předat záložnímu.
const supportsFallback = (model: string) => /^claude-(opus-5|sonnet-5-5|fable-5)/.test(model);

export async function runChat(client: Anthropic, model: string, turns: ChatTurn[]): Promise<ChatAnswer> {
  const messages: Anthropic.Beta.BetaMessageParam[] = turns.map((turn) => ({ role: turn.role, content: withNote(turn) }));
  let cards: OfferCard[] = [];
  let form: ContactForm | null = null;

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await client.beta.messages.create({
      model,
      max_tokens: 4000,
      // Krátké odpovědi v chatu nepotřebují dlouhé přemýšlení.
      output_config: { effort: 'low' },
      cache_control: { type: 'ephemeral' },
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
      ...(supportsFallback(model) ? { betas: [FALLBACK_BETA], fallbacks: 'default' as const } : {}),
    });

    if (response.stop_reason === 'refusal') {
      return { reply: 'S tímhle vám bohužel neporadím. Můžu pomoct s prodejem, koupí nebo pronájmem nemovitosti.', cards: [], form: null };
    }

    const reply = response.content
      .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
      .trim();

    const calls = response.content.filter((block): block is Anthropic.Beta.BetaToolUseBlock => block.type === 'tool_use');
    if (response.stop_reason !== 'tool_use' || calls.length === 0) {
      if (!reply) throw new Error(`Prázdná odpověď modelu (${response.stop_reason})`);
      return { reply, cards, form };
    }

    messages.push({ role: 'assistant', content: response.content });
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = calls.map((call) => {
      const input = (call.input ?? {}) as Record<string, unknown>;
      if (call.name === 'vyhledej_nabidku') {
        const found = searchOffers(input);
        cards = found.cards;
        return { type: 'tool_result', tool_use_id: call.id, content: found.result };
      }
      if (call.name === 'nabidni_kontakt') {
        form = contactForm(input);
        return { type: 'tool_result', tool_use_id: call.id, content: 'Formulář se zobrazí pod tvou odpovědí.' };
      }
      return { type: 'tool_result', tool_use_id: call.id, content: 'Neznámý nástroj.', is_error: true };
    });
    messages.push({ role: 'user', content: results });
  }

  throw new Error('Asistentka nedokončila odpověď v povoleném počtu kroků.');
}
