import { ArrowDownRight, CalendarDays, MapPin } from 'lucide-react';
import { eventConfig } from '../config/event';
import { RegistrationButton } from '../components/RegistrationButton';
import ParticleText from '../components/reactbits/ParticleText';
import TechText from '../components/reactbits/TechText';

export function Hero() {
  return (
    <section className="hero" id="top" data-spine="Start" aria-labelledby="hero-title">
      <div className="hero__copy">
        <h1 id="hero-title" className="sr-only">SANKALP 2.0</h1>
        <div className="hero__wordmark" aria-hidden="true"><ParticleText text="SANKALP 2.0" particleSize={2} density={4} color="#fffdf5" highlightColor="#fffdf5" highlightMode="motion" shape="circle" intro="gather" trigger="mount" gatherDuration={1600} stagger={420} idleDrift={0.3} glow={false} style={undefined} /></div>
        <div className="hero__collab" aria-label="Organised by MVGR College of Engineering in collaboration with HackerRank">
          <div className="hero__brand-group hero__brand-group--mvgr"><span>Organised by</span><span className="hero__mvgr-mark"><img src="/mvgr-emblem-cream.webp" width="96" height="93" alt="MVGR College of Engineering emblem" decoding="async" /></span></div>
          <span className="hero__brand-divider" aria-hidden="true">×</span>
          <div className="hero__brand-group hero__brand-group--hackerrank"><span>In collab with</span><strong className="hero__partner">HackerRank<i aria-hidden="true" /></strong></div>
        </div>
        <div className="hero__headline" aria-label="Build what matters."><TechText text="Build what matters." fontSize={150} fontWeight={800} color="#ece8df" accentColor="#d4622b" align="center" reveal="letter" specks={8} draggable={false} clickKick={false} intro="none" style={undefined} /></div>
        <div className="hero__prize"><strong>PRIZE POOL: ₹30,000*</strong><span>*The prize pool may increase depending on participant count.</span></div>
        <p className="hero__intro">SANKALP is MVGR’s student-led software hackathon — an intensive offline sprint where ideas become working things.</p>
        <div className="hero__actions"><RegistrationButton /><a className="text-link" href="#about">Explore the event <ArrowDownRight size={16} aria-hidden="true" /></a></div>
      </div>
      <div className="hero__meta"><span><CalendarDays size={14} />{eventConfig.dates}</span><span><MapPin size={14} />{eventConfig.institution}</span></div>
      <div className="hero__scroll" aria-hidden="true"><span>Scroll to enter</span><span className="hero__scroll-line" /></div>
    </section>
  );
}
