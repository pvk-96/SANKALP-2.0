"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Point = { x: number; y: number };
type Ripple = { x: number; y: number; radius: number; opacity: number; born: number };

const CELL_SIZE = 55;
const INFLUENCE_RADIUS = 260;
const MAX_WARP = 24;
const DOT_SPACING = 28;
const LERP_SPEED = 0.08;

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }

function lerpColor(base: { r: number; g: number; b: number; a: number }, active: { r: number; g: number; b: number; a: number }, t: number) {
  return `rgba(${Math.round(lerp(base.r, active.r, t))},${Math.round(lerp(base.g, active.g, t))},${Math.round(lerp(base.b, active.b, t))},${lerp(base.a, active.a, t).toFixed(3)})`;
}

export default function KineticGrid({ children, className, globalColor = "default" }: { children?: ReactNode; className?: string; globalColor?: "default" | "monochrome" }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef<Point>({ x: -9999, y: -9999 });
  const targetMouse = useRef<Point>({ x: -9999, y: -9999 });
  const ripples = useRef<Ripple[]>([]);
  const frameRef = useRef(0);
  const size = useRef({ w: 0, h: 0 });

  const getPoint = useCallback((gx: number, gy: number, col: number, row: number, cols: number, rows: number) => {
    const edge = Math.min(col / 1.5, (cols - 1 - col) / 1.5, row / 1.5, (rows - 1 - row) / 1.5, 1);
    const dx = gx - mouse.current.x;
    const dy = gy - mouse.current.y;
    const distance = Math.hypot(dx, dy);
    const proximity = Math.max(0, 1 - distance / INFLUENCE_RADIUS) * edge * edge;
    let rx = 0; let ry = 0;
    for (const ripple of ripples.current) {
      const rdx = gx - ripple.x; const rdy = gy - ripple.y;
      const rd = Math.hypot(rdx, rdy); const diff = rd - ripple.radius;
      if (Math.abs(diff) < 55) {
        const strength = (1 - Math.abs(diff) / 55) * ripple.opacity * 18 * edge;
        const angle = Math.atan2(rdy, rdx);
        const sign = diff < 0 ? -1 : 1;
        rx += Math.cos(angle) * strength * sign * -1;
        ry += Math.sin(angle) * strength * sign * -1;
      }
    }
    if (distance > 0 && distance < INFLUENCE_RADIUS) {
      const eased = (1 - distance / INFLUENCE_RADIUS) ** 2 * Math.min(1, distance / 60);
      const amount = eased * MAX_WARP * edge * edge;
      const angle = Math.atan2(dy, dx);
      return { x: gx - Math.cos(angle) * amount + rx, y: gy - Math.sin(angle) * amount + ry, proximity };
    }
    return { x: gx + rx, y: gy + ry, proximity };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const theme = globalColor === "monochrome"
      ? { bg: "#000000", active: { r: 255, g: 255, b: 255, a: 0.9 }, node: { r: 255, g: 255, b: 255, a: 1 }, glow: "255,255,255" }
      : { bg: "#eeeae2", active: { r: 198, g: 240, b: 76, a: 0.9 }, node: { r: 32, g: 33, b: 31, a: 0.88 }, glow: "198,240,76" };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      size.current = { w: window.innerWidth, h: window.innerHeight };
      canvas.width = size.current.w * dpr; canvas.height = size.current.h * dpr;
      canvas.style.width = `${size.current.w}px`; canvas.style.height = `${size.current.h}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const onMove = (event: MouseEvent) => { targetMouse.current = { x: event.clientX, y: event.clientY }; };
    const onClick = (event: MouseEvent) => { if (!reduced) ripples.current.push({ x: event.clientX, y: event.clientY, radius: 0, opacity: 1, born: performance.now() }); };
    resize(); window.addEventListener("resize", resize); window.addEventListener("mousemove", onMove); window.addEventListener("click", onClick);
    const draw = (now: number) => {
      const { w, h } = size.current;
      mouse.current.x = lerp(mouse.current.x, targetMouse.current.x, LERP_SPEED); mouse.current.y = lerp(mouse.current.y, targetMouse.current.y, LERP_SPEED);
      context.clearRect(0, 0, w, h); context.fillStyle = theme.bg; context.fillRect(0, 0, w, h);
      context.fillStyle = "rgba(32,33,31,.08)";
      for (let x = DOT_SPACING / 2; x < w; x += DOT_SPACING) for (let y = DOT_SPACING / 2; y < h; y += DOT_SPACING) { context.beginPath(); context.arc(x, y, .7, 0, Math.PI * 2); context.fill(); }
      for (let i = ripples.current.length - 1; i >= 0; i--) { const ripple = ripples.current[i]; const age = (now - ripple.born) / 1000; ripple.radius = Math.max(0, age * 400); ripple.opacity = Math.max(0, 1 - age * 1.2); if (!ripple.opacity) ripples.current.splice(i, 1); }
      const cols = Math.max(2, Math.ceil(w / CELL_SIZE)) + 1; const rows = Math.max(2, Math.ceil(h / CELL_SIZE)) + 1; const cellW = w / (cols - 1); const cellH = h / (rows - 1);
      const points: Point[][] = []; const proximity: number[][] = [];
      for (let row = 0; row < rows; row++) { points[row] = []; proximity[row] = []; for (let col = 0; col < cols; col++) { const point = getPoint(col * cellW, row * cellH, col, row, cols, rows); points[row][col] = point; proximity[row][col] = point.proximity; } }
      const segment = (a: Point, b: Point, pa: number, pb: number) => { const t = ((pa + pb) / 2) ** 2 * (3 - 2 * ((pa + pb) / 2)); context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.strokeStyle = lerpColor({ r: 32, g: 33, b: 31, a: .11 }, theme.active, t); context.lineWidth = lerp(.8, 1.5, t); context.stroke(); };
      context.lineCap = "butt";
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols - 1; col++) segment(points[row][col], points[row][col + 1], proximity[row][col], proximity[row][col + 1]);
      for (let col = 0; col < cols; col++) for (let row = 0; row < rows - 1; row++) segment(points[row][col], points[row + 1][col], proximity[row][col], proximity[row + 1][col]);
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) { const point = points[row][col]; const t = proximity[row][col] ** 2 * (3 - 2 * proximity[row][col]); const radius = lerp(1.8, 3.2, t); if (t > .3) { const glow = context.createRadialGradient(point.x, point.y, radius * .5, point.x, point.y, radius + 6); glow.addColorStop(0, `rgba(${theme.glow},${(t * .3).toFixed(3)})`); glow.addColorStop(1, `rgba(${theme.glow},0)`); context.beginPath(); context.arc(point.x, point.y, radius + 6, 0, Math.PI * 2); context.fillStyle = glow; context.fill(); } context.beginPath(); context.arc(point.x, point.y, radius, 0, Math.PI * 2); context.fillStyle = lerpColor({ r: 255, g: 255, b: 255, a: .2 }, theme.node, t); context.fill(); }
      for (const ripple of ripples.current) { context.beginPath(); context.arc(ripple.x, ripple.y, Math.max(0, ripple.radius), 0, Math.PI * 2); context.strokeStyle = `rgba(${theme.glow},${(ripple.opacity * .28).toFixed(3)})`; context.lineWidth = 1.5; context.stroke(); }
      frameRef.current = requestAnimationFrame(draw);
    };
    frameRef.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frameRef.current); window.removeEventListener("resize", resize); window.removeEventListener("mousemove", onMove); window.removeEventListener("click", onClick); };
  }, [getPoint, globalColor]);

  return <div className={cn("relative min-h-screen w-full overflow-hidden bg-[#eeeae2]", globalColor === "monochrome" && "bg-black", className)}><canvas ref={canvasRef} className="fixed inset-0 z-0 h-full w-full pointer-events-none" aria-hidden="true" /><div className="relative z-10 w-full">{children}</div></div>;
}
