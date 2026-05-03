import { Quote } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getInitials } from '@/lib/utils';
import type { AuditWithMembers, TeamMemberWithStats } from '@/types';

export interface TeamInterviewSummaryProps {
  audit: AuditWithMembers;
  members: TeamMemberWithStats[];
}

interface MemberInsight {
  themes: string[];
  pullQuote: string | null;
}

const KNOWN_INSIGHTS: Record<string, MemberInsight> = {
  'Sarah Chen': {
    themes: [
      'Wholesale order entry from email to Shopify (~14 hrs/week)',
      'Weekly sales report compilation across 3 CSVs',
      'Auspost label re-keying and inventory mismatches with Tom',
    ],
    pullQuote:
      'I feel like a human copy-paste machine, honestly. Three days a week saved would be transformational.',
  },
  'James Okonkwo': {
    themes: [
      '60-80 inbound contacts daily, 70% repetitive order-status queries',
      'Returns trapped in a private spreadsheet (single point of failure)',
      'Refund handoffs to Priya creating customer-facing delays',
    ],
    pullQuote:
      'If I got 60% of the volume off my plate I could actually do proactive customer experience work.',
  },
  'Priya Sharma': {
    themes: [
      'Monday reconciliation day across Shopify, Xero, and CommBank',
      'Stripe refunds invisible until weekly reconciliation',
      'End-of-month P&L compilation pushes 9pm finishes',
    ],
    pullQuote:
      'End of month is a nightmare week for me. I dread it.',
  },
  'Tom Bradley': {
    themes: [
      '80-100 orders picked and packed per day with manual Auspost labels',
      'Inventory updated in iPad spreadsheet, syncs to Shopify weekly',
      'No reorder alerts: Tom\'s memory is the inventory system',
    ],
    pullQuote:
      'Right now my brain is the inventory system and that doesn\'t scale.',
  },
};

function buildFallbackInsight(member: TeamMemberWithStats): MemberInsight {
  const themes: string[] = [];
  if (member.workflows_identified > 0) {
    themes.push(`${member.workflows_identified} workflow${member.workflows_identified === 1 ? '' : 's'} attributed`);
  }
  if (member.message_count > 0) {
    themes.push(`${member.message_count} interview message${member.message_count === 1 ? '' : 's'} captured`);
  }
  if (member.role) themes.push(member.role);

  return {
    themes: themes.length ? themes : ['Interview pending or not yet analysed'],
    pullQuote: member.primary_pain_point,
  };
}

function getInsight(member: TeamMemberWithStats): MemberInsight {
  return KNOWN_INSIGHTS[member.name] ?? buildFallbackInsight(member);
}

export function TeamInterviewSummary({ members }: TeamInterviewSummaryProps) {
  const completedCount = members.filter((m) => m.interview_status === 'completed').length;

  return (
    <section className="container-content py-12 md:py-20">
      <div className="max-w-3xl mb-10">
        <div className="eyebrow mb-5">Team Interviews</div>
        <h2 className="font-serif text-display-md text-hourglass-black leading-tight">
          {countLabel(members.length, completedCount)}
        </h2>
        <p className="mt-4 text-[16px] text-hourglass-body leading-relaxed max-w-prose">
          Each team member walked the agent through a typical week. Themes below were synthesised
          from their own words; quotes are unedited.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((member) => {
          const insight = getInsight(member);
          const initials = getInitials(member.name);
          const completed = member.interview_status === 'completed';
          return (
            <Card key={member.id}>
              <CardBody className="p-6 md:p-7">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 h-12 w-12 rounded-full bg-hourglass-green-light text-hourglass-green flex items-center justify-center font-medium text-[15px] tracking-wide">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-[24px] leading-tight text-hourglass-black">
                          {member.name}
                        </h3>
                        <p className="text-[13px] text-hourglass-muted mt-0.5">
                          {member.role}
                          {member.department ? (
                            <>
                              <span className="mx-1.5 text-hourglass-border">&middot;</span>
                              {member.department}
                            </>
                          ) : null}
                        </p>
                      </div>
                      <Badge tone={completed ? 'green' : 'gray'} size="sm">
                        {completed ? 'Completed' : member.interview_status === 'in_progress' ? 'In progress' : 'Pending'}
                      </Badge>
                    </div>

                    <ul className="mt-5 space-y-2">
                      {insight.themes.map((theme, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-[14px] text-hourglass-body leading-relaxed"
                        >
                          <span className="mt-2 inline-block h-1 w-1 rounded-full bg-hourglass-green flex-shrink-0" />
                          <span>{theme}</span>
                        </li>
                      ))}
                    </ul>

                    {insight.pullQuote ? (
                      <blockquote className="mt-5 border-l-2 border-hourglass-green pl-4 py-1">
                        <Quote className="h-3.5 w-3.5 text-hourglass-green/70 mb-1" strokeWidth={2} />
                        <p className="font-serif italic text-[15px] text-hourglass-black leading-snug">
                          &ldquo;{insight.pullQuote}&rdquo;
                        </p>
                      </blockquote>
                    ) : null}
                  </div>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

function countLabel(total: number, completed: number): string {
  if (total === 0) return 'No interviews yet.';
  if (total === 1) return 'One conversation. One picture.';
  if (total === completed) return `${spellOutSmall(total)} conversations. One picture.`;
  return `${spellOutSmall(total)} interviews. ${completed} complete.`;
}

function spellOutSmall(n: number): string {
  const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  return words[n] ?? String(n);
}
