import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

type CountdownUnitKey = 'days' | 'hours' | 'minutes' | 'seconds';
type CountdownVariant = 'modern' | 'digital' | 'minimal' | 'classic';
type CountdownSize = 'sm' | 'md' | 'lg';
type TimeLeft = Record<CountdownUnitKey, number>;

export type AnimatedCountdownProps = {
  targetDate?: Date | string | number;
  variant?: CountdownVariant;
  showDays?: boolean; showHours?: boolean; showMinutes?: boolean; showSeconds?: boolean;
  unitOrder?: CountdownUnitKey[];
  backgroundColor?: string; accentColor?: string; className?: string; containerClassName?: string;
  unitClassName?: string; accentClassName?: string; labelClassName?: string; numberClassName?: string;
  separator?: React.ReactNode; showSeparators?: boolean; completionMessage?: string; onComplete?: () => void;
  staticMode?: boolean; initialStaticTime?: Partial<TimeLeft>; compact?: boolean; size?: CountdownSize; ariaLabel?: string;
};

const labels: Record<CountdownUnitKey, string> = { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' };
const defaults: TimeLeft = { days: 7, hours: 12, minutes: 45, seconds: 30 };
const sizes = { sm: { unit: 'min-w-[4.25rem] rounded-xl px-3 py-3', number: 'text-2xl', label: 'text-[10px]' }, md: { unit: 'min-w-[4.8rem] rounded-2xl px-3.5 py-4 sm:min-w-[5.6rem] sm:px-4', number: 'text-3xl sm:text-4xl', label: 'text-[10px] sm:text-[11px]' }, lg: { unit: 'min-w-[5.2rem] rounded-2xl px-4 py-4 sm:min-w-[6.5rem] sm:px-5 sm:py-5', number: 'text-4xl sm:text-5xl', label: 'text-[11px] sm:text-xs' } } as const;

function targetTime(value?: AnimatedCountdownProps['targetDate']) {
  if (!value) return null;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

function getTimeLeft(value?: AnimatedCountdownProps['targetDate']): TimeLeft {
  const target = targetTime(value);
  if (!target) return defaults;
  const total = Math.floor(Math.max(0, target - Date.now()) / 1000);
  return { days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 };
}

function CountdownNumber({ value, className }: { value: string; className?: string }) {
  const reduced = useReducedMotion() === true;
  return <span className={cn('relative inline-grid min-w-[2ch] place-items-center tabular-nums', className)}><AnimatePresence initial={false} mode="popLayout"><motion.span key={value} initial={reduced ? false : { y: 12, opacity: 0, filter: 'blur(4px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }} exit={{ y: -12, opacity: 0, filter: 'blur(4px)' }} transition={{ duration: reduced ? 0.05 : 0.25, ease: 'easeOut' }}>{value}</motion.span></AnimatePresence></span>;
}

export function AnimatedCountdown({ targetDate, variant = 'modern', showDays = true, showHours = true, showMinutes = true, showSeconds = true, unitOrder = ['days', 'hours', 'minutes', 'seconds'], backgroundColor, accentColor, className, containerClassName, unitClassName, accentClassName, labelClassName, numberClassName, separator = ':', showSeparators = variant === 'digital', completionMessage = "We're live!", onComplete, staticMode, initialStaticTime, compact = false, size = compact ? 'sm' : 'md', ariaLabel = 'Countdown timer' }: AnimatedCountdownProps) {
  const reduced = useReducedMotion() === true;
  const isStatic = staticMode ?? !targetDate;
  const [mounted, setMounted] = React.useState(false);
  const [time, setTime] = React.useState<TimeLeft>(defaults);
  const completedRef = React.useRef(false);
  const staticTime = React.useMemo(() => ({ ...defaults, ...initialStaticTime }), [initialStaticTime]);
  const visible = React.useMemo(() => unitOrder.filter(unit => ({ days: showDays, hours: showHours, minutes: showMinutes, seconds: showSeconds })[unit]), [unitOrder, showDays, showHours, showMinutes, showSeconds]);
  const display = isStatic ? staticTime : time;
  const complete = mounted && !isStatic && Object.values(display).every(value => value === 0);
  React.useEffect(() => { setMounted(true); if (isStatic) return; setTime(getTimeLeft(targetDate)); const interval = window.setInterval(() => setTime(getTimeLeft(targetDate)), 1000); return () => window.clearInterval(interval); }, [isStatic, targetDate]);
  React.useEffect(() => { if (complete && !completedRef.current) { completedRef.current = true; onComplete?.(); } }, [complete, onComplete]);
  const style = { ...(backgroundColor ? { backgroundColor } : {}), ...(accentColor ? { '--countdown-accent': accentColor } : {}) } as React.CSSProperties;
  return <motion.div aria-label={ariaLabel} initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className={cn('inline-flex max-w-full flex-col items-center rounded-[1.75rem] border border-border/70 bg-background/75 p-3 shadow-2xl shadow-primary/5 backdrop-blur-xl', compact && 'rounded-2xl p-2', containerClassName, className)} style={style}><div className={cn('grid max-w-full grid-cols-2 items-stretch gap-2 sm:flex sm:flex-wrap sm:justify-center', showSeparators && 'sm:gap-0')}>{visible.map((unit, index) => <React.Fragment key={unit}><motion.div initial={reduced ? false : { opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: reduced ? 0 : index * 0.055, duration: 0.35 }} className={cn('relative flex flex-col items-center justify-center overflow-hidden border border-border/70 bg-muted/45 text-center shadow-sm', sizes[size].unit, unitClassName)}><span className={cn('pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-primary/55 to-transparent', accentClassName)} /><CountdownNumber value={String(Math.max(0, display[unit])).padStart(2, '0')} className={cn('font-bold leading-none tracking-tight text-foreground', sizes[size].number, numberClassName)} /><span className={cn('mt-2 font-semibold uppercase tracking-[0.18em] text-muted-foreground', sizes[size].label, labelClassName)}>{labels[unit]}</span></motion.div>{showSeparators && index < visible.length - 1 && <span className="hidden items-center px-2 text-2xl font-semibold text-muted-foreground/50 sm:flex" aria-hidden>{separator}</span>}</React.Fragment>)}</div><AnimatePresence>{complete && completionMessage && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 text-sm font-medium text-primary">{completionMessage}</motion.p>}</AnimatePresence></motion.div>;
}

export default AnimatedCountdown;
