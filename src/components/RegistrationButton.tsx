import { ArrowUpRight } from 'lucide-react';
import { REGISTRATION_FORM_URL } from '../config/event';
import StarBorder from './reactbits/StarBorder';

export function RegistrationButton({ compact = false, location = 'hero' }: { compact?: boolean; location?: 'hero' | 'footer' | 'nav' }) {
  const isPlaceholder = REGISTRATION_FORM_URL.includes('REPLACE_WITH');

  return (
    <StarBorder
      as="a"
      className={`registration-button${compact ? ' registration-button--compact' : ''}`}
      href={REGISTRATION_FORM_URL}
      target="_blank"
      rel="noreferrer"
      aria-label="Register for SANKALP 2.0 in a new tab"
      data-track="register"
      data-track-location={location}
      data-placeholder={isPlaceholder}
      color="#d4622b"
      trailColor="#d4622b"
      backgroundColor="#262f40"
      textColor="#ece8df"
      borderColor="rgba(212, 98, 43, 0.28)"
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
