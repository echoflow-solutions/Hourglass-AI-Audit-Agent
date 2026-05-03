import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  tone?: 'default' | 'green' | 'subtle';
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, interactive = false, tone = 'default', children, ...props },
  ref
) {
  const toneClass = {
    default: 'bg-white border-hourglass-border',
    green: 'bg-hourglass-green-light border-hourglass-green/20',
    subtle: 'bg-hourglass-bg border-hourglass-border-soft',
  }[tone];

  return (
    <div
      ref={ref}
      className={cn(
        'rounded-card border shadow-card transition-all duration-300',
        toneClass,
        interactive && 'hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardHeader({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn('px-6 pt-6 pb-3', className)}
        {...props}
      />
    );
  }
);

export const CardBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardBody({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn('px-6 py-5', className)}
        {...props}
      />
    );
  }
);

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardFooter({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn('px-6 py-4 border-t border-hourglass-border-soft', className)}
        {...props}
      />
    );
  }
);
