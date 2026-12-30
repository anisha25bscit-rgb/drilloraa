import { useId } from 'react';
import { cn } from '../lib/format';

export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradientId = `logo-${rawId}`;
  return (
    <svg viewBox="0 0 48 48" className={cn('shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1c66e3" />
          <stop offset="1" stopColor="#14b4ae" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill={`url(#${gradientId})`} />
      <path
        d="M24 9.5 11.5 14.4v9.4c0 7 5 12.9 12.5 14.7 7.5-1.8 12.5-7.7 12.5-14.7v-9.4L24 9.5Z"
        fill="#fff"
        fillOpacity=".14"
      />
      <path
        d="M24 12.2 13.8 16.2v7.6c0 5.8 4.2 10.8 10.2 12.3 6-1.5 10.2-6.5 10.2-12.3v-7.6L24 12.2Z"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 24.5h4l2.2-5 3.1 8.5 2-4h3.7"
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Brand({
  variant = 'dark',
  compact = false,
  className,
}: {
  variant?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark className="h-10 w-10" />
      {!compact && (
        <div className="leading-none">
          <div
            className={cn(
              'text-[21px] font-extrabold tracking-tight',
              variant === 'light' ? 'text-white' : 'text-navy-900'
            )}
          >
            Drillora<span className="text-aqua-400">.</span>
          </div>
          <div
            className={cn(
              'mt-1 text-[8.5px] font-bold uppercase tracking-[0.24em]',
              variant === 'light' ? 'text-ocean-100/70' : 'text-slate-400'
            )}
          >
            Disaster Resilience
          </div>
        </div>
      )}
    </div>
  );
}
