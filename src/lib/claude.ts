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

// Models that have deprecated the `temperature` request parameter. Sending
// `temperature` to one of these returns HTTP 400 from Anthropic, so we strip
// it before dispatch. Haiku 4.5 and Sonnet 4.6 still accept it.
const NO_TEMPERATURE_MODELS = new Set<string>(['claude-opus-4-7']);

function modelSupportsTemperature(model: string): boolean {
  return !NO_TEMPERATURE_MODELS.has(model);
}

export interface ClaudeCompletionOptions {
  system: string | Array<{ type: 'text'; text: string; cache_control?: { type: 'ephemeral' } }>;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  max_tokens?: number;
  temperature?: number;
  model?: string;
}

/**
 * Build the shared payload sent to messages.create / messages.stream. Only
 * includes `temperature` when the target model still accepts it.
 */
function buildRequestParams(
  opts: ClaudeCompletionOptions,
  defaultTemperature: number
): {
  model: string;
  max_tokens: number;
  system: never;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  temperature?: number;
} {
  const model = opts.model ?? CLAUDE_MODEL;
  const params = {
    model,
    max_tokens: opts.max_tokens ?? 1024,
    system: opts.system as never,
    messages: opts.messages,
  } as ReturnType<typeof buildRequestParams>;
  if (modelSupportsTemperature(model)) {
    params.temperature = opts.temperature ?? defaultTemperature;
  }
  return params;
}

/**
 * Run a non-streaming Claude completion.
 * System prompts can opt into prompt caching by passing structured array form
 * with cache_control: { type: 'ephemeral' } on stable segments.
 */
export async function claudeComplete(opts: ClaudeCompletionOptions): Promise<string> {
  const claude = getClaudeClient();
  const response = await claude.messages.create(buildRequestParams(opts, 0.7));

  const textBlock = response.content.find((b) => b.type === 'text');
  return textBlock && textBlock.type === 'text' ? textBlock.text : '';
}

/**
 * Stream a Claude completion. Returns an async iterable of text deltas.
 *
 * Throws if the upstream stream completes without yielding ANY text delta.
 * That case happened in production: a long, expensive request returned a
 * 200 with zero text-block deltas (the SDK signalled message_start /
 * message_stop with empty content), and our caller silently substituted a
 * canned fallback because the iterator looked successful. Treating zero-
 * delta completion as failure forces the writer's catch block to run, which
 * triggers our non-streaming retry / fallback path.
 */
export async function* claudeStream(
  opts: ClaudeCompletionOptions
): AsyncGenerator<string, void, unknown> {
  const claude = getClaudeClient();
  const stream = claude.messages.stream(buildRequestParams(opts, 0.7));

  let deltas = 0;
  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      deltas++;
      yield event.delta.text;
    }
  }
  if (deltas === 0) {
    throw new Error(
      'claudeStream completed without yielding any text deltas (model returned empty content)'
    );
  }
}

/**
 * Run a Claude completion expected to return strict JSON.
 * Strips markdown code fences if present and returns parsed JSON.
 *
 * Tolerant of two real-world Claude foibles:
 *   1. Trailing commas before `]` / `}` (model occasionally emits them).
 *   2. Truncation when a generation hits max_tokens mid-structure — we close
 *      any unbalanced strings/arrays/objects with a best-effort repair so
 *      callers get a usable partial response instead of an exception that
 *      forces them onto a coarser fallback path.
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

  // 1. Direct parse (happy path)
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    /* fall through */
  }

  // 2. Strip trailing commas: ",]" -> "]", ",}" -> "}"
  const noTrailingCommas = cleaned.replace(/,(\s*[\]}])/g, '$1');
  try {
    return JSON.parse(noTrailingCommas) as T;
  } catch {
    /* fall through */
  }

  // 3. Pull out the longest leading JSON object substring (drops any text
  //    after the JSON, e.g. an explanation tail Claude sometimes appends).
  const match = noTrailingCommas.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      /* fall through */
    }
  }

  // 4. Best-effort repair for truncated output: close any unterminated
  //    string, drop a partial trailing token, then balance brackets.
  const repaired = repairTruncatedJson(noTrailingCommas);
  try {
    return JSON.parse(repaired) as T;
  } catch (err) {
    throw new Error(
      `Failed to parse Claude response as JSON: ${(err as Error).message}\n\nResponse: ${raw.slice(0, 500)}`
    );
  }
}

/**
 * Best-effort repair of a JSON-shaped string that was cut off mid-stream.
 * Closes any open string, removes a partial trailing token, then balances
 * unclosed `{`/`[` with the matching closers. The output is not guaranteed
 * to parse; the caller should still wrap in try/catch.
 */
function repairTruncatedJson(input: string): string {
  let s = input;
  let inString = false;
  let escape = false;
  let openBraces = 0;
  let openBrackets = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (c === '\\' && inString) {
      escape = true;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (c === '{') openBraces++;
    else if (c === '}') openBraces--;
    else if (c === '[') openBrackets++;
    else if (c === ']') openBrackets--;
  }
  // Close an unterminated string
  if (inString) s += '"';
  // Drop a partial trailing token (orphan key, dangling comma, lone colon)
  s = s.replace(/[,:]\s*[^",[\]{}\s][^",[\]{}]*$/, '');
  s = s.replace(/[,:]\s*$/, '');
  // Balance brackets — close arrays first, then objects (innermost out)
  while (openBrackets-- > 0) s += ']';
  while (openBraces-- > 0) s += '}';
  return s;
}
