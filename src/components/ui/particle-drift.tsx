import { useEffect, useRef, type CSSProperties } from 'react';

export type ParticleDriftProps = { speed?: number; density?: number; opacity?: number; className?: string; style?: CSSProperties };

export default function ParticleDrift({ speed = .35, density = .55, opacity = .18, className = '', style }: ParticleDriftProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const context = canvas.getContext('2d'); if (!context) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const particles: Array<{ x: number; y: number; vy: number; alpha: number }> = [];
    let width = 1; let height = 1; let ratio = 1; let raf = 0; let visible = true;
    const resize = () => { const rect = canvas.getBoundingClientRect(); width = rect.width; height = rect.height; ratio = Math.min(window.devicePixelRatio || 1, 1.5); canvas.width = width * ratio; canvas.height = height * ratio; context.setTransform(ratio, 0, 0, ratio, 0, 0); const count = Math.max(18, Math.round(width * height / 22000 * density)); particles.length = 0; for (let i = 0; i < count; i++) particles.push({ x: Math.random() * width, y: Math.random() * height, vy: .08 + Math.random() * .24, alpha: .2 + Math.random() * .65 }); draw(); };
    const draw = () => { context.clearRect(0, 0, width, height); context.fillStyle = '#c6f04c'; particles.forEach(p => { if (!reduced && visible) { p.y += p.vy * speed; if (p.y > height + 8) { p.y = -8; p.x = Math.random() * width; } } context.globalAlpha = p.alpha * opacity; context.fillRect(p.x, p.y, 1, 1); }); context.globalAlpha = 1; if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(draw); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !raf && !reduced) raf = requestAnimationFrame(draw); }); observer.observe(canvas);
    const onVisibility = () => { if (document.hidden) cancelAnimationFrame(raf); else if (visible && !reduced) raf = requestAnimationFrame(draw); };
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas); document.addEventListener('visibilitychange', onVisibility); resize();
    return () => { cancelAnimationFrame(raf); observer.disconnect(); resizeObserver.disconnect(); document.removeEventListener('visibilitychange', onVisibility); };
  }, [density, opacity, speed]);
  return <canvas ref={canvasRef} aria-hidden="true" className={`particle-drift ${className}`} style={style} />;
}
