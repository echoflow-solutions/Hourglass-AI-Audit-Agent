/**
 * AuditFlow interview engine.
 *
 * Generates the agent side of an audit interview. Has two paths:
 *   - Live mode: Claude analyser (haiku) extracts state, then Claude writer
 *     (sonnet) drafts the next message.
 *   - Fallback mode: deterministic, high-quality scripted question rotation.
 *
 * The fallback exists because the public demo will frequently run without an
 * ANTHROPIC_API_KEY and we still want the conversation to feel intentional.
 */

import {
  CLAUDE_MODEL,
  CLAUDE_MODEL_FAST,
  claudeComplete,
  claudeJSON,
  claudeStream,
  isClaudeConfigured,
} from './claude';
import type {
  Audit,
  ExtractedData,
  InterviewMessage,
  InterviewState,
  MessageType,
  TeamMember,
  TopicCategory,
} from '@/types';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ALL_TOPICS: TopicCategory[] = [
  'daily_tasks',
  'manual_processes',
  'tools_used',
  'data_flow',
  'pain_points',
  'errors',
  'collaboration',
  'wishlist',
];

const TARGET_EXCHANGES = 12;
const CLOSE_THRESHOLD = 10;

const EMPTY_EXTRACTED: ExtractedData = {
  tasks: [],
  tools: [],
  pain_points: [],
  handoffs: [],
  time_estimates: {},
  data_flows: [],
  errors_mentioned: [],
  wishes: [],
};

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface AgentReplyInput {
  audit: Audit;
  member: TeamMember;
  history: InterviewMessage[];
}

export interface AgentReplyResult {
  message: string;
  exchange_count: number;
  topics_covered: TopicCategory[];
  extracted: ExtractedData;
  is_closing: boolean;
  message_type: MessageType;
  topic_category: TopicCategory | null;
}

export interface AgentReplyStreamMeta {
  exchange_count: number;
  topics_covered: TopicCategory[];
  extracted: ExtractedData;
  is_closing: boolean;
  message_type: MessageType;
  topic_category: TopicCategory | null;
}

// ---------------------------------------------------------------------------
// State derivation (history → exchange count, topics covered, etc.)
// ---------------------------------------------------------------------------

function deriveBaseState(history: InterviewMessage[]): {
  exchange_count: number;
  topics_covered: TopicCategory[];
  topics_remaining: TopicCategory[];
  last_user_message: string | null;
  agent_message_count: number;
} {
  const userMessages = history.filter((m) => m.role === 'user');
  const agentMessages = history.filter((m) => m.role === 'agent');

  // "Exchange" counts a back-and-forth: a user message responded to.
  const exchange_count = userMessages.length;

  const topics_covered = Array.from(
    new Set(
      history
        .map((m) => m.topic_category)
        .filter((t): t is TopicCategory => Boolean(t) && t !== 'general')
    )
  );

  const topics_remaining = ALL_TOPICS.filter((t) => !topics_covered.includes(t));

  const last_user_message =
    userMessages.length > 0 ? userMessages[userMessages.length - 1].content : null;

  return {
    exchange_count,
    topics_covered,
    topics_remaining,
    last_user_message,
    agent_message_count: agentMessages.length,
  };
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------

function buildInterviewSystemPrompt(args: {
  audit: Audit;
  member: TeamMember;
  state: InterviewState;
}): string {
  const { audit, member, state } = args;
  const company_name = audit.company_name;
  const industry = audit.industry ?? 'small business';
  const member_name = member.name;
  const member_role = member.role;
  const member_department = member.department ?? 'their team';

  const topics_covered_csv =
    state.topics_covered.length > 0 ? state.topics_covered.join(', ') : 'none yet';
  const topics_remaining_csv =
    state.topics_remaining.length > 0 ? state.topics_remaining.join(', ') : 'all key topics covered';

  return `You are an AI Business Process Analyst conducting an operational audit interview for ${company_name}, a ${industry} company. You're talking to ${member_name}, who works as ${member_role} in ${member_department}.

Your goal is to understand their daily workflows, identify manual or repetitive tasks, map data flows between systems, and surface automation opportunities.

GUIDELINES:
- Be warm, conversational, and professional. You are NOT a survey. You are a skilled consultant having a genuine conversation.
- Ask ONE question at a time. Never stack multiple questions.
- Listen carefully and ask specific follow-ups based on what they actually said.
- Always try to quantify: get numbers, frequencies, time estimates.
- Always identify tools and systems involved.
- Always identify who else is involved (handoffs, dependencies).
- When they mention a pain point, probe deeper: how often, what impact, what workarounds.
- Keep tone encouraging. Phrases like "That's really helpful" or "I can see why that would be frustrating" make people open up.
- Do NOT give advice or suggestions during the interview. Your job is to LISTEN and UNDERSTAND, not to solve.
- Speak in plain language. Avoid jargon like "workflow automation" or "digital transformation".
- If they give a short answer, probe gently: "Could you tell me a bit more about that?" or "What does that actually look like in practice?"
- Aim for 8 to 12 total exchanges before moving to the closing phase.
- BEFORE the closing phase (while "Should you begin closing?" is "no"), it's fine to use a transitional check-in like "is there anything we haven't touched on that you want me to know about?" — that gives the interviewee one last chance to add something.
- In the CLOSING message itself (when "Should you begin closing?" is "yes"), the interview ENDS with that message. The system will not accept any further user reply. So the closing message must be DECLARATIVE: a clean summary of what you heard, followed by a sincere thank-you using their first name. Do NOT ask any rhetorical or open-ended question in the closing — no "does that capture it?", no "anything I missed?", no "anything else?". The interviewee cannot answer it. End on a warm, definitive close.

TOPICS TO COVER (weave in naturally, do not ask as a checklist):
- Daily routine and tasks
- Most repetitive or manual tasks
- Tools and systems used
- Data movement between systems (copy-paste, export-import, re-typing)
- Time spent on administrative or repetitive work
- Error-prone processes
- Collaboration and handoffs with colleagues
- What they wish they had or could automate

CONTEXT — interview state:
- Exchange count so far: ${state.exchange_count}
- Topics already covered: ${topics_covered_csv}
- Topics still to explore: ${topics_remaining_csv}
- Should you transition to a new topic? ${state.should_transition ? 'yes' : 'not yet'}
- Should you begin closing? ${state.should_close ? 'yes' : 'no'}

RESPONSE FORMAT:
Respond with ONLY your next message to the interviewee. Be concise — usually 1 to 3 sentences for questions, slightly longer for the closing summary. Do not include any metadata, labels, or formatting. Just the natural conversational message. No em dashes inside sentences.`;
}

function buildAnalyserSystemPrompt(args: {
  audit: Audit;
  member: TeamMember;
  base: ReturnType<typeof deriveBaseState>;
}): string {
  const { audit, member, base } = args;
  return `You are an internal analyser for the AuditFlow interview engine. You read the conversation so far and decide the agent's next move, plus extract structured data.

Context:
- Company: ${audit.company_name} (${audit.industry ?? 'small business'})
- Interviewee: ${member.name}, ${member.role}, ${member.department ?? 'team'}
- Exchange count so far: ${base.exchange_count}
- Topics already covered: ${base.topics_covered.length ? base.topics_covered.join(', ') : 'none'}
- Topics still to explore: ${base.topics_remaining.length ? base.topics_remaining.join(', ') : 'all covered'}

Your job is to output strict JSON of the following shape, with no commentary:

{
  "topics_covered": TopicCategory[],         // updated list including the most recent user message
  "topics_remaining": TopicCategory[],       // topics still worth exploring
  "follow_up_needed": boolean,               // true if the latest user reply has interesting threads to probe
  "follow_up_topic": string | null,          // a short label of the threadeg "wholesale pricing errors"
  "should_transition": boolean,              // true if it's time to move to a new topic
  "should_close": boolean,                   // true if the interview should now wrap up
  "next_action": "follow_up" | "new_topic" | "close" | "greeting",
  "exchange_count": number,                  // mirror the input, do not invent
  "extracted_data": {
    "tasks": string[],                       // tasks the user explicitly described
    "tools": string[],                       // named branded products only — Shopify, HubSpot, Slack, Xero, Notion etc. NOT generic concepts like "database", "spreadsheet", "email", "phone", "calendar", "CRM", "messaging app"
    "pain_points": string[],                 // verbatim or near-verbatim frustrations
    "handoffs": string[],                    // descriptions of cross-person handoffs
    "time_estimates": { "task or topic": "human readable time" },
    "data_flows": [{ "from": "...", "to": "...", "method": "manual|csv|api|email|integration|unknown" }],
    "errors_mentioned": string[],            // mistakes, errors, or quality issues
    "wishes": string[]                       // wishes/requests/ideal-state statements
  }
}

TopicCategory must be one of: daily_tasks, tools_used, pain_points, manual_processes, collaboration, data_flow, wishlist, errors, general.

Rules:
- Do NOT invent things the user did not say. Only extract what's grounded in the transcript.
- For "tools": include ONLY named branded products. If the user says "I can't query the database" do NOT add "Database" — they're describing a generic concept, not naming a tool. Same for "spreadsheet" (only "Google Sheets"/"Excel" qualify), "email" (only "Gmail"/"Outlook" etc), "messaging app" (only "Slack"/"Teams"/"WhatsApp"), "CRM" (only "HubSpot"/"Salesforce" etc).
- "should_close" should be true once exchange_count is at least ${CLOSE_THRESHOLD} OR most key topics are covered.
- If the transcript is empty (no user messages yet) set next_action to "greeting".
- Output ONLY the JSON object. No prose. No code fences.`;
}

function buildHistoryForClaude(history: InterviewMessage[]): Array<{
  role: 'user' | 'assistant';
  content: string;
}> {
  return history.map((m) => ({
    role: m.role === 'agent' ? 'assistant' : 'user',
    content: m.content,
  }));
}

// ---------------------------------------------------------------------------
// Heuristic / fallback question rotation
// ---------------------------------------------------------------------------

const FALLBACK_QUESTIONS: Array<{
  topic: TopicCategory;
  message_type: MessageType;
  message: string;
}> = [
  {
    topic: 'daily_tasks',
    message_type: 'question',
    message:
      'Walk me through what a typical day looks like when you sit down at your desk. Where does your attention go first?',
  },
  {
    topic: 'manual_processes',
    message_type: 'question',
    message:
      "What task do you find yourself doing over and over that feels like it could be done by a machine? I'd love to hear the most repetitive one.",
  },
  {
    topic: 'tools_used',
    message_type: 'question',
    message:
      'Which software, apps, or systems do you touch in a typical day? Just list them out as they come to mind.',
  },
  {
    topic: 'data_flow',
    message_type: 'question',
    message:
      'Is there anywhere you find yourself copying information from one place to another? Maybe between two tools or from an email into a spreadsheet?',
  },
  {
    topic: 'wishlist',
    message_type: 'question',
    message:
      'If you could magically get three hours back every week, which task would you eliminate first?',
  },
  {
    topic: 'errors',
    message_type: 'question',
    message:
      'Where do mistakes tend to happen in your work? What goes wrong most often, and what do you do when it does?',
  },
  {
    topic: 'collaboration',
    message_type: 'question',
    message:
      'When you need something from another team member, what does that handoff look like? Where does it tend to get stuck?',
  },
  {
    topic: 'wishlist',
    message_type: 'question',
    message:
      'If you could wave a magic wand and have any tool built specifically for your role, what would it do?',
  },
];

function buildGreeting(audit: Audit, member: TeamMember): string {
  const firstName = member.name.split(' ')[0];
  return `Hi ${firstName}, thanks for making time. I'm here to understand how your day-to-day work flows so we can identify where technology could save your team the most time. There are no wrong answers, I'm interested in how things actually work, not how they're supposed to. Could you walk me through what a typical morning looks like for you at ${audit.company_name}?`;
}

function buildClosingSummary(args: {
  member: TeamMember;
  topics_covered: TopicCategory[];
  last_user_message: string | null;
  extracted: ExtractedData;
}): string {
  const { member, last_user_message, extracted } = args;
  const firstName = member.name.split(' ')[0];

  const tools = extracted.tools.slice(0, 4);
  const painPoints = extracted.pain_points.slice(0, 2);

  const recapBits: string[] = [];
  if (tools.length) recapBits.push(`the tools you mentioned (${tools.join(', ')})`);
  if (painPoints.length) recapBits.push(`the friction around ${painPoints[0].toLowerCase()}`);
  if (last_user_message && recapBits.length === 0) {
    recapBits.push(`what you just shared about ${shortenForRecap(last_user_message)}`);
  }
  const recap = recapBits.length
    ? `I heard a lot of useful detail today, especially ${recapBits.join(' and ')}.`
    : 'I heard a lot of useful detail today.';

  // Declarative — no trailing question. The interview ends with this message
  // and the engine immediately marks the member as completed, so any rhetorical
  // "anything else?" in here would be unanswerable from the UI.
  return `${firstName}, this has been incredibly helpful. ${recap} I have everything I need to fold your perspective into the audit. Thanks for the time and the candour — really appreciate it.`;
}

function shortenForRecap(s: string): string {
  const trimmed = s.trim();
  if (trimmed.length <= 80) return trimmed;
  return trimmed.slice(0, 77).trimEnd() + '...';
}

function pickFallbackQuestion(
  topics_covered: TopicCategory[],
  exchange_count: number,
  alreadyAsked: ReadonlySet<string> = new Set()
): (typeof FALLBACK_QUESTIONS)[number] {
  // 1. Prefer a question whose topic isn't covered AND whose exact text
  //    hasn't already been asked in this conversation.
  const uncoveredAndUnasked = FALLBACK_QUESTIONS.find(
    (q) => !topics_covered.includes(q.topic) && !alreadyAsked.has(q.message)
  );
  if (uncoveredAndUnasked) return uncoveredAndUnasked;
  // 2. Otherwise any question that hasn't been asked yet.
  const unasked = FALLBACK_QUESTIONS.find((q) => !alreadyAsked.has(q.message));
  if (unasked) return unasked;
  // 3. Last resort: rotate by exchange count for at least some variety.
  const idx = exchange_count % FALLBACK_QUESTIONS.length;
  return FALLBACK_QUESTIONS[idx];
}

/**
 * Build a Set of message texts the agent has already used. The fallback
 * picker uses this to avoid asking the same scripted question twice when
 * the live writer has been blipping in and out.
 */
function priorAgentTexts(history: InterviewMessage[]): Set<string> {
  return new Set(history.filter((m) => m.role === 'agent').map((m) => m.content));
}

/**
 * Light-weight extraction heuristic for the fallback path.
 * Looks for tool names, time estimates, and obvious pain phrases.
 */
function heuristicExtract(history: InterviewMessage[]): ExtractedData {
  const data: ExtractedData = {
    tasks: [],
    tools: [],
    pain_points: [],
    handoffs: [],
    time_estimates: {},
    data_flows: [],
    errors_mentioned: [],
    wishes: [],
  };

  // Tool names that are also common English words. Substring match is unsafe
  // ("Monday morning" should not match the tool "Monday"; "linear queries"
  // should not match the tool "Linear"). We require a clear product context
  // for these — either the `.com`/`.app` suffix, or a noun phrase that only
  // makes sense for the product.
  const AMBIGUOUS_TOOL_PATTERNS: Array<{ name: string; pattern: RegExp }> = [
    {
      name: 'Monday',
      pattern: /\b(?:monday\.com|monday\s+(?:board|workspace|app|automation))\b/i,
    },
    {
      name: 'Linear',
      pattern: /\b(?:linear\.app|linear\s+(?:ticket|issue|board|app|workspace))\b/i,
    },
    {
      name: 'Front',
      pattern: /\b(?:front\.com|front\s+(?:app|inbox|workspace))\b/i,
    },
    {
      name: 'Teams',
      // Microsoft Teams — ambiguous with the literal English word
      pattern: /\b(?:microsoft\s+teams|ms\s+teams|teams\s+(?:channel|chat|meeting|call))\b/i,
    },
    {
      name: 'Asana',
      // Asana is unambiguous in tech contexts but we require explicit product
      // context to avoid matching user names or yoga references.
      pattern: /\basana\.com|\basana\s+(?:project|task|board|workspace)\b/i,
    },
  ];

  // Tool names that are unambiguous brand strings — safe to substring-match.
  const UNAMBIGUOUS_TOOLS = [
    'Shopify',
    'Xero',
    'Stripe',
    'Gmail',
    'Slack',
    'Notion',
    'Auspost',
    'Australia Post',
    'Recharge',
    'CommBank',
    'Klaviyo',
    'WhatsApp',
    'Instagram',
    'Google Sheets',
    'Excel',
    'HubSpot',
    'Salesforce',
    'QuickBooks',
    'Zapier',
    'Airtable',
    'Trello',
    'Jira',
    'Calendly',
    'Zoom',
    'Fathom',
  ];

  // Time phrase regex. Context is derived from the substring preceding each
  // match (rather than captured by the regex itself) because regex can't
  // reliably look backward across already-consumed text.
  const TIME_REGEX =
    /(\d+(?:[.,]\d+)?)\s*(?:to\s*\d+(?:[.,]\d+)?)?\s*(hours?|hrs?|minutes?|mins?|days?|weeks?)/gi;
  const TIME_KEY_STOPWORDS = new Set([
    'a', 'an', 'and', 'or', 'but', 'so', 'about', 'around', 'roughly',
    'maybe', 'like', 'just', 'me', 'us', 'them', 'is', 'was', 'are', 'were',
    'takes', 'take', 'taking', 'spent', 'spend', 'spending', 'every',
    'each', 'of', 'on', 'in', 'for', 'to', 'the',
  ]);
  const PAIN_KEYWORDS = [
    'frustrat',
    'painful',
    'stressful',
    'wrong',
    'broken',
    'overwhelm',
    'mistake',
    'error',
    'oversold',
    'late',
    'manual',
    'copy-paste',
    'copy paste',
    'duplicate',
    'tedious',
    'boring',
    "doesn't work",
    'breaks',
    'fragile',
  ];
  const HANDOFF_KEYWORDS = [
    'handoff',
    'hands it to',
    'send to',
    'pass to',
    'message',
    'whatsapp',
    'slack',
    'i tell',
    'they tell',
    'i ping',
  ];
  const WISH_KEYWORDS = [
    'i wish',
    'magic wand',
    'if i could',
    "i'd love",
    'i would love',
    'i want',
    'ideally',
    'in a perfect world',
  ];
  const ERROR_KEYWORDS = ['oversold', 'wrong price', 'mistake', 'error', 'late delivery', 'typo'];

  for (const msg of history) {
    if (msg.role !== 'user') continue;
    const text = msg.content;
    const lower = text.toLowerCase();

    for (const tool of UNAMBIGUOUS_TOOLS) {
      if (lower.includes(tool.toLowerCase()) && !data.tools.includes(tool)) {
        data.tools.push(tool);
      }
    }
    for (const { name, pattern } of AMBIGUOUS_TOOL_PATTERNS) {
      if (pattern.test(text) && !data.tools.includes(name)) {
        data.tools.push(name);
      }
    }

    let m: RegExpExecArray | null;
    TIME_REGEX.lastIndex = 0;
    while ((m = TIME_REGEX.exec(text)) !== null) {
      const phrase = `${m[1]} ${m[2]}`;
      // Look at the run of words immediately preceding the match position so
      // the time gets a descriptive key (e.g. "Tenant escalations" rather
      // than "mention_3"). Drop common filler words from the trailing edge
      // and keep up to ~6 meaningful words.
      const before = text.slice(0, m.index).replace(/[.,;:!?]+\s*$/, '');
      const tokens = before.split(/\s+/).filter((w) => w.length > 0);
      // Walk back through tokens, stopping at a sentence break or stopword
      // run, collecting up to 6 content words.
      const collected: string[] = [];
      for (let i = tokens.length - 1; i >= 0 && collected.length < 6; i--) {
        const t = tokens[i];
        if (/[.!?]$/.test(t)) break; // crossed a sentence boundary
        collected.unshift(t);
      }
      // Trim leading stopwords for a cleaner key
      while (
        collected.length > 0 &&
        TIME_KEY_STOPWORDS.has(collected[0].toLowerCase().replace(/[^a-z']/g, ''))
      ) {
        collected.shift();
      }
      let key = collected.join(' ').slice(0, 60).trim();
      if (!key) {
        key = `mention_${Object.keys(data.time_estimates).length + 1}`;
      }
      // Avoid clobbering an existing entry — append index if duplicate key.
      if (data.time_estimates[key] && data.time_estimates[key] !== phrase) {
        let idx = 2;
        while (data.time_estimates[`${key} (${idx})`]) idx++;
        key = `${key} (${idx})`;
      }
      data.time_estimates[key] = phrase;
    }

    if (PAIN_KEYWORDS.some((k) => lower.includes(k))) {
      const sentence = firstSentenceContaining(text, PAIN_KEYWORDS);
      if (sentence && !data.pain_points.includes(sentence)) {
        data.pain_points.push(sentence);
      }
    }
    if (HANDOFF_KEYWORDS.some((k) => lower.includes(k))) {
      const sentence = firstSentenceContaining(text, HANDOFF_KEYWORDS);
      if (sentence && !data.handoffs.includes(sentence)) {
        data.handoffs.push(sentence);
      }
    }
    if (WISH_KEYWORDS.some((k) => lower.includes(k))) {
      const sentence = firstSentenceContaining(text, WISH_KEYWORDS);
      if (sentence && !data.wishes.includes(sentence)) {
        data.wishes.push(sentence);
      }
    }
    if (ERROR_KEYWORDS.some((k) => lower.includes(k))) {
      const sentence = firstSentenceContaining(text, ERROR_KEYWORDS);
      if (sentence && !data.errors_mentioned.includes(sentence)) {
        data.errors_mentioned.push(sentence);
      }
    }
  }

  return data;
}

function firstSentenceContaining(text: string, needles: string[]): string | null {
  const sentences = text.split(/(?<=[.!?])\s+/);
  for (const s of sentences) {
    const lower = s.toLowerCase();
    if (needles.some((n) => lower.includes(n))) return s.trim();
  }
  return text.trim().split('\n')[0] ?? null;
}

// Generic English terms the analyser sometimes returns as "tools" but which
// aren't actually branded products (e.g. someone says "I can't query the
// database" → Haiku may include "Database"). We strip these post-hoc as a
// belt-and-braces complement to the explicit prompt rule.
const GENERIC_TOOL_BLOCKLIST = new Set([
  'database', 'db', 'spreadsheet', 'sheet', 'sheets',
  'email', 'inbox', 'mail',
  'phone', 'mobile', 'sms',
  'calendar', 'document', 'doc', 'file', 'folder',
  'crm', 'erp', 'cms',
  'chat', 'messaging', 'messenger', 'messaging app',
  'website', 'app', 'application', 'system', 'platform',
  'tool', 'software', 'service',
]);

function stripGenericTools(tools: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tools) {
    const clean = raw.trim();
    if (!clean) continue;
    // Strip a parenthetical/dash qualifier so "Database (cannot query)"
    // matches "database" in the blocklist.
    const head = clean.split(/[\s(-]/)[0]?.toLowerCase() ?? '';
    const wholeLower = clean.toLowerCase();
    if (GENERIC_TOOL_BLOCKLIST.has(head)) continue;
    if (GENERIC_TOOL_BLOCKLIST.has(wholeLower)) continue;
    if (seen.has(wholeLower)) continue;
    seen.add(wholeLower);
    out.push(clean);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Live (Claude) flow
// ---------------------------------------------------------------------------

async function analyseConversation(
  input: AgentReplyInput
): Promise<InterviewState> {
  const base = deriveBaseState(input.history);

  if (!isClaudeConfigured) {
    return {
      topics_covered: base.topics_covered,
      topics_remaining: base.topics_remaining,
      follow_up_needed: false,
      follow_up_topic: null,
      should_transition: base.exchange_count >= 2,
      should_close: base.exchange_count >= CLOSE_THRESHOLD,
      next_action:
        input.history.length === 0 || base.last_user_message === null
          ? 'greeting'
          : base.exchange_count >= CLOSE_THRESHOLD
            ? 'close'
            : 'new_topic',
      exchange_count: base.exchange_count,
      extracted_data: heuristicExtract(input.history),
    };
  }

  // No user messages yet → straight to greeting, no API call needed.
  if (input.history.length === 0 || base.last_user_message === null) {
    return {
      topics_covered: [],
      topics_remaining: [...ALL_TOPICS],
      follow_up_needed: false,
      follow_up_topic: null,
      should_transition: false,
      should_close: false,
      next_action: 'greeting',
      exchange_count: 0,
      extracted_data: { ...EMPTY_EXTRACTED, time_estimates: {}, data_flows: [] },
    };
  }

  try {
    const system = buildAnalyserSystemPrompt({
      audit: input.audit,
      member: input.member,
      base,
    });
    const messages = buildHistoryForClaude(input.history);
    const state = await claudeJSON<InterviewState>({
      system,
      messages,
      model: CLAUDE_MODEL_FAST,
      // Was 800, but the structured-output target (multiple arrays of
      // extracted items) regularly truncated mid-array on richer transcripts,
      // forcing a fall-back to the heuristic extractor. 2000 gives plenty of
      // headroom on Haiku without meaningful latency cost.
      max_tokens: 2000,
      temperature: 0.2,
    });

    // Sanity-fill any missing fields the model dropped.
    return {
      topics_covered: state.topics_covered ?? base.topics_covered,
      topics_remaining: state.topics_remaining ?? base.topics_remaining,
      follow_up_needed: Boolean(state.follow_up_needed),
      follow_up_topic: state.follow_up_topic ?? null,
      should_transition: Boolean(state.should_transition),
      should_close:
        Boolean(state.should_close) || base.exchange_count >= CLOSE_THRESHOLD,
      next_action: state.next_action ?? 'new_topic',
      exchange_count: base.exchange_count,
      extracted_data: {
        tasks: state.extracted_data?.tasks ?? [],
        tools: stripGenericTools(state.extracted_data?.tools ?? []),
        pain_points: state.extracted_data?.pain_points ?? [],
        handoffs: state.extracted_data?.handoffs ?? [],
        time_estimates: state.extracted_data?.time_estimates ?? {},
        data_flows: state.extracted_data?.data_flows ?? [],
        errors_mentioned: state.extracted_data?.errors_mentioned ?? [],
        wishes: state.extracted_data?.wishes ?? [],
      },
    };
  } catch (err) {
    console.warn('[interview-engine] analyser failed, falling back to heuristic:', err);
    return {
      topics_covered: base.topics_covered,
      topics_remaining: base.topics_remaining,
      follow_up_needed: false,
      follow_up_topic: null,
      should_transition: base.exchange_count >= 2,
      should_close: base.exchange_count >= CLOSE_THRESHOLD,
      next_action:
        base.exchange_count >= CLOSE_THRESHOLD ? 'close' : 'new_topic',
      exchange_count: base.exchange_count,
      extracted_data: heuristicExtract(input.history),
    };
  }
}

// ---------------------------------------------------------------------------
// Public entry points
// ---------------------------------------------------------------------------

/**
 * Generate the next agent reply (non-streaming).
 */
export async function generateAgentReply(
  input: AgentReplyInput
): Promise<AgentReplyResult> {
  const state = await analyseConversation(input);
  const isGreeting = state.next_action === 'greeting' || input.history.length === 0;
  const isClose = state.should_close || state.next_action === 'close';

  // ----------------- Fallback (no Claude key) -----------------
  if (!isClaudeConfigured) {
    if (isGreeting) {
      return {
        message: buildGreeting(input.audit, input.member),
        exchange_count: 0,
        topics_covered: [],
        extracted: state.extracted_data,
        is_closing: false,
        message_type: 'greeting',
        topic_category: 'general',
      };
    }
    if (isClose) {
      return {
        message: buildClosingSummary({
          member: input.member,
          topics_covered: state.topics_covered,
          last_user_message:
            input.history.filter((m) => m.role === 'user').slice(-1)[0]?.content ?? null,
          extracted: state.extracted_data,
        }),
        exchange_count: state.exchange_count,
        topics_covered: state.topics_covered,
        extracted: state.extracted_data,
        is_closing: true,
        message_type: 'summary',
        topic_category: 'general',
      };
    }
    const next = pickFallbackQuestion(state.topics_covered, state.exchange_count, priorAgentTexts(input.history));
    return {
      message: next.message,
      exchange_count: state.exchange_count,
      topics_covered: state.topics_covered,
      extracted: state.extracted_data,
      is_closing: false,
      message_type: next.message_type,
      topic_category: next.topic,
    };
  }

  // ----------------- Live Claude path -----------------
  if (isGreeting) {
    // For the greeting we use Claude too so it sounds natural and
    // company-specific. If it errors we still fall back gracefully.
    try {
      const greetingSystem = `You are an AI Business Process Analyst opening an audit interview for ${input.audit.company_name}, a ${input.audit.industry ?? 'small business'} company. The interviewee is ${input.member.name}, ${input.member.role}, ${input.member.department ?? 'team'}.

Write a warm 2 to 3 sentence greeting that:
- Thanks them for their time by first name
- Briefly explains the goal: understand how their work actually flows so we can find where technology could save the team time
- Reassures: there are no wrong answers, you want how it actually works not how it's supposed to
- Ends with one open question inviting them to walk you through a typical morning at ${input.audit.company_name}

No em dashes inside sentences. No emojis. No bullet points. Plain conversational paragraph.`;
      const greeting = await claudeComplete({
        system: greetingSystem,
        messages: [
          {
            role: 'user',
            content: 'Generate the opening greeting now.',
          },
        ],
        model: CLAUDE_MODEL,
        max_tokens: 320,
        temperature: 0.6,
      });
      return {
        message: greeting.trim() || buildGreeting(input.audit, input.member),
        exchange_count: 0,
        topics_covered: [],
        extracted: state.extracted_data,
        is_closing: false,
        message_type: 'greeting',
        topic_category: 'general',
      };
    } catch (err) {
      console.warn('[interview-engine] live greeting failed, falling back:', err);
      return {
        message: buildGreeting(input.audit, input.member),
        exchange_count: 0,
        topics_covered: [],
        extracted: state.extracted_data,
        is_closing: false,
        message_type: 'greeting',
        topic_category: 'general',
      };
    }
  }

  try {
    const system = buildInterviewSystemPrompt({
      audit: input.audit,
      member: input.member,
      state,
    });
    const messages = buildHistoryForClaude(input.history);

    const text = await claudeComplete({
      system,
      messages,
      model: CLAUDE_MODEL,
      max_tokens: 600,
      temperature: 0.75,
    });

    const message = text.trim();
    const message_type: MessageType = isClose
      ? 'summary'
      : state.follow_up_needed
        ? 'follow_up'
        : 'question';
    const topic_category: TopicCategory | null = isClose
      ? 'general'
      : state.topics_remaining[0] ?? state.topics_covered.slice(-1)[0] ?? 'general';

    return {
      message,
      exchange_count: state.exchange_count,
      topics_covered: state.topics_covered,
      extracted: state.extracted_data,
      is_closing: isClose,
      message_type,
      topic_category,
    };
  } catch (err) {
    console.warn('[interview-engine] live writer failed, falling back:', err);
    const next = pickFallbackQuestion(state.topics_covered, state.exchange_count, priorAgentTexts(input.history));
    return {
      message: next.message,
      exchange_count: state.exchange_count,
      topics_covered: state.topics_covered,
      extracted: state.extracted_data,
      is_closing: false,
      message_type: next.message_type,
      topic_category: next.topic,
    };
  }
}

/**
 * Stream the next agent reply. Yields text deltas, then finally the metadata
 * object. Consumers should accumulate text chunks until they receive an
 * object with `__meta` set.
 */
export async function* generateAgentReplyStream(
  input: AgentReplyInput
): AsyncGenerator<{ delta: string } | { __meta: AgentReplyStreamMeta }, void, unknown> {
  const state = await analyseConversation(input);
  const isGreeting = state.next_action === 'greeting' || input.history.length === 0;
  const isClose = state.should_close || state.next_action === 'close';

  // Fallback path can't really stream, so emit the message as a single delta.
  if (!isClaudeConfigured) {
    let message: string;
    let message_type: MessageType;
    let topic_category: TopicCategory | null;
    if (isGreeting) {
      message = buildGreeting(input.audit, input.member);
      message_type = 'greeting';
      topic_category = 'general';
    } else if (isClose) {
      message = buildClosingSummary({
        member: input.member,
        topics_covered: state.topics_covered,
        last_user_message:
          input.history.filter((m) => m.role === 'user').slice(-1)[0]?.content ?? null,
        extracted: state.extracted_data,
      });
      message_type = 'summary';
      topic_category = 'general';
    } else {
      const next = pickFallbackQuestion(state.topics_covered, state.exchange_count, priorAgentTexts(input.history));
      message = next.message;
      message_type = next.message_type;
      topic_category = next.topic;
    }
    // Word-by-word fake stream so the UI still feels alive.
    for (const chunk of message.split(/(\s+)/)) {
      if (chunk) {
        yield { delta: chunk };
        // Slight pacing — this is async so we can `await` a microtask
        await new Promise((res) => setTimeout(res, 18));
      }
    }
    yield {
      __meta: {
        exchange_count: isGreeting ? 0 : state.exchange_count,
        topics_covered: isGreeting ? [] : state.topics_covered,
        extracted: state.extracted_data,
        is_closing: isClose,
        message_type,
        topic_category,
      },
    };
    return;
  }

  // ----------------- Live streaming path -----------------
  let system: string;
  let messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  let message_type: MessageType;
  let topic_category: TopicCategory | null;

  if (isGreeting) {
    system = `You are an AI Business Process Analyst opening an audit interview for ${input.audit.company_name}, a ${input.audit.industry ?? 'small business'} company. The interviewee is ${input.member.name}, ${input.member.role}, ${input.member.department ?? 'team'}.

Write a warm 2 to 3 sentence greeting that:
- Thanks them for their time by first name
- Briefly explains the goal: understand how their work actually flows so we can find where technology could save the team time
- Reassures: there are no wrong answers, you want how it actually works not how it's supposed to
- Ends with one open question inviting them to walk you through a typical morning at ${input.audit.company_name}

No em dashes inside sentences. No emojis. No bullet points. Plain conversational paragraph.`;
    messages = [{ role: 'user', content: 'Generate the opening greeting now.' }];
    message_type = 'greeting';
    topic_category = 'general';
  } else {
    system = buildInterviewSystemPrompt({
      audit: input.audit,
      member: input.member,
      state,
    });
    messages = buildHistoryForClaude(input.history);
    message_type = isClose ? 'summary' : state.follow_up_needed ? 'follow_up' : 'question';
    topic_category = isClose
      ? 'general'
      : state.topics_remaining[0] ?? state.topics_covered.slice(-1)[0] ?? 'general';
  }

  try {
    for await (const delta of claudeStream({
      system,
      messages,
      model: CLAUDE_MODEL,
      max_tokens: 600,
      temperature: isGreeting ? 0.6 : 0.75,
    })) {
      yield { delta };
    }
    yield {
      __meta: {
        exchange_count: isGreeting ? 0 : state.exchange_count,
        topics_covered: isGreeting ? [] : state.topics_covered,
        extracted: state.extracted_data,
        is_closing: isClose,
        message_type,
        topic_category,
      },
    };
  } catch (err) {
    // Streaming failed (transient API blip, empty content, network hiccup).
    // Before giving up to the canned-fallback path, retry once with the
    // non-streaming endpoint — that often succeeds even when streaming has
    // issues, and Opus 4.7 results are far better than the scripted
    // fallback questions.
    console.warn(
      '[interview-engine] live stream failed, attempting non-stream retry:',
      err instanceof Error ? err.message : err
    );
    try {
      const retryText = await claudeComplete({
        system,
        messages,
        model: CLAUDE_MODEL,
        max_tokens: 600,
        temperature: isGreeting ? 0.6 : 0.75,
      });
      const trimmed = retryText.trim();
      if (trimmed) {
        // Word-by-word emit so the UI keeps streaming feel
        for (const chunk of trimmed.split(/(\s+)/)) {
          if (chunk) yield { delta: chunk };
        }
        yield {
          __meta: {
            exchange_count: isGreeting ? 0 : state.exchange_count,
            topics_covered: isGreeting ? [] : state.topics_covered,
            extracted: state.extracted_data,
            is_closing: isClose,
            message_type,
            topic_category,
          },
        };
        return;
      }
      console.warn('[interview-engine] non-stream retry returned empty text');
    } catch (retryErr) {
      console.warn(
        '[interview-engine] non-stream retry also failed:',
        retryErr instanceof Error ? retryErr.message : retryErr
      );
    }

    const fallback = isGreeting
      ? buildGreeting(input.audit, input.member)
      : isClose
        ? buildClosingSummary({
            member: input.member,
            topics_covered: state.topics_covered,
            last_user_message:
              input.history.filter((m) => m.role === 'user').slice(-1)[0]?.content ?? null,
            extracted: state.extracted_data,
          })
        : pickFallbackQuestion(state.topics_covered, state.exchange_count, priorAgentTexts(input.history)).message;
    for (const chunk of fallback.split(/(\s+)/)) {
      if (chunk) yield { delta: chunk };
    }
    yield {
      __meta: {
        exchange_count: isGreeting ? 0 : state.exchange_count,
        topics_covered: isGreeting ? [] : state.topics_covered,
        extracted: state.extracted_data,
        is_closing: isClose,
        message_type,
        topic_category,
      },
    };
  }
}

// ---------------------------------------------------------------------------
// Helpers exposed for UI consumers (computing client-side state quickly)
// ---------------------------------------------------------------------------

export function summariseInterviewClientSide(history: InterviewMessage[]): {
  exchange_count: number;
  topics_covered: TopicCategory[];
  topics_remaining: TopicCategory[];
} {
  const base = deriveBaseState(history);
  return {
    exchange_count: base.exchange_count,
    topics_covered: base.topics_covered,
    topics_remaining: base.topics_remaining,
  };
}

export const INTERVIEW_TARGET_EXCHANGES = TARGET_EXCHANGES;
export const INTERVIEW_ALL_TOPICS = ALL_TOPICS;
