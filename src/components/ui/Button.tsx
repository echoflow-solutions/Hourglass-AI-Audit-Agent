import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  showArrow?: boolean;
  leadingIcon?: ReactNode;
  loading?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-hourglass-green text-white shadow-green-glow hover:bg-hourglass-green-hover hover:-translate-y-px active:translate-y-0',
  secondary:
    'border border-hourglass-border bg-white text-hourglass-black hover:border-hourglass-black/25 hover:bg-white/90',
  ghost:
    'text-hourglass-black hover:bg-hourglass-black/5',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-[13px]',
  md: 'px-6 py-3 text-[15px]',
  lg: 'px-7 py-3.5 text-[16px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'primary',
    size = 'md',
    showArrow = false,
    leadingIcon,
    loading = false,
    disabled,
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={loading || disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-pill font-medium transition-all duration-200',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hourglass-green/40 focus-visible:ring-offset-2 focus-visible:ring-offset-hourglass-bg',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        leadingIcon
      )}
      {children}
      {showArrow && !loading && (
        <ArrowUpRight className="w-4 h-4 opacity-90" strokeWidth={2.2} />
      )}
    </button>
  );
});
