/**
 * Generate a polished, branded PDF version of the audit report.
 *
 * Built with @react-pdf/renderer so the output is true PDF (vector text,
 * proper page sizing, embeddable fonts) rather than a raster snapshot.
 *
 * Lazy-loaded from ReportHeader.tsx — react-pdf adds ~750KB to the bundle
 * which we never ship to the landing page, only to users who click
 * "Save as PDF" on a report.
 */

import {
  Document,
  Page,
  Path,
  pdf,
  StyleSheet,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer';
import {
  formatCurrency,
  formatHours,
  frequencyLabel,
} from './utils';
import type {
  AuditReport,
  AuditWithMembers,
  TeamMember,
  Workflow,
  Pattern,
  RoadmapPhase,
  TopRecommendation,
} from '@/types';
import type { ReactElement } from 'react';

// ---------------------------------------------------------------------------
// Brand tokens — kept in sync with tailwind.config.ts / globals.css
// ---------------------------------------------------------------------------

const COLORS = {
  green: '#3D9B7F',
  greenDark: '#2F7A63',
  greenLight: '#F0FAF6',
  greenBorder: '#C8E6D9',
  black: '#1A1A1A',
  body: '#4A4A4A',
  muted: '#6B7280',
  bg: '#FAFAFA',
  bgWarm: '#F8F8F6',
  card: '#FFFFFF',
  border: '#E5E5E5',
  borderSoft: '#EFEFEF',
  amber: '#D97706',
  amberLight: '#FEF3C7',
  red: '#DC2626',
  redLight: '#FEE2E2',
  purple: '#7C3AED',
  purpleLight: '#EDE9FE',
};

// Use the built-in Helvetica family — ships with @react-pdf/renderer, has
// no network dependency, and produces clean professional PDFs. We tried
// pulling Plus Jakarta Sans from Google Fonts but those CDN URLs are
// version-stamped and disappear, breaking the export.
const FONT_FAMILY = 'Helvetica';
const FONT_BOLD = 'Helvetica-Bold';

/**
 * Brand mark — a stylised hourglass icon, drawn as inline SVG so it scales
 * crisply at any size and doesn't depend on an external image asset.
 * Sits inside the green logo tile on the cover and every page header.
 */
function BrandHourglass({
  size = 16,
  color = '#FFFFFF',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
    >
      <Path
        d="M5 22h14M5 2h14"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

// ---------------------------------------------------------------------------
// Stylesheet
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  // Page chrome
  page: {
    paddingTop: 64,
    paddingBottom: 56,
    paddingHorizontal: 48,
    backgroundColor: '#FFFFFF',
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    color: COLORS.body,
    lineHeight: 1.5,
  },
  cover: {
    paddingTop: 0,
    paddingBottom: 0,
    paddingHorizontal: 0,
    backgroundColor: '#FFFFFF',
  },

  // Header strip (every non-cover page)
  pageHeader: {
    position: 'absolute',
    top: 24,
    left: 48,
    right: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.borderSoft,
    fontSize: 8,
    color: COLORS.muted,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogoTile: {
    width: 14,
    height: 14,
    backgroundColor: COLORS.green,
    borderRadius: 3,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBrand: {
    fontSize: 9,
    fontWeight: 700,
    color: COLORS.black,
    letterSpacing: 0.4,
  },
  headerSep: {
    fontSize: 9,
    color: COLORS.muted,
    marginHorizontal: 6,
  },
  headerCompany: {
    fontSize: 9,
    color: COLORS.muted,
  },

  // Footer (every page)
  pageFooter: {
    position: 'absolute',
    bottom: 24,
    left: 48,
    right: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: 8,
    color: COLORS.muted,
  },
  footerNote: {
    fontSize: 7.5,
    color: COLORS.muted,
    maxWidth: 360,
    lineHeight: 1.4,
  },
  footerPage: {
    fontSize: 8,
    color: COLORS.muted,
    fontWeight: 400,
  },

  // Eyebrow / section labels
  eyebrow: {
    fontSize: 8.5,
    color: COLORS.green,
    letterSpacing: 1.6,
    fontWeight: 700,
    textTransform: 'uppercase',
    marginBottom: 8,
  },

  // Headings
  h1: {
    fontSize: 30,
    fontWeight: 700,
    color: COLORS.black,
    letterSpacing: -0.6,
    lineHeight: 1.1,
    marginBottom: 6,
  },
  h2: {
    fontSize: 22,
    fontWeight: 700,
    color: COLORS.black,
    letterSpacing: -0.4,
    lineHeight: 1.15,
    marginBottom: 8,
  },
  h3: {
    fontSize: 14,
    fontWeight: 700,
    color: COLORS.black,
    letterSpacing: -0.2,
    lineHeight: 1.2,
    marginBottom: 6,
  },
  h4: {
    fontSize: 11,
    fontWeight: 700,
    color: COLORS.black,
    marginBottom: 4,
  },

  // Body
  body: {
    fontSize: 10,
    color: COLORS.body,
    lineHeight: 1.55,
    marginBottom: 10,
  },
  bodySmall: {
    fontSize: 9,
    color: COLORS.body,
    lineHeight: 1.5,
  },
  muted: {
    fontSize: 9,
    color: COLORS.muted,
  },
  metaRow: {
    fontSize: 10,
    color: COLORS.muted,
    marginBottom: 4,
  },

  // Cards
  card: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    backgroundColor: COLORS.card,
  },
  cardGreen: {
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    backgroundColor: COLORS.greenLight,
  },

  // Tile grid for headline numbers
  tileRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  tile: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: COLORS.bgWarm,
  },
  tileGreen: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: COLORS.greenLight,
  },
  tileLabel: {
    fontSize: 8,
    color: COLORS.muted,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontWeight: 700,
    marginBottom: 6,
  },
  tileValue: {
    fontSize: 22,
    fontWeight: 700,
    color: COLORS.black,
    letterSpacing: -0.4,
  },
  tileValueGreen: {
    fontSize: 22,
    fontWeight: 700,
    color: COLORS.green,
    letterSpacing: -0.4,
  },

  // Pills / badges
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    fontSize: 7.5,
    fontWeight: 700,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  badgeGreen: {
    backgroundColor: COLORS.greenLight,
    color: COLORS.green,
    borderWidth: 0.5,
    borderColor: COLORS.greenBorder,
  },
  badgeAmber: {
    backgroundColor: COLORS.amberLight,
    color: COLORS.amber,
    borderWidth: 0.5,
    borderColor: '#F8DD9A',
  },
  badgeRed: {
    backgroundColor: COLORS.redLight,
    color: COLORS.red,
    borderWidth: 0.5,
    borderColor: '#FBBABA',
  },
  badgePurple: {
    backgroundColor: COLORS.purpleLight,
    color: COLORS.purple,
    borderWidth: 0.5,
    borderColor: '#D4C4FB',
  },
  badgeGray: {
    backgroundColor: '#F3F4F6',
    color: COLORS.muted,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },

  // Workflow table
  table: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    marginBottom: 10,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgWarm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.borderSoft,
    paddingVertical: 7,
    paddingHorizontal: 8,
    alignItems: 'flex-start',
  },
  tableRowAlt: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.borderSoft,
    paddingVertical: 7,
    paddingHorizontal: 8,
    alignItems: 'flex-start',
    backgroundColor: '#FAFAFA',
  },
  th: {
    fontSize: 7.5,
    fontWeight: 700,
    color: COLORS.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  td: {
    fontSize: 8.5,
    color: COLORS.body,
  },
  tdBold: {
    fontSize: 8.5,
    color: COLORS.black,
    fontWeight: 700,
  },

  // Cover page
  coverHeader: {
    paddingHorizontal: 56,
    paddingTop: 56,
    paddingBottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coverBrand: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  coverLogoTile: {
    width: 26,
    height: 26,
    backgroundColor: COLORS.green,
    borderRadius: 6,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBrandText: {
    fontSize: 13,
    fontWeight: 700,
    color: COLORS.black,
    letterSpacing: -0.2,
  },
  coverDateChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: COLORS.greenLight,
    borderRadius: 999,
    fontSize: 8,
    fontWeight: 700,
    color: COLORS.green,
    letterSpacing: 1,
    textTransform: 'uppercase',
    borderWidth: 0.5,
    borderColor: COLORS.greenBorder,
  },
  coverBody: {
    flex: 1,
    paddingHorizontal: 56,
    paddingTop: 100,
  },
  coverEyebrow: {
    fontSize: 9,
    color: COLORS.green,
    letterSpacing: 2,
    fontWeight: 700,
    textTransform: 'uppercase',
    marginBottom: 24,
  },
  coverReportLabel: {
    fontSize: 18,
    fontWeight: 400,
    color: COLORS.muted,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  coverCompanyName: {
    fontSize: 56,
    fontWeight: 700,
    color: COLORS.black,
    letterSpacing: -1.8,
    lineHeight: 1.02,
    marginBottom: 16,
  },
  coverMeta: {
    fontSize: 13,
    color: COLORS.body,
    marginBottom: 6,
  },
  coverDescription: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 1.55,
    marginTop: 18,
    maxWidth: 460,
  },
  coverDivider: {
    height: 0.5,
    backgroundColor: COLORS.border,
    marginTop: 36,
    marginBottom: 18,
    width: 80,
  },
  coverPreparedBy: {
    fontSize: 10,
    color: COLORS.muted,
    marginBottom: 4,
  },
  coverFooter: {
    paddingHorizontal: 56,
    paddingBottom: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  coverConfidential: {
    fontSize: 8,
    color: COLORS.muted,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: 700,
  },

  // Stat callout (executive summary)
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  bullet: {
    width: 12,
    fontSize: 10,
    color: COLORS.green,
    fontWeight: 700,
  },

  // Roadmap phase card
  phaseCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    backgroundColor: COLORS.card,
  },
  phaseCardGreen: {
    borderWidth: 1,
    borderColor: COLORS.greenBorder,
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    backgroundColor: COLORS.greenLight,
  },
  phaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  phaseNumber: {
    fontSize: 24,
    fontWeight: 700,
    color: COLORS.green,
    letterSpacing: -0.5,
    opacity: 0.85,
    lineHeight: 1,
    marginBottom: 8,
  },
});

// ---------------------------------------------------------------------------
// Reusable subcomponents
// ---------------------------------------------------------------------------

function PageChrome({
  companyName,
  pageLabel,
}: {
  companyName: string;
  pageLabel: string;
}) {
  return (
    <>
      <View style={styles.pageHeader} fixed>
        <View style={styles.headerLeft}>
          <View style={styles.headerLogoTile}>
            <BrandHourglass size={9} />
          </View>
          <Text style={styles.headerBrand}>AuditFlow</Text>
          <Text style={styles.headerSep}>·</Text>
          <Text style={styles.headerCompany}>{companyName}</Text>
        </View>
        <Text style={styles.headerCompany}>{pageLabel}</Text>
      </View>

      <View style={styles.pageFooter} fixed>
        <Text style={styles.footerNote}>
          Generated by AuditFlow, an autonomous AI audit agent. Independent
          submission to the Hourglass AI Agent Challenge.
        </Text>
        <Text
          style={styles.footerPage}
          render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} of ${totalPages}`
          }
        />
      </View>
    </>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, object> = {
    high: styles.badgeRed,
    medium: styles.badgeAmber,
    low: styles.badgeGreen,
  };
  const label =
    severity === 'high' ? 'High' : severity === 'medium' ? 'Medium' : 'Low';
  return (
    <Text
      style={[styles.badge, map[severity] ?? styles.badgeGray] as never}
    >
      {label}
    </Text>
  );
}

function FeasibilityBadge({ feasibility }: { feasibility: string }) {
  const map: Record<string, object> = {
    easy: styles.badgeGreen,
    moderate: styles.badgeAmber,
    complex: styles.badgePurple,
  };
  const label =
    feasibility.charAt(0).toUpperCase() + feasibility.slice(1);
  return (
    <Text
      style={[styles.badge, map[feasibility] ?? styles.badgeGray] as never}
    >
      {label}
    </Text>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { style: object; label: string }> = {
    completed: { style: styles.badgeGreen, label: 'Completed' },
    in_progress: { style: styles.badgeAmber, label: 'In progress' },
    pending: { style: styles.badgeGray, label: 'Not started' },
  };
  const item = map[status] ?? { style: styles.badgeGray, label: status };
  return (
    <Text style={[styles.badge, item.style] as never}>{item.label}</Text>
  );
}

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------

const TEAM_SIZE_LABELS: Record<string, string> = {
  '1-5': '1-5 people',
  '6-20': '6-20 people',
  '21-50': '21-50 people',
  '50+': '50+ people',
};

export interface ReportPdfOptions {
  audit: AuditWithMembers;
  report: AuditReport;
}

export function ReportPdf({ audit, report }: ReportPdfOptions): ReactElement {
  const reportDate = new Date(report.created_at);
  const dateLabel = reportDate.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const teamSize = audit.team_size
    ? TEAM_SIZE_LABELS[audit.team_size] ?? audit.team_size
    : 'small team';

  const sortedWorkflows = [...audit.workflows].sort(
    (a, b) => b.automation_score - a.automation_score
  );
  const orderedPatterns = [...audit.patterns].sort((a, b) => {
    const sev = (s: string) => (s === 'high' ? 0 : s === 'medium' ? 1 : 2);
    return sev(a.severity) - sev(b.severity);
  });
  const workflowById = new Map<string, Workflow>(
    audit.workflows.map((w) => [w.id, w])
  );

  const summaryParas = report.executive_summary
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <Document
      title={`AuditFlow Report — ${audit.company_name}`}
      author="AuditFlow"
      subject="AI Efficiency Audit Report"
      keywords="AuditFlow Hourglass AI audit automation"
    >
      {/* ============================================================ */}
      {/* COVER */}
      {/* ============================================================ */}
      <Page size="A4" style={[styles.page, styles.cover]}>
        <View style={styles.coverHeader}>
          <View style={styles.coverBrand}>
            <View style={styles.coverLogoTile}>
              <BrandHourglass size={16} />
            </View>
            <Text style={styles.coverBrandText}>AuditFlow</Text>
          </View>
          <Text style={styles.coverDateChip}>{dateLabel}</Text>
        </View>

        <View style={styles.coverBody}>
          <Text style={styles.coverEyebrow}>AI Efficiency Audit Report</Text>
          <Text style={styles.coverReportLabel}>Prepared for</Text>
          <Text style={styles.coverCompanyName}>{audit.company_name}</Text>

          {audit.industry && (
            <Text style={styles.coverMeta}>
              {audit.industry}
              <Text style={{ color: COLORS.muted }}> · </Text>
              {teamSize}
            </Text>
          )}

          {audit.company_description && (
            <Text style={styles.coverDescription}>
              {audit.company_description}
            </Text>
          )}

          <View style={styles.coverDivider} />

          <Text style={styles.coverPreparedBy}>
            Prepared by AuditFlow · Autonomous AI Audit Agent
          </Text>
          <Text style={styles.muted}>{dateLabel}</Text>
        </View>

        <View style={styles.coverFooter}>
          <Text style={styles.coverConfidential}>Confidential</Text>
          <Text style={styles.muted}>
            {report.total_workflows_identified} workflows ·{' '}
            {report.total_patterns_detected} patterns
          </Text>
        </View>
      </Page>

      {/* ============================================================ */}
      {/* EXECUTIVE SUMMARY */}
      {/* ============================================================ */}
      <Page size="A4" style={styles.page}>
        <PageChrome companyName={audit.company_name} pageLabel="Executive Summary" />

        <Text style={styles.eyebrow}>Executive summary</Text>
        <Text style={styles.h2}>What we found.</Text>

        {/* Headline tiles */}
        <View style={[styles.tileRow, { marginTop: 14 }]}>
          <View style={styles.tileGreen}>
            <Text style={styles.tileLabel}>Hours / week</Text>
            <Text style={styles.tileValueGreen}>
              {Number.isInteger(report.total_estimated_weekly_hours)
                ? String(report.total_estimated_weekly_hours)
                : report.total_estimated_weekly_hours.toFixed(1)}
            </Text>
          </View>
          <View style={styles.tileGreen}>
            <Text style={styles.tileLabel}>Annual savings</Text>
            <Text style={styles.tileValueGreen}>
              {formatCurrency(report.total_estimated_annual_savings, {
                compact: true,
              })}
            </Text>
          </View>
          <View style={styles.tile}>
            <Text style={styles.tileLabel}>Workflows</Text>
            <Text style={styles.tileValue}>
              {report.total_workflows_identified}
            </Text>
          </View>
          <View style={styles.tile}>
            <Text style={styles.tileLabel}>Patterns</Text>
            <Text style={styles.tileValue}>
              {report.total_patterns_detected}
            </Text>
          </View>
        </View>

        {summaryParas.map((para, i) => (
          <Text key={i} style={styles.body}>
            {para}
          </Text>
        ))}
      </Page>

      {/* ============================================================ */}
      {/* TEAM INTERVIEWS */}
      {/* ============================================================ */}
      <Page size="A4" style={styles.page}>
        <PageChrome
          companyName={audit.company_name}
          pageLabel="Team Interviews"
        />

        <Text style={styles.eyebrow}>Team interviews</Text>
        <Text style={styles.h2}>
          {audit.team_members.length} conversations.
        </Text>
        <Text style={[styles.metaRow, { marginBottom: 14 }]}>
          Each team member walked the agent through a typical week. Quotes
          below are from their own words.
        </Text>

        {audit.team_members.map((m, idx) => (
          <MemberCard key={m.id} member={m} index={idx + 1} />
        ))}
      </Page>

      {/* ============================================================ */}
      {/* TOP RECOMMENDATIONS */}
      {/* ============================================================ */}
      {report.top_recommendations.length > 0 && (
        <Page size="A4" style={styles.page}>
          <PageChrome
            companyName={audit.company_name}
            pageLabel="Top Recommendations"
          />

          <Text style={styles.eyebrow}>Top recommendations</Text>
          <Text style={styles.h2}>Where to start.</Text>
          <Text style={[styles.metaRow, { marginBottom: 14 }]}>
            Highest-impact automations sorted by reward over effort.
          </Text>

          {report.top_recommendations.map((rec, idx) => (
            <RecommendationCard
              key={rec.workflow_id || idx}
              rec={rec}
              index={idx + 1}
            />
          ))}
        </Page>
      )}

      {/* ============================================================ */}
      {/* WORKFLOW INVENTORY */}
      {/* ============================================================ */}
      <Page size="A4" style={styles.page}>
        <PageChrome
          companyName={audit.company_name}
          pageLabel="Workflow Inventory"
        />

        <Text style={styles.eyebrow}>Workflow inventory</Text>
        <Text style={styles.h2}>
          {audit.workflows.length} workflows.
        </Text>
        <Text style={[styles.metaRow, { marginBottom: 14 }]}>
          Sorted by automation score. Higher scores indicate easier wins.
        </Text>

        <WorkflowTable workflows={sortedWorkflows} />
      </Page>

      {/* Detailed workflow entries — split across pages naturally */}
      <Page size="A4" style={styles.page} wrap>
        <PageChrome
          companyName={audit.company_name}
          pageLabel="Workflow Detail"
        />

        <Text style={styles.eyebrow}>Workflow detail</Text>
        <Text style={[styles.h2, { marginBottom: 14 }]}>
          Each workflow, in depth.
        </Text>

        {sortedWorkflows.map((w, idx) => (
          <WorkflowDetail key={w.id} workflow={w} index={idx + 1} />
        ))}
      </Page>

      {/* ============================================================ */}
      {/* CROSS-TEAM PATTERNS */}
      {/* ============================================================ */}
      {orderedPatterns.length > 0 && (
        <Page size="A4" style={styles.page} wrap>
          <PageChrome
            companyName={audit.company_name}
            pageLabel="Cross-team Patterns"
          />

          <Text style={styles.eyebrow}>Cross-team patterns</Text>
          <Text style={styles.h2}>What we saw across teams.</Text>
          <Text style={[styles.metaRow, { marginBottom: 14 }]}>
            Patterns that surfaced from comparing interviews side by side.
          </Text>

          {orderedPatterns.map((p) => (
            <PatternCard key={p.id} pattern={p} />
          ))}
        </Page>
      )}

      {/* ============================================================ */}
      {/* IMPLEMENTATION ROADMAP */}
      {/* ============================================================ */}
      {report.implementation_roadmap.length > 0 && (
        <Page size="A4" style={styles.page}>
          <PageChrome
            companyName={audit.company_name}
            pageLabel="Implementation Roadmap"
          />

          <Text style={styles.eyebrow}>Implementation roadmap</Text>
          <Text style={styles.h2}>From hours wasted to hours saved.</Text>
          <Text style={[styles.metaRow, { marginBottom: 14 }]}>
            Three phases sequenced by ROI. Quick wins first.
          </Text>

          {report.implementation_roadmap.map((phase) => (
            <PhaseCard
              key={phase.phase}
              phase={phase}
              workflowById={workflowById}
            />
          ))}
        </Page>
      )}

      {/* ============================================================ */}
      {/* METHODOLOGY + DISCLAIMER */}
      {/* ============================================================ */}
      <Page size="A4" style={styles.page}>
        <PageChrome
          companyName={audit.company_name}
          pageLabel="Methodology & Disclaimer"
        />

        <Text style={styles.eyebrow}>Methodology</Text>
        <Text style={[styles.h2, { marginBottom: 10 }]}>
          How this report was made.
        </Text>

        <Text style={styles.body}>
          AuditFlow conducted a chat-based interview with each team member,
          extracted structured workflow data from the transcripts, scored
          every workflow against six weighted factors, identified
          cross-cutting patterns, and compiled this report.
        </Text>

        <View style={[styles.card, { marginTop: 6 }]}>
          <Text style={[styles.h4, { marginBottom: 8 }]}>
            Automation scoring rubric
          </Text>
          {[
            ['Repetitiveness', '25%', 'How often the task repeats'],
            ['Data structure', '20%', 'Structured (CSV, DB) vs unstructured'],
            ['Rule-based logic', '20%', 'Deterministic vs human judgement'],
            ['Tool API availability', '15%', 'Whether systems involved expose APIs'],
            ['Time impact', '10%', 'Hours per week consumed'],
            ['Error rate', '10%', 'How often manual mistakes occur'],
          ].map(([factor, weight, what], i) => (
            <View
              key={factor}
              style={{
                flexDirection: 'row',
                paddingVertical: 5,
                borderBottomWidth: i < 5 ? 0.5 : 0,
                borderBottomColor: COLORS.borderSoft,
              }}
            >
              <Text
                style={{
                  width: 130,
                  fontSize: 9,
                  color: COLORS.black,
                  fontWeight: 700,
                }}
              >
                {factor}
              </Text>
              <Text
                style={{
                  width: 50,
                  fontSize: 9,
                  color: COLORS.green,
                  fontWeight: 700,
                }}
              >
                {weight}
              </Text>
              <Text
                style={{ flex: 1, fontSize: 9, color: COLORS.body }}
              >
                {what}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.card, { marginTop: 4, marginBottom: 18 }]}>
          <Text style={[styles.h4, { marginBottom: 6 }]}>
            Hourly rate benchmarks (AUD)
          </Text>
          <Text style={styles.bodySmall}>
            Operations and admin roles: <Text style={{ fontWeight: 700 }}>$60/hour</Text>{'  ·  '}
            Finance and specialist roles: <Text style={{ fontWeight: 700 }}>$90/hour</Text>
          </Text>
        </View>

        {/* Disclaimer */}
        <Text style={styles.eyebrow}>Disclaimer</Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: COLORS.bgWarm,
              borderColor: COLORS.borderSoft,
              marginTop: 4,
            },
          ]}
        >
          <Text
            style={{
              fontSize: 8.5,
              color: COLORS.body,
              lineHeight: 1.55,
              marginBottom: 6,
            }}
          >
            <Text style={{ fontWeight: 700, color: COLORS.black }}>
              About this project.
            </Text>{' '}
            AuditFlow is an independent submission to the Hourglass AI Agent
            Challenge. It is not affiliated with, endorsed by, or operated as
            part of Hourglass AI. References to Hourglass AI&rsquo;s services,
            methodology, and brand are made for the context of the challenge
            only.
          </Text>
          <Text
            style={{
              fontSize: 8.5,
              color: COLORS.body,
              lineHeight: 1.55,
              marginBottom: 6,
            }}
          >
            <Text style={{ fontWeight: 700, color: COLORS.black }}>
              How it was built.
            </Text>{' '}
            This codebase was built exclusively with Claude Code using Claude
            Opus 4.7 at maximum thinking level. Not a single line of code was
            written by hand. The build was directed by Bernard Adjei-Yeboah
            through prompts, screenshots, and iterative feedback.
          </Text>
          <Text
            style={{
              fontSize: 8.5,
              color: COLORS.body,
              lineHeight: 1.55,
            }}
          >
            <Text style={{ fontWeight: 700, color: COLORS.black }}>
              Numbers in this report.
            </Text>{' '}
            Time and dollar figures are estimates based on Australian industry
            hourly-rate benchmarks ($60/hour for operations, $90/hour for
            finance specialists), interview-derived time estimates, and 48
            working weeks per year. They are directional, not contractual.
          </Text>
        </View>

        <Text
          style={{
            fontSize: 8,
            color: COLORS.muted,
            marginTop: 14,
            textAlign: 'center',
          }}
        >
          Built by Bernard Adjei-Yeboah · Sydney, Australia ·{' '}
          {new Date().getFullYear()}
        </Text>
      </Page>
    </Document>
  );
}

// ---------------------------------------------------------------------------
// Member card
// ---------------------------------------------------------------------------

function MemberCard({
  member,
  index,
}: {
  member: TeamMember & {
    message_count?: number;
    workflows_identified?: number;
    primary_pain_point?: string | null;
  };
  index: number;
}) {
  return (
    <View style={styles.card} wrap={false}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
          gap: 8,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          <Text
            style={{
              fontSize: 9,
              fontWeight: 700,
              color: COLORS.green,
              marginRight: 8,
              letterSpacing: 0.4,
            }}
          >
            {String(index).padStart(2, '0')}
          </Text>
          <Text style={[styles.h3, { marginBottom: 0 }]}>{member.name}</Text>
        </View>
        <View style={{ flexShrink: 0 }}>
          <StatusBadge status={member.interview_status} />
        </View>
      </View>

      <Text style={[styles.metaRow, { marginBottom: 6 }]}>
        {member.role}
        {member.department ? `  ·  ${member.department}` : ''}
      </Text>

      <View
        style={{
          flexDirection: 'row',
          gap: 14,
          marginBottom: 8,
        }}
      >
        <Text style={styles.muted}>
          Messages:{' '}
          <Text style={{ color: COLORS.black, fontWeight: 700 }}>
            {member.message_count ?? 0}
          </Text>
        </Text>
        <Text style={styles.muted}>
          Workflows attributed:{' '}
          <Text style={{ color: COLORS.black, fontWeight: 700 }}>
            {member.workflows_identified ?? 0}
          </Text>
        </Text>
      </View>

      {member.primary_pain_point && (
        <View
          style={{
            borderLeftWidth: 2,
            borderLeftColor: COLORS.green,
            paddingLeft: 8,
            marginTop: 4,
          }}
        >
          <Text
            style={{
              fontSize: 9.5,
              color: COLORS.body,
              lineHeight: 1.45,
            }}
          >
            &ldquo;{member.primary_pain_point}&rdquo;
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Recommendation card
// ---------------------------------------------------------------------------

function RecommendationCard({
  rec,
  index,
}: {
  rec: TopRecommendation;
  index: number;
}) {
  return (
    <View style={styles.card} wrap={false}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 6,
        }}
      >
        <Text
          style={{
            width: 22,
            height: 22,
            backgroundColor: COLORS.green,
            color: '#FFFFFF',
            borderRadius: 11,
            fontSize: 10,
            fontWeight: 700,
            textAlign: 'center',
            paddingTop: 4,
            marginRight: 8,
            flexShrink: 0,
          }}
        >
          {index}
        </Text>
        <Text
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: COLORS.black,
            letterSpacing: -0.2,
            flex: 1,
            flexShrink: 1,
            minWidth: 0,
            marginRight: 6,
          }}
        >
          {rec.title}
        </Text>
        <View style={{ flexShrink: 0 }}>
          <FeasibilityBadge feasibility={rec.implementation_difficulty} />
        </View>
      </View>

      <Text style={[styles.bodySmall, { marginBottom: 6 }]}>
        {rec.description}
      </Text>

      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          marginTop: 4,
          marginBottom: 4,
        }}
      >
        <View
          style={{
            flex: 1,
            paddingVertical: 6,
            paddingHorizontal: 8,
            backgroundColor: COLORS.bgWarm,
            borderRadius: 4,
          }}
        >
          <Text style={[styles.tileLabel, { marginBottom: 3 }]}>
            Saves / week
          </Text>
          <Text
            style={{ fontSize: 13, fontWeight: 700, color: COLORS.black }}
          >
            {formatHours(rec.weekly_hours_saved)}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            paddingVertical: 6,
            paddingHorizontal: 8,
            backgroundColor: COLORS.greenLight,
            borderRadius: 4,
          }}
        >
          <Text style={[styles.tileLabel, { marginBottom: 3 }]}>
            Annual savings
          </Text>
          <Text
            style={{ fontSize: 13, fontWeight: 700, color: COLORS.green }}
          >
            {formatCurrency(rec.annual_savings, { compact: true })}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            paddingVertical: 6,
            paddingHorizontal: 8,
            backgroundColor: COLORS.bgWarm,
            borderRadius: 4,
          }}
        >
          <Text style={[styles.tileLabel, { marginBottom: 3 }]}>
            First-year ROI
          </Text>
          <Text
            style={{ fontSize: 13, fontWeight: 700, color: COLORS.black }}
          >
            {Math.round(rec.roi_percentage)}%
          </Text>
        </View>
      </View>

      <Text
        style={{
          fontSize: 8.5,
          color: COLORS.muted,
          marginTop: 6,
        }}
      >
        <Text style={{ fontWeight: 700, color: COLORS.body }}>
          Current.
        </Text>
        {' '}
        {rec.current_process}
      </Text>
      <Text
        style={{
          fontSize: 8.5,
          color: COLORS.body,
          marginTop: 4,
        }}
      >
        <Text style={{ fontWeight: 700, color: COLORS.green }}>
          Proposed.
        </Text>
        {' '}
        {rec.proposed_automation}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Workflow table
// ---------------------------------------------------------------------------

function WorkflowTable({ workflows }: { workflows: Workflow[] }) {
  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        <Text style={[styles.th, { width: 18 }]}>#</Text>
        <Text style={[styles.th, { flex: 3.5 }]}>Workflow</Text>
        <Text style={[styles.th, { flex: 1.4 }]}>Dept</Text>
        <Text style={[styles.th, { flex: 1.2 }]}>Frequency</Text>
        <Text style={[styles.th, { width: 36, textAlign: 'right' }]}>
          Hrs/wk
        </Text>
        <Text style={[styles.th, { width: 36, textAlign: 'right' }]}>
          Score
        </Text>
        <Text style={[styles.th, { width: 64 }]}>Feasibility</Text>
      </View>

      {workflows.map((w, idx) => (
        <View
          key={w.id}
          style={idx % 2 === 1 ? styles.tableRowAlt : styles.tableRow}
        >
          <Text style={[styles.td, { width: 18, color: COLORS.muted }]}>
            {idx + 1}
          </Text>
          <Text style={[styles.tdBold, { flex: 3.5, paddingRight: 6 }]}>
            {w.name}
          </Text>
          <Text style={[styles.td, { flex: 1.4 }]}>
            {w.department ?? '—'}
          </Text>
          <Text style={[styles.td, { flex: 1.2 }]}>
            {frequencyLabel(w.frequency)}
          </Text>
          <Text style={[styles.td, { width: 36, textAlign: 'right' }]}>
            {Number.isInteger(w.estimated_weekly_hours)
              ? w.estimated_weekly_hours
              : w.estimated_weekly_hours.toFixed(1)}
          </Text>
          <Text
            style={[
              styles.tdBold,
              {
                width: 36,
                textAlign: 'right',
                color: scoreColour(w.automation_score),
              },
            ]}
          >
            {w.automation_score.toFixed(1)}
          </Text>
          <View style={{ width: 64, flexShrink: 0 }}>
            <FeasibilityBadge feasibility={w.automation_feasibility} />
          </View>
        </View>
      ))}
    </View>
  );
}

function scoreColour(score: number): string {
  if (score >= 7) return COLORS.green;
  if (score >= 4) return COLORS.amber;
  return COLORS.red;
}

// ---------------------------------------------------------------------------
// Workflow detail
// ---------------------------------------------------------------------------

function WorkflowDetail({
  workflow,
  index,
}: {
  workflow: Workflow;
  index: number;
}) {
  return (
    <View style={styles.card} wrap={false}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 4,
          gap: 6,
        }}
      >
        <Text
          style={{
            fontSize: 9,
            fontWeight: 700,
            color: COLORS.green,
            marginRight: 4,
            flexShrink: 0,
          }}
        >
          {String(index).padStart(2, '0')}
        </Text>
        <Text
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: COLORS.black,
            flex: 1,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          {workflow.name}
        </Text>
        <Text
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: scoreColour(workflow.automation_score),
            flexShrink: 0,
          }}
        >
          {workflow.automation_score.toFixed(1)}
        </Text>
        <View style={{ flexShrink: 0 }}>
          <FeasibilityBadge feasibility={workflow.automation_feasibility} />
        </View>
      </View>

      {workflow.description && (
        <Text style={[styles.bodySmall, { marginBottom: 6 }]}>
          {workflow.description}
        </Text>
      )}

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 6,
          marginBottom: 6,
        }}
      >
        <Text style={[styles.muted, { marginRight: 8 }]}>
          Dept: <Text style={{ color: COLORS.black }}>
            {workflow.department ?? '—'}
          </Text>
        </Text>
        <Text style={[styles.muted, { marginRight: 8 }]}>
          Freq: <Text style={{ color: COLORS.black }}>
            {frequencyLabel(workflow.frequency)}
          </Text>
        </Text>
        <Text style={[styles.muted, { marginRight: 8 }]}>
          Hrs/wk: <Text style={{ color: COLORS.black }}>
            {Number.isInteger(workflow.estimated_weekly_hours)
              ? workflow.estimated_weekly_hours
              : workflow.estimated_weekly_hours.toFixed(1)}
          </Text>
        </Text>
        <Text style={[styles.muted, { marginRight: 8 }]}>
          Saves/yr:{' '}
          <Text style={{ color: COLORS.green, fontWeight: 700 }}>
            {formatCurrency(workflow.estimated_annual_savings, {
              compact: true,
            })}
          </Text>
        </Text>
      </View>

      {workflow.tools_involved.length > 0 && (
        <Text style={[styles.muted, { marginBottom: 4 }]}>
          Tools:{' '}
          <Text style={{ color: COLORS.body }}>
            {workflow.tools_involved.join(', ')}
          </Text>
        </Text>
      )}

      {workflow.pain_points.length > 0 && (
        <View style={{ marginTop: 4 }}>
          <Text
            style={{
              fontSize: 8,
              fontWeight: 700,
              color: COLORS.muted,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
              marginBottom: 3,
            }}
          >
            Pain points
          </Text>
          {workflow.pain_points.slice(0, 3).map((p, i) => (
            <View key={i} style={styles.bulletRow}>
              <Text style={styles.bullet}>·</Text>
              <Text style={[styles.bodySmall, { flex: 1 }]}>{p}</Text>
            </View>
          ))}
        </View>
      )}

      {workflow.automation_recommendation && (
        <View
          style={{
            marginTop: 6,
            paddingTop: 6,
            borderTopWidth: 0.5,
            borderTopColor: COLORS.borderSoft,
          }}
        >
          <Text
            style={{
              fontSize: 9,
              color: COLORS.green,
              fontWeight: 700,
              marginBottom: 2,
            }}
          >
            Recommendation
          </Text>
          <Text
            style={{
              fontSize: 9,
              color: COLORS.body,
              lineHeight: 1.45,
            }}
          >
            {workflow.automation_recommendation}
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Pattern card
// ---------------------------------------------------------------------------

const PATTERN_TYPE_LABELS: Record<string, string> = {
  shared_pain_point: 'Shared pain point',
  data_handoff: 'Data handoff',
  duplicate_effort: 'Duplicate effort',
  tool_gap: 'Tool gap',
  communication_bottleneck: 'Communication',
};

function PatternCard({ pattern }: { pattern: Pattern }) {
  return (
    <View style={styles.card} wrap={false}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
        }}
      >
        <Text style={[styles.badge, styles.badgeGray] as never}>
          {PATTERN_TYPE_LABELS[pattern.pattern_type] ?? pattern.pattern_type}
        </Text>
        <SeverityBadge severity={pattern.severity} />
      </View>

      <Text
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: COLORS.black,
          letterSpacing: -0.2,
          marginBottom: 4,
        }}
      >
        {pattern.title}
      </Text>

      <Text style={[styles.bodySmall, { marginBottom: 6 }]}>
        {pattern.description}
      </Text>

      {pattern.mentioned_by.length > 0 && (
        <Text
          style={{
            fontSize: 8,
            color: COLORS.muted,
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            fontWeight: 700,
            marginBottom: 4,
          }}
        >
          Mentioned by: {pattern.mentioned_by.join(', ')}
        </Text>
      )}

      {pattern.evidence && (
        <View
          style={{
            borderLeftWidth: 2,
            borderLeftColor: COLORS.green,
            paddingLeft: 8,
            marginTop: 4,
            marginBottom: 6,
          }}
        >
          <Text
            style={{
              fontSize: 9,
              color: COLORS.body,
              lineHeight: 1.45,
            }}
          >
            &ldquo;{pattern.evidence}&rdquo;
          </Text>
        </View>
      )}

      {pattern.automation_opportunity && (
        <Text
          style={{
            fontSize: 9,
            color: COLORS.green,
            fontWeight: 700,
            marginTop: 2,
          }}
        >
          → {pattern.automation_opportunity}
        </Text>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Phase card
// ---------------------------------------------------------------------------

function PhaseCard({
  phase,
  workflowById,
}: {
  phase: RoadmapPhase;
  workflowById: Map<string, Workflow>;
}) {
  const isPhase1 = phase.phase === 1;
  return (
    <View style={isPhase1 ? styles.phaseCardGreen : styles.phaseCard} wrap={false}>
      <View style={styles.phaseHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.phaseNumber}>
            0{phase.phase}
          </Text>
          <Text
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: COLORS.black,
              marginTop: 4,
              letterSpacing: -0.2,
            }}
          >
            {phase.title}
          </Text>
          <Text
            style={{
              fontSize: 9,
              color: COLORS.muted,
              fontWeight: 700,
              letterSpacing: 0.4,
              textTransform: 'uppercase',
              marginTop: 2,
            }}
          >
            {phase.timeline}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: COLORS.green,
            }}
          >
            {formatCurrency(phase.estimated_annual_savings, {
              compact: true,
            })}
          </Text>
          <Text style={{ fontSize: 8, color: COLORS.muted }}>
            {formatHours(phase.estimated_hours_saved_weekly)} / week
          </Text>
        </View>
      </View>

      <Text style={[styles.bodySmall, { marginTop: 6 }]}>
        {phase.description}
      </Text>

      {phase.workflow_ids.length > 0 && (
        <View style={{ marginTop: 8 }}>
          <Text
            style={{
              fontSize: 8,
              color: COLORS.muted,
              fontWeight: 700,
              letterSpacing: 0.6,
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            Workflows in this phase
          </Text>
          {phase.workflow_ids.map((wid) => {
            const w = workflowById.get(wid);
            if (!w) return null;
            return (
              <View
                key={wid}
                style={{
                  flexDirection: 'row',
                  paddingVertical: 3,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 9,
                    color: COLORS.body,
                    flex: 1,
                  }}
                >
                  {w.name}
                </Text>
                <Text
                  style={{
                    fontSize: 9,
                    color: COLORS.muted,
                    marginRight: 8,
                  }}
                >
                  Score {w.automation_score.toFixed(1)}
                </Text>
                <Text
                  style={{
                    fontSize: 9,
                    color: COLORS.green,
                    fontWeight: 700,
                  }}
                >
                  {formatCurrency(w.estimated_annual_savings, {
                    compact: true,
                  })}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Public API — generate the PDF as a Blob ready for download.
// ---------------------------------------------------------------------------

export async function generatePdfBlob(
  audit: AuditWithMembers,
  report: AuditReport
): Promise<Blob> {
  const document = <ReportPdf audit={audit} report={report} />;
  const blob = await pdf(document).toBlob();
  return blob;
}
