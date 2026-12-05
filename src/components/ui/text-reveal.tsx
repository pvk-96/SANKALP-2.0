export function TextRevealByWord({ text, className = '' }: { text: string; className?: string }) {
  return <p className={`text-reveal-by-word ${className}`} aria-label={text}>{text}</p>;
}

export default TextRevealByWord;
