import { cn } from '@/lib/utils';

export type TextScrollPreset = 'blur-reveal' | 'fade-in' | 'change-color' | 'scale-reveal' | 'slide';

export function TextScrollReveal({ text, label, className = '' }: { text: string; label?: string; preset?: TextScrollPreset; accentColor?: string; dimOpacity?: number; className?: string }) {
  return <section className={cn('text-scroll-reveal', className)}>{label && <span className="section-kicker">{label}</span>}<p className="text-scroll-reveal__text" aria-label={text}>{text}</p></section>;
}

export default TextScrollReveal;
