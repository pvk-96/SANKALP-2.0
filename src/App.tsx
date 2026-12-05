import { useEffect, useLayoutEffect, useState } from 'react';
import { Hero } from './sections/Hero';
import { ContentSections, RulesAndFaqPage } from './sections/ContentSections';
import './styles/globals.css';
import SwarmCursor from './components/reactbits/SwarmCursor';
import MercuryMinimap from './components/ui/toc-minimap-mercury';
import KineticGrid from './components/ui/kinetic-grid';
import { gsap, prefersReducedMotion, ScrollTrigger } from './lib/motion';

function DesktopSwarmCursor() {
  const [enabled, setEnabled] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 761px) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 761px) and (pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(query.matches && !reduce.matches);
    query.addEventListener('change', update); reduce.addEventListener('change', update);
    return () => { query.removeEventListener('change', update); reduce.removeEventListener('change', update); };
  }, []);
  return enabled ? <div className="swarm-layer" aria-hidden="true"><SwarmCursor count={60} size={1.1} color="#20211f" accentColor="#c6f04c" spread={24} swirl={0.06} speed={0.18} tail={0.06} trail={0.06} wander={0.06} depth={0.15} idle="hide" clickEffect="none" hideCursor={false} lightMode={true} dpr={undefined} children={undefined} style={undefined} /></div> : null;
}

function App() {
  const [path, setPath] = useState(() => typeof window === 'undefined' ? '/' : window.location.pathname);
  useEffect(() => { const onPopState = () => setPath(window.location.pathname); window.addEventListener('popstate', onPopState); return () => window.removeEventListener('popstate', onPopState); }, []);
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const context = gsap.context(() => {
      const sections = gsap.utils.toArray<HTMLElement>('main > section, .rules-page-intro, .rules-page-return');
      sections.forEach((section) => {
        gsap.fromTo(section,
          { y: 44, autoAlpha: 0.82 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.9,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 88%',
              once: true,
            },
          },
        );
      });
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    return () => context.revert();
  }, [path]);
  return <KineticGrid globalColor="default"><DesktopSwarmCursor /><MercuryMinimap />{path === '/rules' ? <RulesAndFaqPage /> : <main><Hero /><ContentSections /></main>}</KineticGrid>;
}

export default App;
