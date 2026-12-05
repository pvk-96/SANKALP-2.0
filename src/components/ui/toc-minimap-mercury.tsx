import { useEffect, useMemo, useState } from 'react';

type MinimapSection = { id: string; label: string };

export default function MercuryMinimap({ sections, selector = 'section[id]', className = '' }: { sections?: MinimapSection[]; selector?: string; className?: string }) {
  const [items, setItems] = useState<MinimapSection[]>(sections ?? []);
  const [active, setActive] = useState(0);
  const discovered = useMemo(() => sections ?? [], [sections]);
  useEffect(() => {
    if (sections?.length) return;
    setItems(Array.from(document.querySelectorAll<HTMLElement>(selector)).map(element => ({ id: element.id, label: element.dataset.minimapLabel ?? element.id.toUpperCase() })));
  }, [sections, selector]);
  useEffect(() => {
    const update = () => { const line = window.innerHeight * 0.35; let next = 0; items.forEach((item, index) => { const element = document.getElementById(item.id); if (element && element.getBoundingClientRect().top <= line) next = index; }); setActive(next); };
    update(); window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update); return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [items]);
  const visible = sections?.length ? discovered : items;
  if (!visible.length) return null;
  return <nav aria-label="Section navigation" className={`mercury-minimap ${className}`}>{visible.map((item, index) => <button key={item.id} type="button" aria-label={`Jump to ${item.label}`} aria-current={index === active ? 'step' : undefined} onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' })}><span>{item.label}</span><i className={index <= active ? 'is-active' : ''} /></button>)}</nav>;
}
