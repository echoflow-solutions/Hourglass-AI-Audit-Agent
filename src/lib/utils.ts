import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 10) return `${hours.toFixed(1)} hrs`;
  return `${Math.round(hours)} hrs`;
}

export function formatCurrency(amount: number, options: { compact?: boolean } = {}): string {
  if (options.compact && Math.abs(amount) >= 1000) {
    if (Math.abs(amount) >= 1_000_000) {
      return `$${(amount / 1_000_000).toFixed(1)}M`;
    }
    return `$${(amount / 1000).toFixed(amount >= 10000 ? 0 : 1)}K`;
  }
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-AU').format(num);
}

export function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function frequencyToWeekly(frequency: string): number {
  switch (frequency) {
    case 'multiple_daily':
      return 15; // ~3x daily, 5 working days
    case 'daily':
      return 5;
    case 'weekly':
      return 1;
    case 'monthly':
      return 0.25;
    case 'quarterly':
      return 0.077;
    case 'ad_hoc':
      return 0.5;
    default:
      return 1;
  }
}

export function frequencyLabel(frequency: string): string {
  switch (frequency) {
    case 'multiple_daily':
      return 'Multiple times daily';
    case 'daily':
      return 'Daily';
    case 'weekly':
      return 'Weekly';
    case 'monthly':
      return 'Monthly';
    case 'quarterly':
      return 'Quarterly';
    case 'ad_hoc':
      return 'Ad hoc';
    default:
      return frequency;
  }
}

export function severityColor(severity: string): string {
  switch (severity) {
    case 'high':
      return 'text-red-700 bg-red-50 border-red-100';
    case 'medium':
      return 'text-amber-700 bg-amber-50 border-amber-100';
    case 'low':
      return 'text-hourglass-green bg-hourglass-green-light border-hourglass-green/20';
    default:
      return 'text-hourglass-muted bg-gray-50 border-gray-200';
  }
}

export function feasibilityColor(feasibility: string): string {
  switch (feasibility) {
    case 'easy':
      return 'text-hourglass-green bg-hourglass-green-light border-hourglass-green/20';
    case 'moderate':
      return 'text-amber-700 bg-amber-50 border-amber-100';
    case 'complex':
      return 'text-purple-700 bg-purple-50 border-purple-100';
    default:
      return 'text-hourglass-muted bg-gray-50 border-gray-200';
  }
}

export function scoreColor(score: number): string {
  if (score >= 7) return 'text-hourglass-green';
  if (score >= 4) return 'text-amber-600';
  return 'text-red-600';
}
