import type {
  Audit,
  TeamMember,
  InterviewMessage,
  Workflow,
  Pattern,
  AuditReport,
} from '@/types';

// =============================================================================
// AuditFlow Demo Data — "Freshly Pressed" Melbourne coffee roastery
// Used as the seed dataset for the public demo experience.
// =============================================================================

export const DEMO_AUDIT_ID = '00000000-0000-4000-a000-000000000001';

export const demoAudit: Audit = {
  id: DEMO_AUDIT_ID,
  company_name: 'Freshly Pressed',
  company_description:
    'Melbourne specialty coffee roastery selling direct-to-consumer online and wholesale to cafes across VIC and NSW. 300% YoY growth has the operations team drowning in manual work.',
  industry: 'E-commerce / Specialty Food & Beverage',
  team_size: '6-20',
  status: 'analyzing',
  share_token: null,
  created_at: '2026-04-28T09:15:00.000Z',
  updated_at: '2026-05-02T08:42:00.000Z',
  report_generated_at: null,
};

// ---------------------------------------------------------------------------
// Team members (4 — Sarah/James completed, Priya in progress, Tom pending)
// ---------------------------------------------------------------------------

export const DEMO_MEMBER_SARAH = '00000000-0000-4000-a000-000000000010';
export const DEMO_MEMBER_JAMES = '00000000-0000-4000-a000-000000000011';
export const DEMO_MEMBER_PRIYA = '00000000-0000-4000-a000-000000000012';
export const DEMO_MEMBER_TOM = '00000000-0000-4000-a000-000000000013';

export const demoTeamMembers: TeamMember[] = [
  {
    id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    name: 'Sarah Chen',
    role: 'Operations Manager',
    department: 'Operations',
    email: 'sarah@freshlypressed.com.au',
    interview_status: 'completed',
    interview_started_at: '2026-04-28T10:00:00.000Z',
    interview_completed_at: '2026-04-28T10:14:00.000Z',
    invitation_token: null,
    created_at: '2026-04-28T09:15:00.000Z',
  },
  {
    id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    name: 'James Okonkwo',
    role: 'Customer Service Lead',
    department: 'Customer Experience',
    email: 'james@freshlypressed.com.au',
    interview_status: 'completed',
    interview_started_at: '2026-04-29T13:20:00.000Z',
    interview_completed_at: '2026-04-29T13:36:00.000Z',
    invitation_token: null,
    created_at: '2026-04-28T09:15:00.000Z',
  },
  {
    id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    name: 'Priya Sharma',
    role: 'Finance & Accounts',
    department: 'Finance',
    email: 'priya@freshlypressed.com.au',
    interview_status: 'in_progress',
    interview_started_at: '2026-05-02T08:30:00.000Z',
    interview_completed_at: null,
    invitation_token: null,
    created_at: '2026-04-28T09:15:00.000Z',
  },
  {
    id: DEMO_MEMBER_TOM,
    audit_id: DEMO_AUDIT_ID,
    name: 'Tom Bradley',
    role: 'Warehouse & Inventory Lead',
    department: 'Operations',
    email: 'tom@freshlypressed.com.au',
    interview_status: 'pending',
    interview_started_at: null,
    interview_completed_at: null,
    invitation_token: null,
    created_at: '2026-04-28T09:15:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// Sarah Chen — completed interview (full transcript)
// ---------------------------------------------------------------------------

export const sarahMessages: InterviewMessage[] = [
  {
    id: 's-msg-1',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "Hi Sarah, thanks for making time. I'm here to understand how your day-to-day work flows so we can identify where technology could save your team the most time. There are no wrong answers — I'm interested in how things actually work, not how they're supposed to. Could you walk me through what a typical morning looks like when you sit down at your desk?",
    message_type: 'greeting',
    topic_category: 'general',
    created_at: '2026-04-28T10:00:00.000Z',
  },
  {
    id: 's-msg-2',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Honestly, the first thing I do is open my email and start working through wholesale orders. Cafes email us their orders overnight — sometimes as a PDF order form, sometimes just in the body of the email. I have to read each one, log into Shopify, find the right products, set the wholesale prices, and create the order manually. That alone takes me 2-3 hours every morning before I can do anything else.",
    message_type: 'answer',
    topic_category: 'daily_tasks',
    created_at: '2026-04-28T10:01:00.000Z',
  },
  {
    id: 's-msg-3',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'That sounds like a significant chunk of your morning. Roughly how many wholesale orders are coming in per day, and how long would you say each one takes you to process from email to Shopify?',
    message_type: 'follow_up',
    topic_category: 'daily_tasks',
    created_at: '2026-04-28T10:01:30.000Z',
  },
  {
    id: 's-msg-4',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "We get about 25-30 wholesale orders a day now, up from maybe 8 a year ago. Each one takes me anywhere from 4 to 10 minutes depending on complexity — some cafes order the same SKUs every week so those are quick, but new ones or special blends take longer because I have to look up codes. I feel like a human copy-paste machine, honestly.",
    message_type: 'answer',
    topic_category: 'manual_processes',
    created_at: '2026-04-28T10:02:30.000Z',
  },
  {
    id: 's-msg-5',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'A human copy-paste machine — that\'s a really vivid way to put it, and I can see why it would be frustrating. After the order is in Shopify, what happens next? Walk me through where the data goes from there.',
    message_type: 'follow_up',
    topic_category: 'data_flow',
    created_at: '2026-04-28T10:03:00.000Z',
  },
  {
    id: 's-msg-6',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Once Shopify has the order, Tom in the warehouse picks and packs it. He prints the packing slip, then I have to log into the Australia Post portal and create shipping labels by re-typing the customer address. Shopify and Auspost don't talk to each other for our wholesale orders for some reason, so I copy address blocks across. Then once it's shipped I update a master tracking spreadsheet in Google Sheets that the cafes can see.",
    message_type: 'answer',
    topic_category: 'data_flow',
    created_at: '2026-04-28T10:04:30.000Z',
  },
  {
    id: 's-msg-7',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'Got it — so there are at least three handoffs there: order entry, fulfilment, and shipping. You also mentioned a weekly sales report. Could you tell me a bit about that one? Where does the data come from and who reads it?',
    message_type: 'question',
    topic_category: 'tools_used',
    created_at: '2026-04-28T10:05:00.000Z',
  },
  {
    id: 's-msg-8',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Every Monday I export a CSV from Shopify with the previous week's orders, then export another CSV from Xero with the wholesale invoices, then a third from our Instagram Shop. I combine all three in a Google Sheet, write a few formulas to break it down by product and channel, then format it into a one-page summary I email to Marcus, our founder. It takes me about 4 hours every Monday morning. Marcus reads it in 5 minutes.",
    message_type: 'answer',
    topic_category: 'manual_processes',
    created_at: '2026-04-28T10:06:30.000Z',
  },
  {
    id: 's-msg-9',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'Four hours of work for a five-minute read — that gap is exactly the kind of thing this audit looks for. When you mentioned tools, you listed Shopify, Xero, Auspost, Google Sheets, Instagram. Are there others you touch during a typical week?',
    message_type: 'question',
    topic_category: 'tools_used',
    created_at: '2026-04-28T10:07:00.000Z',
  },
  {
    id: 's-msg-10',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Slack for internal chat, Gmail for cafe communication, Klaviyo for email marketing campaigns, Notion for our internal SOPs. We had Zapier connecting some of it for a while but it broke when Shopify changed their API last year and we never got around to fixing it. So now everything is back to manual.",
    message_type: 'answer',
    topic_category: 'tools_used',
    created_at: '2026-04-28T10:08:30.000Z',
  },
  {
    id: 's-msg-11',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "That tells me a lot — there's already an appetite for automation, you've just been burned by brittleness. Where do mistakes tend to happen across all this? What goes wrong most often?",
    message_type: 'question',
    topic_category: 'errors',
    created_at: '2026-04-28T10:09:00.000Z',
  },
  {
    id: 's-msg-12',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Two things. First, wrong wholesale prices — I have a price sheet but if I'm rushing and click the retail variant by accident, the cafe gets the wrong invoice and I have to refund and reissue. Happens maybe once a week. Second, the inventory mismatch — Shopify's stock count is always wrong because Tom updates inventory in his own spreadsheet first, then I update Shopify when I have time. We've oversold things twice this month.",
    message_type: 'answer',
    topic_category: 'errors',
    created_at: '2026-04-28T10:10:30.000Z',
  },
  {
    id: 's-msg-13',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "That inventory disconnect between you and Tom sounds like it has real customer impact. If you could wave a magic wand and have any tool or system built for you, what would it do?",
    message_type: 'question',
    topic_category: 'wishlist',
    created_at: '2026-04-28T10:11:00.000Z',
  },
  {
    id: 's-msg-14',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Honestly? I want a system where wholesale cafes have an account, they place orders themselves through a portal, the system knows their pricing, the order flows straight into Shopify, the shipping label is auto-generated, Tom's inventory updates automatically, and Marcus's Monday report just appears in his inbox without me touching it. That would give me back probably 3 days a week. I could actually do strategic operations work instead of being a glorified data-entry clerk.",
    message_type: 'answer',
    topic_category: 'wishlist',
    created_at: '2026-04-28T10:12:30.000Z',
  },
  {
    id: 's-msg-15',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "Sarah, this has been incredibly clear. To summarise what I heard: most of your time goes to wholesale order entry from email to Shopify (~12 hrs/week), the Monday report compilation (~4 hrs/week), shipping label re-typing, and the inventory sync issue with Tom. Three days a week saved would be transformational. Before we wrap, is there anything we haven't touched on that you wanted to mention?",
    message_type: 'summary',
    topic_category: 'general',
    created_at: '2026-04-28T10:13:00.000Z',
  },
  {
    id: 's-msg-16',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Just one thing — I sometimes forget to mention that I also chase cafes for late payments. Priya in finance handles invoicing but the chasing falls to me because I have the cafe relationships. That probably eats another 2 hours a week. Beyond that, you've covered it.",
    message_type: 'answer',
    topic_category: 'collaboration',
    created_at: '2026-04-28T10:13:45.000Z',
  },
  {
    id: 's-msg-17',
    team_member_id: DEMO_MEMBER_SARAH,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'Noted — that handoff with Priya is exactly the kind of pattern that becomes much clearer once we cross-reference what she tells us. Thanks so much for your time, Sarah. The analysis will be ready shortly and your input is going to shape it directly.',
    message_type: 'closing',
    topic_category: 'general',
    created_at: '2026-04-28T10:14:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// James Okonkwo — completed interview
// ---------------------------------------------------------------------------

export const jamesMessages: InterviewMessage[] = [
  {
    id: 'j-msg-1',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "Hi James, thanks for jumping on. I'm interested in how customer service actually works day-to-day, not how the playbook says it should. Could you walk me through what your inbox looks like when you start your shift?",
    message_type: 'greeting',
    topic_category: 'general',
    created_at: '2026-04-29T13:20:00.000Z',
  },
  {
    id: 'j-msg-2',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Chaos, basically. I open Gmail and there are usually 50-60 emails from overnight, plus another 20-30 Instagram DMs, and a handful of messages on the Shopify chat widget. I use Front to triage them but I read every single one myself because the categories aren't clean. About 70% of them are 'where is my order?' or 'has my order shipped yet?'.",
    message_type: 'answer',
    topic_category: 'daily_tasks',
    created_at: '2026-04-29T13:21:00.000Z',
  },
  {
    id: 'j-msg-3',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'So most of the volume is order status. What does your workflow look like to answer one of those? Take me step by step from reading the email to sending a reply.',
    message_type: 'follow_up',
    topic_category: 'manual_processes',
    created_at: '2026-04-29T13:21:45.000Z',
  },
  {
    id: 'j-msg-4',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "I read the email, copy the order number, switch to Shopify, paste it in, look up the order, check the fulfilment status, copy the tracking number if there is one, switch back to Front, paste it into a reply template, personalise the greeting, hit send. Maybe 90 seconds per email if everything goes smoothly. With 60 status queries a day that's 90 minutes minimum, but it usually takes longer because customers ask follow-ups.",
    message_type: 'answer',
    topic_category: 'manual_processes',
    created_at: '2026-04-29T13:23:00.000Z',
  },
  {
    id: 'j-msg-5',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "And the same five questions get asked over and over you said. What are the top five, roughly?",
    message_type: 'follow_up',
    topic_category: 'pain_points',
    created_at: '2026-04-29T13:23:30.000Z',
  },
  {
    id: 'j-msg-6',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "1) Where's my order? 2) Can I change my order? 3) Why hasn't my subscription renewed/renewed early? 4) How do I return something? 5) Can I get a discount? Numbers 1, 2, and 3 could be fully automated I reckon. Number 4 is more nuanced because of damaged goods. Number 5 we just say no to politely.",
    message_type: 'answer',
    topic_category: 'pain_points',
    created_at: '2026-04-29T13:24:30.000Z',
  },
  {
    id: 'j-msg-7',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'You mentioned subscriptions — that\'s interesting. Are subscription issues a meaningful chunk of inbound? And which system handles subscriptions?',
    message_type: 'question',
    topic_category: 'tools_used',
    created_at: '2026-04-29T13:25:00.000Z',
  },
  {
    id: 'j-msg-8',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Recharge handles subscriptions on top of Shopify. Subscription issues are maybe 15% of my volume. The most common one is people getting charged when they forgot they signed up. Recharge sends a renewal reminder email but it goes to spam for some providers. So I refund and pause, then the customer is happy. But that's another 3-5 minutes per case.",
    message_type: 'answer',
    topic_category: 'tools_used',
    created_at: '2026-04-29T13:26:00.000Z',
  },
  {
    id: 'j-msg-9',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'How do you track returns once you start a return process? You mentioned earlier that returns is a separate workflow.',
    message_type: 'question',
    topic_category: 'data_flow',
    created_at: '2026-04-29T13:26:30.000Z',
  },
  {
    id: 'j-msg-10',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Honestly, in a Google Sheet that only I have access to. I log the order number, customer name, reason, and status. When the return arrives at the warehouse, Tom WhatsApps me a photo of it and I update the row. Then I message Priya to refund. If I'm sick or on leave, returns just stop until I'm back, which is bad.",
    message_type: 'answer',
    topic_category: 'collaboration',
    created_at: '2026-04-29T13:27:30.000Z',
  },
  {
    id: 'j-msg-11',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "That bus-factor risk is significant. If you could wave a magic wand and have any tool built for your inbox specifically, what would it do?",
    message_type: 'question',
    topic_category: 'wishlist',
    created_at: '2026-04-29T13:28:00.000Z',
  },
  {
    id: 'j-msg-12',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "An AI that reads incoming emails, identifies the order number, looks up the status in Shopify and Recharge, and either auto-replies for the simple cases or drafts a reply for me to review for the nuanced ones. Plus a proper returns system that's not just my private spreadsheet. If I got 60% of the volume off my plate I could actually do proactive customer experience work — onboarding new subscribers, recovering churned ones, building a knowledge base.",
    message_type: 'answer',
    topic_category: 'wishlist',
    created_at: '2026-04-29T13:29:30.000Z',
  },
  {
    id: 'j-msg-13',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'Where does information get stuck between you and the rest of the team? You mentioned WhatsApp from Tom and messaging Priya for refunds.',
    message_type: 'question',
    topic_category: 'collaboration',
    created_at: '2026-04-29T13:30:00.000Z',
  },
  {
    id: 'j-msg-14',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Mostly with Priya on refunds. I message her, she's deep in reconciliation work, replies maybe an hour later, by which time the customer has emailed me again asking why they haven't been refunded yet. Then I have to interrupt her again. We've talked about giving me Stripe access to refund directly but Priya wants the audit trail in Xero so we haven't done it.",
    message_type: 'answer',
    topic_category: 'collaboration',
    created_at: '2026-04-29T13:31:30.000Z',
  },
  {
    id: 'j-msg-15',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "Last question: do you ever get insights from customer emails that the rest of the team would find useful — patterns, complaints, product feedback — and if so, how do you share those?",
    message_type: 'question',
    topic_category: 'data_flow',
    created_at: '2026-04-29T13:32:00.000Z',
  },
  {
    id: 'j-msg-16',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "All the time, but it dies in my inbox. Last month a bunch of subscribers complained the new bag design leaks. I told Marcus on Slack but never compiled the data. Looking back, that should have been a flag but I just didn't have time. A simple weekly summary of customer feedback themes would actually be really valuable.",
    message_type: 'answer',
    topic_category: 'data_flow',
    created_at: '2026-04-29T13:33:30.000Z',
  },
  {
    id: 'j-msg-17',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "James, that's exactly the type of insight that gets lost when there's no system around it. To recap: 60-80 inbound contacts a day, 70% order-status that could be auto-replied, 15% subscription issues, returns trapped in your private spreadsheet, refund handoffs to Priya creating delays, and customer-feedback intelligence dying on the floor. Anything I missed?",
    message_type: 'summary',
    topic_category: 'general',
    created_at: '2026-04-29T13:34:00.000Z',
  },
  {
    id: 'j-msg-18',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "That's basically it. The spreadsheet thing keeps me up at night, honestly. If I got hit by a bus, returns would be a black hole.",
    message_type: 'answer',
    topic_category: 'pain_points',
    created_at: '2026-04-29T13:35:00.000Z',
  },
  {
    id: 'j-msg-19',
    team_member_id: DEMO_MEMBER_JAMES,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "Understood — and that single-person dependency is a real continuity risk that the report will flag. Thanks for being so candid, James. The analysis will be ready shortly.",
    message_type: 'closing',
    topic_category: 'general',
    created_at: '2026-04-29T13:36:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// Priya Sharma — interview in progress (partial transcript)
// ---------------------------------------------------------------------------

export const priyaMessages: InterviewMessage[] = [
  {
    id: 'p-msg-1',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "Hi Priya, thanks for the time. I'm here to understand how the finance side of Freshly Pressed actually flows day-to-day. Could you walk me through what the start of your week typically looks like?",
    message_type: 'greeting',
    topic_category: 'general',
    created_at: '2026-05-02T08:30:00.000Z',
  },
  {
    id: 'p-msg-2',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Mondays are reconciliation day. I export the previous week's payouts from Shopify Payments, the wholesale invoices from Xero, and the bank feed from CommBank. Then I sit down with three browser tabs and a calculator and match every payout to its corresponding invoice. It takes most of the day if there are no surprises.",
    message_type: 'answer',
    topic_category: 'daily_tasks',
    created_at: '2026-05-02T08:31:30.000Z',
  },
  {
    id: 'p-msg-3',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'A full day every Monday is significant. What kinds of surprises throw it off, and how often does that happen?',
    message_type: 'follow_up',
    topic_category: 'errors',
    created_at: '2026-05-02T08:32:00.000Z',
  },
  {
    id: 'p-msg-4',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Refunds throw it off the most. James will refund a customer in Stripe and I won't see it on the Xero side until I do the reconciliation, so the numbers are off and I have to hunt for the matching transaction. Probably 5-8 mismatches every week. Each one takes 15-20 minutes to track down.",
    message_type: 'answer',
    topic_category: 'errors',
    created_at: '2026-05-02T08:33:30.000Z',
  },
  {
    id: 'p-msg-5',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      "So the lack of visibility between James's refund actions and your reconciliation is creating real rework. Outside of Mondays, what does the rest of your week look like?",
    message_type: 'follow_up',
    topic_category: 'collaboration',
    created_at: '2026-05-02T08:34:00.000Z',
  },
  {
    id: 'p-msg-6',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "Tuesday and Wednesday I send out wholesale invoices in Xero — Sarah gives me the order list and I create them. Thursday I chase late payers via email. Then end of month is brutal: I close the books, do the BAS, prepare the P&L for Marcus by combining Shopify, Xero, Stripe, and the bank statements. End-of-month week I'm usually working until 9pm every night.",
    message_type: 'answer',
    topic_category: 'manual_processes',
    created_at: '2026-05-02T08:35:30.000Z',
  },
  {
    id: 'p-msg-7',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'agent',
    content:
      'End of month sounds like the highest-pressure point. How do the four data sources actually come together — is it copy-paste, formulas, manual adjustments?',
    message_type: 'follow_up',
    topic_category: 'data_flow',
    created_at: '2026-05-02T08:36:00.000Z',
  },
  {
    id: 'p-msg-8',
    team_member_id: DEMO_MEMBER_PRIYA,
    audit_id: DEMO_AUDIT_ID,
    role: 'user',
    content:
      "All copy-paste into a master Google Sheet that I built three years ago when we were a third the size. I tweak it every month. End of month is a nightmare week for me — I dread it. And if Marcus asks a question about a number, I have to dig back through the source CSVs because the working file is one big mess.",
    message_type: 'answer',
    topic_category: 'pain_points',
    created_at: '2026-05-02T08:37:30.000Z',
  },
];

// ---------------------------------------------------------------------------
// Tom Bradley — pending interview (no messages yet)
// Used by demo to let the user start a live conversation.
// ---------------------------------------------------------------------------

export const tomMessages: InterviewMessage[] = [];

// Auto-respond seeds for Tom to let demo users speed-run his interview.
export const tomAutoResponses: string[] = [
  "Most of my morning is taken up with picking and packing orders. I print packing slips off Shopify, walk to the shelves, grab the products, weigh them, pack them, attach the shipping label, and stack them ready for Auspost pickup. About 80-100 orders a day at the moment.",
  "I update inventory in a spreadsheet on the warehouse iPad after each shipment goes out. Then once a week — usually Friday afternoon — I update Shopify to match the spreadsheet. By that time it's already wrong because we've kept selling. We've oversold things twice this month because the website didn't know we were out.",
  "I just know when we're low on Ethiopian beans because I see the shelf. But for the smaller SKUs I genuinely forget. Last month we ran out of decaf for two weeks because I didn't notice. Sarah was furious because we had wholesale customers asking for it.",
  "Mostly Shopify, the warehouse iPad spreadsheet, the Auspost portal, and WhatsApp for chatting with the team. I don't really use email — anything urgent comes through WhatsApp or Slack. Sarah talks to me on Slack mostly.",
  "If I had a magic wand, I'd want a system where the website knows our real stock in real time. So when I scan something out, Shopify updates immediately. And reorder alerts that ping me when we hit a threshold I set. Right now my brain is the inventory system and that doesn't scale.",
  "The handoff with Sarah is bumpy. She processes wholesale orders in the morning, I see them mid-afternoon when I check Shopify, and sometimes there's been a price change or a special note buried in the order that I miss. We've sent the wrong amount of beans more than once.",
  "Honestly that covers most of it. The biggest thing for me is the inventory accuracy — it's stressful knowing I'm probably about to oversell something every day.",
];

// ---------------------------------------------------------------------------
// Workflows extracted from the completed interviews (Sarah + James)
// ---------------------------------------------------------------------------

export const demoWorkflows: Workflow[] = [
  {
    id: 'wf-1',
    audit_id: DEMO_AUDIT_ID,
    name: 'Wholesale Order Entry from Email to Shopify',
    description:
      'Cafes email orders overnight in PDFs or email body. Sarah manually reads each one, finds wholesale SKUs in Shopify, sets pricing, and creates the order.',
    department: 'Operations',
    frequency: 'daily',
    estimated_time_minutes: 7,
    tools_involved: ['Gmail', 'Shopify', 'Wholesale price sheet (Notion)'],
    people_involved: ['Sarah Chen'],
    manual_steps: [
      'Read incoming wholesale email',
      'Identify cafe and pull pricing tier',
      'Open Shopify draft order',
      'Find each SKU and add to order',
      'Apply wholesale pricing manually',
      'Add shipping address',
      'Mark for fulfilment',
    ],
    pain_points: [
      'Wrong pricing applied if rushing (~1x per week)',
      'New SKUs require lookup from Notion price sheet',
      'No standard order format from cafes',
    ],
    data_sources: ['Cafe emails (Gmail)', 'Wholesale price sheet (Notion)'],
    data_destinations: ['Shopify draft orders', 'Master tracking sheet (Google Sheets)'],
    automation_score: 8.4,
    automation_feasibility: 'easy',
    estimated_weekly_hours: 14,
    estimated_annual_cost: 36400,
    estimated_annual_savings: 32760,
    estimated_implementation_cost: 8000,
    automation_recommendation:
      'Build a wholesale customer portal with saved pricing tiers. Cafes log in, place orders, system creates Shopify order automatically. Email-based orders parsed by AI agent for legacy customers.',
    mentioned_by: ['Sarah Chen', 'Tom Bradley'],
    confidence_score: 0.95,
    created_at: '2026-04-28T11:00:00.000Z',
  },
  {
    id: 'wf-2',
    audit_id: DEMO_AUDIT_ID,
    name: 'Customer Order Status Email Replies',
    description:
      'Customers email asking "where is my order?". James looks up the order in Shopify, copies the tracking number, and sends a templated reply.',
    department: 'Customer Experience',
    frequency: 'multiple_daily',
    estimated_time_minutes: 1.5,
    tools_involved: ['Front', 'Shopify', 'Gmail'],
    people_involved: ['James Okonkwo'],
    manual_steps: [
      'Read customer email',
      'Copy order number',
      'Switch to Shopify and look up order',
      'Copy tracking number',
      'Switch back to Front',
      'Paste into reply template',
      'Personalise greeting and send',
    ],
    pain_points: [
      'Same five questions answered 50+ times daily',
      'Switching between Front and Shopify breaks focus',
      'Customer follow-ups multiply touch time',
    ],
    data_sources: ['Customer emails (Front)', 'Shopify order data', 'Auspost tracking'],
    data_destinations: ['Front reply', 'Customer mailbox'],
    automation_score: 9.1,
    automation_feasibility: 'easy',
    estimated_weekly_hours: 12.5,
    estimated_annual_cost: 31200,
    estimated_annual_savings: 28100,
    estimated_implementation_cost: 6000,
    automation_recommendation:
      'AI auto-reply layer in Front: parse incoming emails, extract order number, query Shopify and Auspost APIs, send a draft reply. Auto-send for high-confidence matches; human review for the rest.',
    mentioned_by: ['James Okonkwo'],
    confidence_score: 0.97,
    created_at: '2026-04-29T14:00:00.000Z',
  },
  {
    id: 'wf-3',
    audit_id: DEMO_AUDIT_ID,
    name: 'Shopify-Xero Weekly Payment Reconciliation',
    description:
      'Every Monday Priya manually matches Shopify Payments payouts against Xero invoices. Refunds processed by James create mismatches she has to hunt down.',
    department: 'Finance',
    frequency: 'weekly',
    estimated_time_minutes: 480,
    tools_involved: ['Shopify Payments', 'Xero', 'CommBank online', 'Calculator'],
    people_involved: ['Priya Sharma'],
    manual_steps: [
      'Export Shopify Payments payouts CSV',
      'Export Xero invoice list',
      'Pull bank statement from CommBank',
      'Side-by-side match each payout to invoice',
      'Investigate mismatches (refunds, fees)',
      'Update Xero where needed',
    ],
    pain_points: [
      '5-8 refund mismatches each week',
      '15-20 minutes per mismatch to track down',
      'No visibility of refunds James processed in Stripe',
    ],
    data_sources: ['Shopify Payments', 'Xero', 'Stripe', 'CommBank'],
    data_destinations: ['Xero reconciliation'],
    automation_score: 7.6,
    automation_feasibility: 'moderate',
    estimated_weekly_hours: 8,
    estimated_annual_cost: 28800,
    estimated_annual_savings: 24500,
    estimated_implementation_cost: 12000,
    automation_recommendation:
      'Native Shopify-Xero integration with refund webhook from Stripe. Auto-match payouts to invoices, flag exceptions for human review only.',
    mentioned_by: ['Priya Sharma', 'Sarah Chen', 'James Okonkwo'],
    confidence_score: 0.92,
    created_at: '2026-04-29T15:30:00.000Z',
  },
  {
    id: 'wf-4',
    audit_id: DEMO_AUDIT_ID,
    name: 'Weekly Sales Report Compilation',
    description:
      'Sarah exports CSVs from Shopify, Xero, and Instagram Shop, combines them in Google Sheets with formulas, formats a one-page summary for Marcus.',
    department: 'Operations',
    frequency: 'weekly',
    estimated_time_minutes: 240,
    tools_involved: ['Shopify', 'Xero', 'Instagram Shop', 'Google Sheets', 'Gmail'],
    people_involved: ['Sarah Chen'],
    manual_steps: [
      'Export Shopify orders CSV',
      'Export Xero wholesale invoices CSV',
      'Export Instagram Shop CSV',
      'Combine in Google Sheet',
      'Run breakdown formulas',
      'Format summary',
      'Email Marcus',
    ],
    pain_points: [
      '4 hours of work for a 5-minute read',
      'Source data formats change occasionally and break formulas',
      'No drill-down: Marcus has to ask Sarah follow-ups',
    ],
    data_sources: ['Shopify', 'Xero', 'Instagram Shop'],
    data_destinations: ['Google Sheets summary', 'Email to Marcus'],
    automation_score: 8.8,
    automation_feasibility: 'easy',
    estimated_weekly_hours: 4,
    estimated_annual_cost: 14400,
    estimated_annual_savings: 13000,
    estimated_implementation_cost: 4500,
    automation_recommendation:
      'Automated weekly report: scheduled job pulls data via APIs, generates formatted email. Pair with a live dashboard for drill-down without rebuilding.',
    mentioned_by: ['Sarah Chen'],
    confidence_score: 0.96,
    created_at: '2026-04-28T11:30:00.000Z',
  },
  {
    id: 'wf-5',
    audit_id: DEMO_AUDIT_ID,
    name: 'Inventory Tracking Spreadsheet Sync',
    description:
      'Tom updates inventory in a warehouse iPad spreadsheet after each shipment, then syncs to Shopify weekly. Sarah patches it ad-hoc when she has time.',
    department: 'Operations',
    frequency: 'daily',
    estimated_time_minutes: 25,
    tools_involved: ['Warehouse iPad spreadsheet', 'Shopify admin'],
    people_involved: ['Tom Bradley', 'Sarah Chen'],
    manual_steps: [
      'Tom logs shipments in spreadsheet',
      'Tom decrements stock counts manually',
      'Sarah copies counts to Shopify weekly',
      'Both rely on memory for low-stock alerts',
    ],
    pain_points: [
      'Stock counts drift from reality immediately',
      'Oversold items twice this month',
      'No reorder alerts — relies on Tom noticing',
      'Bus-factor risk: Tom is single source of truth',
    ],
    data_sources: ['Shipment logs', 'Tom\'s memory'],
    data_destinations: ['iPad spreadsheet', 'Shopify inventory'],
    automation_score: 7.2,
    automation_feasibility: 'moderate',
    estimated_weekly_hours: 3,
    estimated_annual_cost: 10800,
    estimated_annual_savings: 22000,
    estimated_implementation_cost: 11000,
    automation_recommendation:
      'Barcode scanner workflow on iPad: scan SKU at pack-out, decrement Shopify in real-time. Reorder thresholds trigger Slack alerts to Tom.',
    mentioned_by: ['Tom Bradley', 'Sarah Chen'],
    confidence_score: 0.88,
    created_at: '2026-04-28T16:00:00.000Z',
  },
  {
    id: 'wf-6',
    audit_id: DEMO_AUDIT_ID,
    name: 'Returns Tracking & Refund Coordination',
    description:
      'James logs returns in a private Google Sheet. Tom WhatsApps photos when goods arrive. James messages Priya to issue the refund in Stripe.',
    department: 'Customer Experience',
    frequency: 'daily',
    estimated_time_minutes: 12,
    tools_involved: ['Google Sheets (private)', 'WhatsApp', 'Stripe (via Priya)', 'Slack'],
    people_involved: ['James Okonkwo', 'Tom Bradley', 'Priya Sharma'],
    manual_steps: [
      'James starts return in private sheet',
      'Tom photographs returned goods on WhatsApp',
      'James updates row',
      'James messages Priya for refund',
      'Priya processes Stripe refund (delayed)',
      'James updates customer',
    ],
    pain_points: [
      'Single-person dependency on James',
      'Refund delays of 1-2 days while Priya is busy',
      'No audit trail visible to Priya without asking',
    ],
    data_sources: ['Customer emails', 'Tom WhatsApp photos'],
    data_destinations: ['Private Google Sheet', 'Stripe refund', 'Customer email'],
    automation_score: 6.8,
    automation_feasibility: 'moderate',
    estimated_weekly_hours: 5,
    estimated_annual_cost: 13000,
    estimated_annual_savings: 11000,
    estimated_implementation_cost: 7500,
    automation_recommendation:
      'Returns workflow on Shopify: customer-initiated portal, status updates auto-syncing to all parties, refund auto-issued on warehouse acknowledgement.',
    mentioned_by: ['James Okonkwo', 'Priya Sharma'],
    confidence_score: 0.85,
    created_at: '2026-04-29T16:00:00.000Z',
  },
  {
    id: 'wf-7',
    audit_id: DEMO_AUDIT_ID,
    name: 'End-of-Month P&L Compilation',
    description:
      'Priya combines data from Shopify, Xero, Stripe, and the bank statements into a master Google Sheet to produce P&L for Marcus and the BAS submission.',
    department: 'Finance',
    frequency: 'monthly',
    estimated_time_minutes: 1800,
    tools_involved: ['Shopify', 'Xero', 'Stripe', 'CommBank', 'Google Sheets'],
    people_involved: ['Priya Sharma'],
    manual_steps: [
      'Export 4 separate CSVs',
      'Copy-paste into master Google Sheet',
      'Run formulas and adjustments',
      'Reconcile differences',
      'Format P&L for Marcus',
      'Prepare BAS submission',
    ],
    pain_points: [
      '9pm finishes throughout end-of-month week',
      'Master sheet is 3 years old, fragile',
      'No drill-down — questions trigger CSV diving',
    ],
    data_sources: ['Shopify', 'Xero', 'Stripe', 'CommBank'],
    data_destinations: ['Master Google Sheet', 'P&L PDF for Marcus', 'BAS lodgement'],
    automation_score: 7.0,
    automation_feasibility: 'moderate',
    estimated_weekly_hours: 7.5,
    estimated_annual_cost: 27000,
    estimated_annual_savings: 21500,
    estimated_implementation_cost: 13000,
    automation_recommendation:
      'Replace master sheet with a finance dashboard fed by Xero + Shopify APIs. Pre-built P&L templates and BAS-ready exports.',
    mentioned_by: ['Priya Sharma'],
    confidence_score: 0.9,
    created_at: '2026-04-29T15:45:00.000Z',
  },
  {
    id: 'wf-8',
    audit_id: DEMO_AUDIT_ID,
    name: 'Subscription Issue Handling (Recharge)',
    description:
      'Customers email confused about subscription renewals. James investigates Recharge, refunds, pauses, or apologises.',
    department: 'Customer Experience',
    frequency: 'daily',
    estimated_time_minutes: 4,
    tools_involved: ['Front', 'Recharge', 'Shopify', 'Stripe'],
    people_involved: ['James Okonkwo'],
    manual_steps: [
      'Read complaint email',
      'Look up customer in Recharge',
      'Verify renewal date and last charge',
      'Decide on refund/pause/skip',
      'Action in Recharge',
      'Email customer apology and confirmation',
    ],
    pain_points: [
      'Renewal reminder emails go to spam',
      'Customers feel blindsided',
      'No proactive outreach before renewal',
    ],
    data_sources: ['Customer emails', 'Recharge subscription data'],
    data_destinations: ['Recharge', 'Customer email'],
    automation_score: 8.0,
    automation_feasibility: 'easy',
    estimated_weekly_hours: 4,
    estimated_annual_cost: 9600,
    estimated_annual_savings: 8200,
    estimated_implementation_cost: 5500,
    automation_recommendation:
      'Pre-renewal proactive outreach (SMS + email) 5 days out. Self-serve pause/skip portal. Automated retention offer for first-time pausers.',
    mentioned_by: ['James Okonkwo'],
    confidence_score: 0.86,
    created_at: '2026-04-29T16:30:00.000Z',
  },
  {
    id: 'wf-9',
    audit_id: DEMO_AUDIT_ID,
    name: 'Auspost Shipping Label Re-keying',
    description:
      'Sarah re-types customer shipping addresses from Shopify into the Australia Post portal because the existing integration only covers retail orders.',
    department: 'Operations',
    frequency: 'daily',
    estimated_time_minutes: 3,
    tools_involved: ['Shopify', 'Australia Post portal'],
    people_involved: ['Sarah Chen', 'Tom Bradley'],
    manual_steps: [
      'Pull wholesale order from Shopify',
      'Copy address block',
      'Open Auspost portal',
      'Paste address',
      'Generate label',
      'Print',
      'Attach to package',
    ],
    pain_points: [
      'Typos cause delivery failures (~1 per fortnight)',
      'Slow during peak season',
    ],
    data_sources: ['Shopify wholesale orders'],
    data_destinations: ['Auspost shipment'],
    automation_score: 9.4,
    automation_feasibility: 'easy',
    estimated_weekly_hours: 5,
    estimated_annual_cost: 12000,
    estimated_annual_savings: 11000,
    estimated_implementation_cost: 3000,
    automation_recommendation:
      'Configure Auspost-Shopify integration to cover wholesale orders. Auto-generate labels at order creation.',
    mentioned_by: ['Sarah Chen'],
    confidence_score: 0.94,
    created_at: '2026-04-28T17:00:00.000Z',
  },
  {
    id: 'wf-10',
    audit_id: DEMO_AUDIT_ID,
    name: 'Late Payment Chasing',
    description:
      'Sarah manually emails wholesale cafes whose invoices are overdue, because she owns the relationships.',
    department: 'Operations',
    frequency: 'weekly',
    estimated_time_minutes: 120,
    tools_involved: ['Xero', 'Gmail'],
    people_involved: ['Sarah Chen', 'Priya Sharma'],
    manual_steps: [
      'Priya flags overdue invoices',
      'Priya messages Sarah on Slack',
      'Sarah pulls list',
      'Sarah crafts personalised follow-up emails',
      'Sarah escalates if no response',
    ],
    pain_points: [
      'Slow handoff between Priya and Sarah',
      'No automated reminder layer',
      'Some cafes ride to 90 days before paying',
    ],
    data_sources: ['Xero invoices', 'Slack messages from Priya'],
    data_destinations: ['Cafe email inboxes'],
    automation_score: 8.2,
    automation_feasibility: 'easy',
    estimated_weekly_hours: 2,
    estimated_annual_cost: 6240,
    estimated_annual_savings: 5800,
    estimated_implementation_cost: 2500,
    automation_recommendation:
      'Tiered automated reminders in Xero (3, 7, 14 days overdue). Escalation alert to Sarah only at 14+ days for personal touch.',
    mentioned_by: ['Sarah Chen', 'Priya Sharma'],
    confidence_score: 0.91,
    created_at: '2026-04-28T17:30:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// Cross-team patterns surfaced by the analyzer
// ---------------------------------------------------------------------------

export const demoPatterns: Pattern[] = [
  {
    id: 'pat-1',
    audit_id: DEMO_AUDIT_ID,
    pattern_type: 'tool_gap',
    title: 'Spreadsheets bridging every disconnected system',
    description:
      'Sarah, James, Priya, and Tom each maintain a private Google Sheet that bridges a gap between two systems that should talk to each other. The collective spreadsheet maintenance burden is over 12 hours per week and creates four single points of failure.',
    mentioned_by: ['Sarah Chen', 'James Okonkwo', 'Priya Sharma', 'Tom Bradley'],
    severity: 'high',
    related_workflow_ids: ['wf-4', 'wf-5', 'wf-6', 'wf-7'],
    evidence:
      'Sarah: master tracking sheet for orders + weekly report sheet. James: private returns sheet. Priya: 3-year-old P&L master sheet. Tom: warehouse iPad inventory sheet. Each is a manual middleware between systems with APIs.',
    automation_opportunity:
      'Replace each spreadsheet bridge with a direct system-to-system integration or a shared internal app. Eliminates four points of failure simultaneously.',
    created_at: '2026-04-29T17:00:00.000Z',
  },
  {
    id: 'pat-2',
    audit_id: DEMO_AUDIT_ID,
    pattern_type: 'data_handoff',
    title: 'Stripe refunds invisible to Xero reconciliation',
    description:
      'James processes refunds in Stripe but Priya only sees them on Monday reconciliation. This creates 5-8 mismatches every week, each requiring 15-20 minutes to resolve.',
    mentioned_by: ['James Okonkwo', 'Priya Sharma'],
    severity: 'high',
    related_workflow_ids: ['wf-3', 'wf-6'],
    evidence:
      'Priya: "Refunds throw it off the most. James will refund a customer in Stripe and I won\'t see it on the Xero side until I do the reconciliation." James: "We\'ve talked about giving me Stripe access to refund directly but Priya wants the audit trail in Xero so we haven\'t done it."',
    automation_opportunity:
      'Stripe → Xero webhook with structured reason codes. Refunds appear in Xero in real-time with full audit trail, removing the reconciliation hunt entirely.',
    created_at: '2026-04-29T17:05:00.000Z',
  },
  {
    id: 'pat-3',
    audit_id: DEMO_AUDIT_ID,
    pattern_type: 'shared_pain_point',
    title: 'Manual data movement between Shopify and other systems',
    description:
      'Three of four interviewees independently described copy-pasting between Shopify and another tool — Auspost, Xero, or a spreadsheet. The team has built informal personal workarounds because Shopify is the system of record but disconnected from the rest of the stack.',
    mentioned_by: ['Sarah Chen', 'Priya Sharma', 'Tom Bradley'],
    severity: 'high',
    related_workflow_ids: ['wf-1', 'wf-3', 'wf-5', 'wf-9'],
    evidence:
      'Sarah: "I feel like a human copy-paste machine." Priya: "I sit down with three browser tabs and a calculator." Tom: "By the time I sync to Shopify it\'s already wrong."',
    automation_opportunity:
      'A unified data layer over Shopify (via APIs) that owns the canonical state. Other systems read from and write to it rather than each person copying between tools.',
    created_at: '2026-04-29T17:10:00.000Z',
  },
  {
    id: 'pat-4',
    audit_id: DEMO_AUDIT_ID,
    pattern_type: 'communication_bottleneck',
    title: 'Cross-functional dependencies routed through Slack DMs',
    description:
      'Refund coordination, late-payment chasing, and inventory questions all flow through one-to-one Slack messages or WhatsApps. Each message inserts a wait of 30 minutes to 2 hours into a workflow, multiplied by every person involved.',
    mentioned_by: ['Sarah Chen', 'James Okonkwo', 'Priya Sharma', 'Tom Bradley'],
    severity: 'medium',
    related_workflow_ids: ['wf-6', 'wf-10', 'wf-5'],
    evidence:
      'James: "Priya replies maybe an hour later, by which time the customer has emailed me again." Sarah: "Priya messages Sarah on Slack, Sarah pulls list."',
    automation_opportunity:
      'Replace ad-hoc DMs with shared work queues (refund queue, overdue invoice queue, low-stock queue) that any of the team can action without a synchronous handoff.',
    created_at: '2026-04-29T17:15:00.000Z',
  },
  {
    id: 'pat-5',
    audit_id: DEMO_AUDIT_ID,
    pattern_type: 'duplicate_effort',
    title: 'Inventory counted twice, invariably wrong',
    description:
      'Tom keeps a warehouse spreadsheet, Sarah patches Shopify from it, and the two are never in sync. The team is double-counting inventory while still being inaccurate enough to oversell.',
    mentioned_by: ['Sarah Chen', 'Tom Bradley'],
    severity: 'high',
    related_workflow_ids: ['wf-5'],
    evidence:
      'Sarah: "Shopify\'s stock count is always wrong because Tom updates inventory in his own spreadsheet first." Tom: "By that time it\'s already wrong because we\'ve kept selling."',
    automation_opportunity:
      'Single source of truth: barcode scanning at pack-out updates Shopify in real-time. Eliminates the spreadsheet entirely and removes the cross-person sync.',
    created_at: '2026-04-29T17:20:00.000Z',
  },
  {
    id: 'pat-6',
    audit_id: DEMO_AUDIT_ID,
    pattern_type: 'tool_gap',
    title: 'Customer feedback intelligence dies in James\'s inbox',
    description:
      'James sees patterns in customer complaints (e.g., subscription renewals going to spam, leaking new bag design) but no system captures them. Insight that should reach product, marketing, and ops is lost in 60+ daily emails.',
    mentioned_by: ['James Okonkwo'],
    severity: 'medium',
    related_workflow_ids: ['wf-2', 'wf-8'],
    evidence:
      'James: "Last month a bunch of subscribers complained the new bag design leaks. I told Marcus on Slack but never compiled the data."',
    automation_opportunity:
      'AI agent that reads inbound customer messages, classifies themes, and posts a weekly digest to a #customer-voice Slack channel. Captures insight automatically.',
    created_at: '2026-04-29T17:25:00.000Z',
  },
];

// ---------------------------------------------------------------------------
// Final compiled report
// ---------------------------------------------------------------------------

export const demoReport: AuditReport = {
  id: 'rep-1',
  audit_id: DEMO_AUDIT_ID,
  executive_summary: `Freshly Pressed has built a thriving direct-to-consumer and wholesale coffee business that has tripled in 12 months. That growth has revealed a structural pattern: the operations team has stitched together a fast-moving company with manual processes, private spreadsheets, and informal handoffs. They are not lazy or inefficient — they are heroic. But the growth math no longer works without intervention.

This audit identified ${10} automatable workflows and ${6} cross-team patterns. Together they represent approximately ${68} hours per week of manual work that can be removed from the team's plate, worth roughly $${178000} in annual savings against an estimated $${73000} of implementation investment. Net first-year ROI: 144%.

The single highest-impact intervention is wholesale order automation: Sarah currently spends 14 hours per week copy-pasting orders from email into Shopify. A wholesale customer portal (8K to build, 30 days) would return three full days of her week, eliminate weekly pricing errors, and remove the wholesale bottleneck on growth.

The second-highest impact is the customer-service AI auto-reply layer for James: 70% of his inbound volume is order-status queries that an LLM can answer with full accuracy from the Shopify and Auspost APIs. This is a quick win, technically straightforward, and converts James's role from reactive triage to proactive customer experience work.

The team's most strategic risk is bus-factor: every interviewee is the single source of truth for a critical workflow. James's returns spreadsheet, Tom's inventory memory, Priya's master P&L sheet, and Sarah's wholesale relationships are all undocumented private knowledge. Automation here is not just efficiency — it is operational continuity.`,
  total_estimated_weekly_hours: 67.0,
  total_estimated_annual_savings: 177860,
  total_workflows_identified: 10,
  total_patterns_detected: 6,
  top_recommendations: [
    {
      workflow_id: 'wf-2',
      title: 'AI auto-reply layer for customer order status emails',
      description:
        '70% of James\'s inbound volume is "where is my order?". An AI agent in Front can answer these instantly using Shopify and Auspost APIs.',
      current_process:
        'James reads each email, looks up the order in Shopify, copies tracking, and sends a templated reply. ~90 seconds per email, 60 emails per day.',
      proposed_automation:
        'AI agent triages and auto-replies for high-confidence order-status queries. Drafts replies for nuanced cases. James reviews and sends.',
      weekly_hours_saved: 12.5,
      annual_savings: 28100,
      implementation_difficulty: 'easy',
      roi_percentage: 368,
    },
    {
      workflow_id: 'wf-1',
      title: 'Wholesale customer portal',
      description:
        'Cafes order through a portal with their pricing tier baked in. Orders flow into Shopify automatically.',
      current_process:
        'Sarah reads cafe emails, manually creates Shopify draft orders with wholesale pricing, often mis-clicks retail variants. 14 hours per week.',
      proposed_automation:
        'Self-serve cafe portal with saved pricing, auto-pushes to Shopify, AI agent parses legacy email orders.',
      weekly_hours_saved: 14,
      annual_savings: 32760,
      implementation_difficulty: 'easy',
      roi_percentage: 309,
    },
    {
      workflow_id: 'wf-9',
      title: 'Auspost label automation for wholesale orders',
      description:
        'Configure Auspost integration to cover wholesale orders so labels generate automatically.',
      current_process:
        'Sarah re-types every wholesale shipping address into the Auspost portal because the existing integration only covers retail.',
      proposed_automation:
        'Auspost-Shopify integration extended to wholesale orders. Labels auto-generate at order creation.',
      weekly_hours_saved: 5,
      annual_savings: 11000,
      implementation_difficulty: 'easy',
      roi_percentage: 267,
    },
    {
      workflow_id: 'wf-3',
      title: 'Stripe-Xero refund webhook',
      description:
        'Refunds in Stripe push to Xero immediately, removing weekly reconciliation mismatches.',
      current_process:
        'James refunds in Stripe. Priya finds the mismatches Monday and spends 15-20 min per case tracking each one down. 5-8 mismatches weekly.',
      proposed_automation:
        'Webhook from Stripe to Xero with structured reason codes. Real-time visibility, no Monday hunt.',
      weekly_hours_saved: 4.5,
      annual_savings: 14000,
      implementation_difficulty: 'easy',
      roi_percentage: 250,
    },
    {
      workflow_id: 'wf-5',
      title: 'Real-time inventory via barcode scanning',
      description:
        'Barcode scanner workflow at pack-out updates Shopify inventory in real-time, eliminating overselling.',
      current_process:
        'Tom maintains warehouse spreadsheet, Sarah syncs to Shopify weekly. Counts always wrong, oversold twice this month.',
      proposed_automation:
        'Barcode scan at pack-out decrements Shopify immediately. Reorder thresholds trigger Slack alerts.',
      weekly_hours_saved: 3,
      annual_savings: 22000,
      implementation_difficulty: 'moderate',
      roi_percentage: 100,
    },
  ],
  implementation_roadmap: [
    {
      phase: 1,
      title: 'Quick Wins',
      timeline: 'Week 1-4',
      description:
        'High-ROI, low-complexity automations that recover the most operational hours fastest. Each can be live within 30 days using existing APIs.',
      workflow_ids: ['wf-2', 'wf-1', 'wf-9', 'wf-10'],
      estimated_hours_saved_weekly: 33.5,
      estimated_annual_savings: 77660,
    },
    {
      phase: 2,
      title: 'Core Improvements',
      timeline: 'Month 2-3',
      description:
        'Moderate-complexity automations that address the highest-severity patterns: spreadsheet bridges and cross-team handoffs. Requires careful integration work but delivers compounding value.',
      workflow_ids: ['wf-3', 'wf-5', 'wf-6', 'wf-8'],
      estimated_hours_saved_weekly: 21,
      estimated_annual_savings: 65300,
    },
    {
      phase: 3,
      title: 'Strategic Transformation',
      timeline: 'Month 4-6',
      description:
        'Foundational changes that pay back over a longer horizon: end-of-month finance dashboard, customer-feedback intelligence layer, and consolidated operations data layer.',
      workflow_ids: ['wf-4', 'wf-7'],
      estimated_hours_saved_weekly: 11.5,
      estimated_annual_savings: 34900,
    },
  ],
  systemic_themes: [
    'Heavy reliance on private spreadsheets as middleware between disconnected systems',
    'Single-person dependencies create operational continuity risk across every function',
    'Synchronous Slack/WhatsApp DMs replacing structured cross-team workflows',
    'Shopify is the system of record but no system reads from it as canonical',
    'Customer intelligence is generated daily but never captured anywhere',
  ],
  full_report_json: {},
  created_at: '2026-05-01T18:00:00.000Z',
};

// ---------------------------------------------------------------------------
// In-memory demo store (fallback when Supabase is not configured)
// ---------------------------------------------------------------------------

export interface DemoStore {
  audit: Audit;
  team_members: TeamMember[];
  messages: Record<string, InterviewMessage[]>; // keyed by team_member_id
  workflows: Workflow[];
  patterns: Pattern[];
  report: AuditReport;
}

export function buildDemoStore(): DemoStore {
  return {
    audit: { ...demoAudit },
    team_members: demoTeamMembers.map((m) => ({ ...m })),
    messages: {
      [DEMO_MEMBER_SARAH]: sarahMessages.map((m) => ({ ...m })),
      [DEMO_MEMBER_JAMES]: jamesMessages.map((m) => ({ ...m })),
      [DEMO_MEMBER_PRIYA]: priyaMessages.map((m) => ({ ...m })),
      [DEMO_MEMBER_TOM]: [...tomMessages],
    },
    workflows: demoWorkflows.map((w) => ({ ...w })),
    patterns: demoPatterns.map((p) => ({ ...p })),
    report: { ...demoReport },
  };
}
