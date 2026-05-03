'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';

const INDUSTRIES = [
  'E-commerce / Retail',
  'Healthcare',
  'Professional Services',
  'SaaS / Technology',
  'Manufacturing',
  'Hospitality',
  'Education',
  'Construction',
  'Other',
];

const TEAM_SIZES: Array<{ value: string; label: string }> = [
  { value: '1-5', label: '1 to 5 people' },
  { value: '6-20', label: '6 to 20 people' },
  { value: '21-50', label: '21 to 50 people' },
  { value: '50+', label: '50+ people' },
];

interface MemberDraft {
  name: string;
  role: string;
  department: string;
}

const MIN_MEMBERS = 2;
const MAX_MEMBERS = 10;

function emptyMember(): MemberDraft {
  return { name: '', role: '', department: '' };
}

export function NewAuditForm() {
  const router = useRouter();

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [teamSize, setTeamSize] = useState('');
  const [members, setMembers] = useState<MemberDraft[]>(
    () => [emptyMember(), emptyMember(), emptyMember()]
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filledMembers = members.filter(
    (m) => m.name.trim() && m.role.trim()
  );

  const canSubmit =
    companyName.trim().length > 1 &&
    industry &&
    companyDescription.trim().length > 5 &&
    teamSize &&
    filledMembers.length >= MIN_MEMBERS;

  const updateMember = (idx: number, patch: Partial<MemberDraft>) => {
    setMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, ...patch } : m))
    );
  };

  const addMember = () => {
    if (members.length >= MAX_MEMBERS) return;
    setMembers((prev) => [...prev, emptyMember()]);
  };

  const removeMember = (idx: number) => {
    if (members.length <= 1) return;
    setMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/audit/create', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName.trim(),
          company_description: companyDescription.trim(),
          industry,
          team_size: teamSize,
          team_members: filledMembers.map((m) => ({
            name: m.name.trim(),
            role: m.role.trim(),
            department: m.department.trim() || undefined,
          })),
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.audit) {
        throw new Error(payload.error ?? `Request failed (${response.status})`);
      }

      router.push(`/audit/${payload.audit.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong creating the audit.');
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-12">
      {/* Back link */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-[13px] text-hourglass-muted hover:text-hourglass-black transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
        Back to home
      </Link>

      {/* Header */}
      <div>
        <p className="eyebrow">New audit</p>
        <h1 className="mt-5 font-display text-[42px] md:text-[56px] font-extrabold leading-[1.02] tracking-[-0.034em] text-hourglass-black">
          Set up your audit.
        </h1>
        <p className="mt-5 max-w-prose text-[17px] leading-relaxed text-hourglass-body">
          Tell us about the company and the team you would like the agent to
          interview. The agent will reach out to each person, conduct a
          conversational interview, and surface patterns across the team.
        </p>
      </div>

      {/* Company section */}
      <section className="space-y-6">
        <SectionHeader
          icon={<Building2 className="h-3.5 w-3.5" strokeWidth={2.2} />}
          title="Company details"
          step="1"
        />

        <Card>
          <CardBody className="space-y-6 px-6 py-7 md:px-8 md:py-8">
            <Field
              label="Company name"
              htmlFor="company-name"
              required
            >
              <input
                id="company-name"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Freshly Pressed"
                required
                maxLength={120}
                className={inputClass}
              />
            </Field>

            <div className="grid gap-6 md:grid-cols-2">
              <Field label="Industry" htmlFor="industry" required>
                <select
                  id="industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  required
                  className={selectClass}
                >
                  <option value="" disabled>Select an industry</option>
                  {INDUSTRIES.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </Field>

              <Field label="Team size" htmlFor="team-size" required>
                <select
                  id="team-size"
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value)}
                  required
                  className={selectClass}
                >
                  <option value="" disabled>Select a team size</option>
                  {TEAM_SIZES.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field
              label="Company description"
              htmlFor="company-description"
              required
              hint="Briefly describe what the company does, its growth stage, and any known operational challenges."
            >
              <textarea
                id="company-description"
                value={companyDescription}
                onChange={(e) => setCompanyDescription(e.target.value)}
                placeholder="e.g. Melbourne specialty coffee roastery selling direct-to-consumer online and wholesale to cafes. 300% YoY growth has the operations team drowning in manual work."
                required
                rows={4}
                maxLength={1000}
                className={`${inputClass} min-h-[120px] resize-y leading-relaxed`}
              />
            </Field>
          </CardBody>
        </Card>
      </section>

      {/* Team members section */}
      <section className="space-y-6">
        <SectionHeader
          icon={<Users className="h-3.5 w-3.5" strokeWidth={2.2} />}
          title="Team members to interview"
          step="2"
          description={`Add ${MIN_MEMBERS} to ${MAX_MEMBERS} people. The agent will conduct one conversation with each.`}
          counter={`${filledMembers.length} ready · ${members.length} ${members.length === 1 ? 'row' : 'rows'}`}
        />

        <Card>
          <CardBody className="space-y-3 px-4 py-5 md:px-6 md:py-6">
            {members.map((member, idx) => (
              <MemberRow
                key={idx}
                index={idx}
                member={member}
                canRemove={members.length > 1}
                onChange={(patch) => updateMember(idx, patch)}
                onRemove={() => removeMember(idx)}
              />
            ))}

            {members.length < MAX_MEMBERS ? (
              <button
                type="button"
                onClick={addMember}
                className="group flex w-full items-center justify-center gap-2 rounded-card border border-dashed border-hourglass-border-soft px-4 py-4 text-[13px] font-medium text-hourglass-muted transition-all duration-200 hover:border-hourglass-green/40 hover:bg-hourglass-green-light/30 hover:text-hourglass-green"
              >
                <Plus className="h-4 w-4" strokeWidth={2.4} />
                Add team member
                <span className="font-mono text-[11px] text-hourglass-muted/70 group-hover:text-hourglass-green/70">
                  ({MAX_MEMBERS - members.length} more)
                </span>
              </button>
            ) : (
              <p className="text-center text-[12px] text-hourglass-muted">
                Maximum of {MAX_MEMBERS} team members reached
              </p>
            )}
          </CardBody>
        </Card>
      </section>

      {/* Submit row */}
      <div className="flex flex-col gap-4 border-t border-hourglass-border-soft pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-hourglass-muted">
          {filledMembers.length < MIN_MEMBERS
            ? `Add at least ${MIN_MEMBERS - filledMembers.length} more team ${
                MIN_MEMBERS - filledMembers.length === 1 ? 'member' : 'members'
              } to continue`
            : !canSubmit
              ? 'Fill in the required fields to continue'
              : `Ready to interview ${filledMembers.length} team ${
                  filledMembers.length === 1 ? 'member' : 'members'
                }`}
        </p>

        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="secondary" size="lg" type="button">
              Cancel
            </Button>
          </Link>
          <Button
            size="lg"
            type="submit"
            disabled={!canSubmit || submitting}
            loading={submitting}
            showArrow={!submitting}
          >
            {submitting ? 'Creating audit' : 'Create Audit & Begin'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-card border border-red-100 bg-red-50/60 px-4 py-3.5">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" strokeWidth={2.2} />
          <div className="text-[13px] leading-relaxed text-red-800">
            <p className="font-medium">Could not create the audit</p>
            <p className="mt-0.5 text-red-700/85">{error}</p>
          </div>
        </div>
      )}
    </form>
  );
}

/* --------------------------------------------------------------------- */

const inputClass =
  'w-full rounded-lg border border-hourglass-border bg-white px-4 py-2.5 text-[14px] text-hourglass-black placeholder:text-hourglass-muted/70 transition-colors duration-150 focus:border-hourglass-green/50 focus:outline-none focus:ring-2 focus:ring-hourglass-green/20';

const selectClass = `${inputClass} appearance-none bg-no-repeat pr-10`;

function Field({
  label,
  htmlFor,
  required,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-1.5 text-[12.5px] font-medium uppercase tracking-[0.08em] text-hourglass-body"
      >
        {label}
        {required && (
          <span className="text-hourglass-green" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p className="text-[12px] leading-relaxed text-hourglass-muted">{hint}</p>
      )}
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  step,
  description,
  counter,
}: {
  icon: React.ReactNode;
  title: string;
  step: string;
  description?: string;
  counter?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-hourglass-green-light text-hourglass-green">
          {icon}
        </span>
        <div className="space-y-1">
          <p className="text-eyebrow uppercase text-hourglass-muted">
            Step {step}
          </p>
          <h2 className="font-display text-[22px] font-semibold tracking-tight text-hourglass-black">
            {title}
          </h2>
          {description && (
            <p className="max-w-prose text-[13.5px] leading-relaxed text-hourglass-muted">
              {description}
            </p>
          )}
        </div>
      </div>
      {counter && (
        <span className="hidden font-mono text-[11px] uppercase tracking-wider text-hourglass-muted sm:inline">
          {counter}
        </span>
      )}
    </div>
  );
}

interface MemberRowProps {
  index: number;
  member: MemberDraft;
  canRemove: boolean;
  onChange: (patch: Partial<MemberDraft>) => void;
  onRemove: () => void;
}

function MemberRow({
  index,
  member,
  canRemove,
  onChange,
  onRemove,
}: MemberRowProps) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-card border border-hourglass-border-soft bg-white px-3 py-3 md:grid-cols-[44px_1fr_1fr_1fr_44px] md:items-center md:gap-3">
      {/* Number index */}
      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-hourglass-bg font-mono text-[12px] font-medium text-hourglass-muted md:h-9 md:w-9">
        {index + 1}
      </div>

      <input
        type="text"
        value={member.name}
        onChange={(e) => onChange({ name: e.target.value })}
        placeholder="Full name"
        maxLength={120}
        className={`${inputClass} py-2 text-[13.5px]`}
        aria-label={`Team member ${index + 1} name`}
      />
      <input
        type="text"
        value={member.role}
        onChange={(e) => onChange({ role: e.target.value })}
        placeholder="Role / title"
        maxLength={120}
        className={`${inputClass} py-2 text-[13.5px]`}
        aria-label={`Team member ${index + 1} role`}
      />
      <input
        type="text"
        value={member.department}
        onChange={(e) => onChange({ department: e.target.value })}
        placeholder="Department (optional)"
        maxLength={120}
        className={`${inputClass} py-2 text-[13.5px]`}
        aria-label={`Team member ${index + 1} department`}
      />

      <button
        type="button"
        onClick={onRemove}
        disabled={!canRemove}
        aria-label={`Remove team member ${index + 1}`}
        className="flex h-9 w-9 items-center justify-center rounded-md text-hourglass-muted transition-colors duration-150 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-hourglass-muted"
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={2.2} />
      </button>
    </div>
  );
}
