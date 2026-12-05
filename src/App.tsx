import { useEffect, useState } from 'react';
import { Hero } from './sections/Hero';
import { ContentSections, RulesAndFaqPage } from './sections/ContentSections';
import './styles/globals.css';

function App() {
  const [path, setPath] = useState(() => typeof window === 'undefined' ? '/' : window.location.pathname);
  useEffect(() => { const onPopState = () => setPath(window.location.pathname); window.addEventListener('popstate', onPopState); return () => window.removeEventListener('popstate', onPopState); }, []);
  useEffect(() => { const refresh = () => { const sections = document.querySelectorAll<HTMLElement>('#main-content section'); sections.forEach((section) => { section.querySelectorAll<HTMLElement>('.section-kicker, .section-copy > p, .countdown-heading > p').forEach((el) => el.setAttribute('data-reveal', 'up')); section.querySelectorAll<HTMLElement>(':scope:not(.rules-section):not(.faq-section) h2').forEach((el) => el.setAttribute('data-split', 'words')); }); document.querySelectorAll<HTMLElement>('.rules-chapters').forEach((group) => { group.setAttribute('data-stagger', '90'); group.querySelectorAll<HTMLElement>(':scope > article').forEach((el) => el.setAttribute('data-reveal', 'up')); }); document.querySelectorAll<HTMLElement>('.hero__prize strong').forEach((el) => { el.setAttribute('data-count', '30000'); el.setAttribute('data-prefix', '₹'); el.setAttribute('data-suffix', '*'); }); document.querySelectorAll<HTMLElement>('a[href="#register"]').forEach((el) => { el.setAttribute('data-track', 'register'); el.setAttribute('data-track-location', el.closest('.registration-footer') ? 'footer' : 'nav'); }); const api = window as Window & { SankalpSpine?: { refresh: () => void }; SankalpScroll?: { refresh: () => void } }; api.SankalpSpine?.refresh(); api.SankalpScroll?.refresh(); }; const first = window.setTimeout(refresh, 50); const second = window.setTimeout(refresh, 400); return () => { window.clearTimeout(first); window.clearTimeout(second); }; }, [path]);
  return <><a className="skip-link" href="#main-content">Skip to content</a>{path === '/rules' ? <main id="main-content"><RulesAndFaqPage /></main> : <main id="main-content"><Hero /><ContentSections /></main>}</>;
}

export default App;
