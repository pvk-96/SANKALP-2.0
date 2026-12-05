import { ArrowDownRight, CalendarDays, MapPin } from 'lucide-react';
import { eventConfig } from '../config/event';
import { RegistrationButton } from '../components/RegistrationButton';
import ParticleText from '../components/reactbits/ParticleText';
import TechText from '../components/reactbits/TechText';

export function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero__copy">
        <h1 id="hero-title" className="sr-only">SANKALP 2.0</h1>
        <div className="hero__wordmark" aria-hidden="true"><ParticleText text="SANKALP 2.0" particleSize={2} density={4} color="#20211f" highlightColor="#c6f04c" highlightMode="motion" shape="circle" intro="gather" trigger="mount" gatherDuration={1600} stagger={420} idleDrift={0.3} glow={false} style={undefined} /></div>
        <div className="hero__collab" aria-label="In collaboration with HackerRank"><span>In collab with</span><strong className="hero__partner">HackerRank<i aria-hidden="true" /></strong></div>
        <div className="hero__headline" aria-label="Build what matters."><TechText text="Build what matters." fontSize={150} fontWeight={800} color="#20211f" accentColor="#c6f04c" align="center" reveal="letter" specks={8} draggable={false} clickKick={false} intro="none" style={undefined} /></div>
        <div className="hero__prize"><strong>PRIZE POOL: ₹30,000*</strong><span>*The prize pool may increase depending on participant count.</span></div>
        <p className="hero__intro">SANKALP is MVGR’s student-led software hackathon — an intensive offline sprint where ideas become working things.</p>
        <div className="hero__actions"><RegistrationButton /><a className="text-link" href="#about">Explore the event <ArrowDownRight size={16} aria-hidden="true" /></a></div>
      </div>
      <div className="hero__meta"><span><CalendarDays size={14} />{eventConfig.dates}</span><span><MapPin size={14} />{eventConfig.institution}</span></div>
      <div className="hero__scroll" aria-hidden="true"><span>Scroll to enter</span><span className="hero__scroll-line" /></div>
    </section>
  );
}
