import { ArrowUpRight } from 'lucide-react';
import { REGISTRATION_FORM_URL } from '../config/event';
import StarBorder from './reactbits/StarBorder';

export function RegistrationButton({ compact = false }: { compact?: boolean }) {
  const isPlaceholder = REGISTRATION_FORM_URL.includes('REPLACE_WITH');

  return (
    <StarBorder
      as="a"
      className={`registration-button${compact ? ' registration-button--compact' : ''}`}
      href={REGISTRATION_FORM_URL}
      target="_blank"
      rel="noreferrer"
      aria-label="Register for SANKALP 2.0 in a new tab"
      data-placeholder={isPlaceholder}
      color="#c6f04c"
      trailColor="#c6f04c"
      backgroundColor="#20211f"
      textColor="#eeeae2"
      borderColor="rgba(198, 240, 76, 0.28)"
      duration={4}
      direction="clockwise"
      stars={1}
      trailLength={0.3}
      thickness={1}
      glow={0.25}
      hover="lap"
      sparkle={false}
      clickPulse={false}
      theme="dark"
      style={undefined}
    >
      <span>REGISTER NOW</span>
      <ArrowUpRight size={compact ? 15 : 18} strokeWidth={1.8} aria-hidden="true" />
    </StarBorder>
  );
}
