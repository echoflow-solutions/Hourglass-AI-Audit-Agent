import { notFound } from 'next/navigation';
import { AuditNav } from '@/components/audit/AuditNav';
import { ChatInterface } from '@/components/interview/ChatInterface';
import { InterviewStatus } from '@/components/interview/InterviewStatus';
import {
  getAudit,
  getMessages,
  getTeamMember,
} from '@/lib/store';
import { summariseInterviewClientSide } from '@/lib/interview-engine';
import { DEMO_MEMBER_TOM, tomAutoResponses } from '@/data/demo-data';

export const dynamic = 'force-dynamic';

interface InterviewPageProps {
  params: Promise<{ auditId: string; memberId: string }>;
}

export default async function InterviewPage({ params }: InterviewPageProps) {
  const { auditId, memberId } = await params;

  const [audit, member, messages] = await Promise.all([
    getAudit(auditId),
    getTeamMember(memberId),
    getMessages(memberId),
  ]);

  if (!audit) {
    notFound();
  }
  if (!member || member.audit_id !== audit.id) {
    notFound();
  }

  const showAutoResponses =
    member.id === DEMO_MEMBER_TOM && member.interview_status !== 'completed';

  // Server-rendered initial sidebar snapshot. The client hydrates and updates
  // it from each API response.
  const summary = summariseInterviewClientSide(messages);

  return (
    <div className="min-h-screen crosshatch-bg">
      <AuditNav
        auditId={audit.id}
        companyName={audit.company_name}
        status={audit.status}
        currentSection="dashboard"
      />
      <main className="container-content py-6 md:py-10">
        <div className="mb-6 md:mb-8 flex flex-col gap-1.5">
          <span className="eyebrow">Live interview</span>
          <h1 className="font-serif text-[32px] md:text-[40px] leading-tight text-hourglass-black">
            Interview with {member.name}
          </h1>
          <p className="text-[14.5px] text-hourglass-muted max-w-prose">
            The audit agent is conducting a one-on-one interview with{' '}
            {member.name.split(' ')[0]} about how their day-to-day work flows. Insights are
            extracted live and folded into the audit report.
          </p>
        </div>

        <ChatInterface
          audit={audit}
          member={member}
          initialMessages={messages}
          autoResponses={showAutoResponses ? tomAutoResponses : undefined}
        />

        {/* Mobile: sidebar lives below the chat */}
        <div className="lg:hidden mt-6">
          <InterviewStatus
            member={member}
            exchangeCount={summary.exchange_count}
            topicsCovered={summary.topics_covered}
            extracted={null}
            isClosing={member.interview_status === 'completed'}
            startedAt={member.interview_started_at}
          />
        </div>
      </main>
    </div>
  );
}
