import Anthropic from '@anthropic-ai/sdk';

const apiKey = process.env.ANTHROPIC_API_KEY ?? '';

export const isClaudeConfigured = Boolean(apiKey);

let client: Anthropic | null = null;

export function getClaudeClient(): Anthropic {
  if (!client) {
    if (!apiKey) {
      throw new Error(
        'ANTHROPIC_API_KEY is not set. Add it to .env.local to enable live AI responses.'
      );
    }
    client = new Anthropic({ apiKey });
  }
  return client;
}

// Default model for production interview + analysis work.
// Opus 4.7 is used for the highest-quality interview generation, pattern
// analysis, and executive-summary writing. Haiku 4.5 handles fast internal
// passes (state extraction during a live conversation) where latency matters
// more than nuance.
export const CLAUDE_MODEL = 'claude-opus-4-7';
export const CLAUDE_MODEL_FAST = 'claude-haiku-4-5-20251001';

export interface ClaudeCompletionOptions {
  system: string | Array<{ type: 'text'; text: string; cache_control?: { type: 'ephemeral' } }>;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  max_tokens?: number;
  temperature?: number;
  model?: string;
}

/**
 * Run a non-streaming Claude completion.
 * System prompts can opt into prompt caching by passing structured array form
 * with cache_control: { type: 'ephemeral' } on stable segments.
 */
export async function claudeComplete(opts: ClaudeCompletionOptions): Promise<string> {
  const claude = getClaudeClient();
  const response = await claude.messages.create({
    model: opts.model ?? CLAUDE_MODEL,
    max_tokens: opts.max_tokens ?? 1024,
    temperature: opts.temperature ?? 0.7,
    system: opts.system as never,
    messages: opts.messages,
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  return textBlock && textBlock.type === 'text' ? textBlock.text : '';
}

/**
 * Stream a Claude completion. Returns an async iterable of text deltas.
 */
export async function* claudeStream(
  opts: ClaudeCompletionOptions
): AsyncGenerator<string, void, unknown> {
  const claude = getClaudeClient();
  const stream = claude.messages.stream({
    model: opts.model ?? CLAUDE_MODEL,
    max_tokens: opts.max_tokens ?? 1024,
    temperature: opts.temperature ?? 0.7,
    system: opts.system as never,
    messages: opts.messages,
  });

  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      yield event.delta.text;
    }
  }
}

/**
 * Run a Claude completion expected to return strict JSON.
 * Strips markdown code fences if present and returns parsed JSON.
 */
export async function claudeJSON<T>(opts: ClaudeCompletionOptions): Promise<T> {
  const raw = await claudeComplete({
    ...opts,
    temperature: opts.temperature ?? 0.3,
  });

  // Strip code fences if model wrapped output
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    // Try to extract first JSON object from text
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]) as T;
    }
    throw new Error(
      `Failed to parse Claude response as JSON: ${(err as Error).message}\n\nResponse: ${raw.slice(0, 500)}`
    );
  }
}
