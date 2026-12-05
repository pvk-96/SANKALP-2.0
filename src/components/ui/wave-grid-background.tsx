import { useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { cn } from '@/lib/utils';

export interface WaveGridBackgroundProps {
  children?: ReactNode;
  className?: string;
  gridSize?: number;
  colorBase?: string;
  colorHigh?: string;
  waveAmplitude?: number;
  waveSpeed?: number;
  autoAnimate?: boolean;
}

export function WaveGridBackground({ children, className, gridSize = 28, colorBase = '#eeeae2', colorHigh = '#c6f04c', waveAmplitude = .5, waveSpeed = 1, autoAnimate = true }: WaveGridBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({ colorBase, colorHigh, waveAmplitude, waveSpeed, autoAnimate });
  propsRef.current = { colorBase, colorHigh, waveAmplitude, waveSpeed, autoAnimate };

  useEffect(() => {
    const container = containerRef.current; const canvas = canvasRef.current; if (!container || !canvas) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 500);
    camera.position.set(0, 17, 18); camera.lookAt(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setClearColor(0, 0);
    scene.add(new THREE.AmbientLight('#ffffff', 1.7));
    const light = new THREE.DirectionalLight('#ffffff', 3); light.position.set(-8, 14, 8); scene.add(light);
    const spacing = .72; const extent = (gridSize - 1) * spacing; const count = gridSize * gridSize;
    const geometry = new THREE.BoxGeometry(.5, 1.1, .5);
    const material = new THREE.MeshStandardMaterial({ color: colorBase, roughness: .62, metalness: .08 });
    const mesh = new THREE.InstancedMesh(geometry, material, count); scene.add(mesh);
    const dummy = new THREE.Object3D(); const base = Array.from({ length: count }, (_, index) => { const x = (index % gridSize) * spacing - extent / 2; const z = Math.floor(index / gridSize) * spacing - extent / 2; return { x, z, phase: Math.random() * Math.PI * 2 }; });
    const pointer = new THREE.Vector2(); const targetPointer = new THREE.Vector2(); const clock = new THREE.Clock(); let raf = 0; let visible = true; let lastRipple = 0;
    const onPointerMove = (event: PointerEvent) => { const rect = canvas.getBoundingClientRect(); targetPointer.set((event.clientX - rect.left) / rect.width * 2 - 1, (event.clientY - rect.top) / rect.height * 2 - 1); lastRipple = clock.elapsedTime; };
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    const resize = () => { const width = Math.max(1, container.clientWidth); const height = Math.max(1, container.clientHeight); camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); };
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(container); resize();
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }); visibility.observe(container);
    function frame() { raf = 0; if (!visible || document.hidden) return; const elapsed = clock.getElapsedTime(); const p = propsRef.current; pointer.lerp(targetPointer, .035); const rippleAge = elapsed - lastRipple; for (let i = 0; i < base.length; i++) { const point = base[i]; const dx = point.x / extent - pointer.x * .45; const dz = point.z / extent + pointer.y * .45; const distance = Math.sqrt(dx * dx + dz * dz); const ripple = Math.sin(distance * 26 - elapsed * 4 * p.waveSpeed) * Math.exp(-distance * 2.5) * p.waveAmplitude; const idle = p.autoAnimate ? Math.sin(elapsed * .55 + point.phase) * .05 : 0; const height = Math.max(.08, 1 + ripple * (rippleAge < 2 ? 1 : .25) + idle); dummy.position.set(point.x, height * .28, point.z); dummy.scale.set(1, height, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); } mesh.instanceMatrix.needsUpdate = true; material.color.lerp(new THREE.Color(p.colorBase), .08); renderer.render(scene, camera); raf = requestAnimationFrame(frame); }
    const onVisibility = () => { if (document.hidden) cancelAnimationFrame(raf); else if (visible) raf = requestAnimationFrame(frame); }; document.addEventListener('visibilitychange', onVisibility); raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVisibility); canvas.removeEventListener('pointermove', onPointerMove); resizeObserver.disconnect(); visibility.disconnect(); geometry.dispose(); material.dispose(); renderer.dispose(); };
  }, [gridSize]);
  return <div ref={containerRef} className={cn('relative h-full w-full overflow-hidden', className)}><canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />{children && <div className="pointer-events-none absolute inset-0">{children}</div>}</div>;
}

export default WaveGridBackground;
