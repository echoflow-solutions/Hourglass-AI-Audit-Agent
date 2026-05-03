import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone =
  | 'green'
  | 'amber'
  | 'red'
  | 'purple'
  | 'gray'
  | 'outline';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  icon?: ReactNode;
}

const toneStyles: Record<BadgeTone, string> = {
  green: 'bg-hourglass-green-light text-hourglass-green border-hourglass-green/20',
  amber: 'bg-amber-50 text-amber-800 border-amber-100',
  red: 'bg-red-50 text-red-700 border-red-100',
  purple: 'bg-purple-50 text-purple-700 border-purple-100',
  gray: 'bg-gray-100 text-gray-700 border-gray-200',
  outline: 'bg-transparent text-hourglass-body border-hourglass-border',
};

export function Badge({
  className,
  tone = 'gray',
  size = 'sm',
  icon,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border font-medium',
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs',
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {icon}
      {children}
    </span>
  );
}
