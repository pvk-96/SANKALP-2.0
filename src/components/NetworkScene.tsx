import { Canvas, useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Group, Mesh } from 'three';
import { prefersReducedMotion, ScrollTrigger } from '../lib/motion';
import Threads from './reactbits/Threads';

const nodes: Array<[number, number, number, number]> = [
  [-1.35, 0.72, 0.1, 0.12], [-0.58, 0.18, 0.35, 0.2], [0.28, 0.82, -0.18, 0.15], [1.22, 0.34, 0.1, 0.1],
  [-1.1, -0.62, -0.12, 0.16], [-0.18, -0.58, 0.12, 0.11], [0.74, -0.3, -0.2, 0.2], [1.45, -0.86, 0.18, 0.1],
  [-0.02, 0.08, -0.52, 0.08], [0.68, 0.94, 0.48, 0.08], [-1.58, -0.05, 0.55, 0.08], [1.05, -0.02, 0.62, 0.07],
];
const links: Array<[number, number]> = [[0,1],[1,2],[2,3],[0,4],[1,4],[1,5],[2,6],[3,6],[4,5],[5,6],[6,7],[1,8],[2,9],[0,10],[3,11]];

function SceneGraph() {
  const root = useRef<Group>(null);
  const nodeRefs = useRef<Array<Mesh | null>>([]);
  const progress = useRef(0);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const trigger = ScrollTrigger.create({
      trigger: '#about',
      start: 'top bottom',
      endTrigger: '#register',
      end: 'bottom top',
      scrub: 1,
      onUpdate: (self) => { progress.current = self.progress; },
    });
    return () => trigger.kill();
  }, [reduced]);

  useFrame((state, delta) => {
    if (!root.current) return;
    const drift = reduced ? 0 : state.pointer.x * 0.04;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, drift + progress.current * 0.2, 1.8, delta);
    root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, progress.current * -0.12, 1.8, delta);
    root.current.position.z = THREE.MathUtils.damp(root.current.position.z, progress.current * -0.28, 1.6, delta);
    nodeRefs.current.forEach((node, index) => {
      if (!node) return;
      const active = index % 4 === 0;
      const target = active ? 1.8 + progress.current * 1.2 : 0.25 + progress.current * 0.12;
      const material = node.material as THREE.MeshStandardMaterial;
      material.emissiveIntensity = THREE.MathUtils.damp(material.emissiveIntensity, target, 2.2, delta);
    });
  });

  return (
    <group ref={root} rotation={[0.02, -0.18, 0]}>
      {links.map(([from, to]) => <Line key={`${from}-${to}`} points={[[nodes[from][0], nodes[from][1], nodes[from][2]], [nodes[to][0], nodes[to][1], nodes[to][2]]]} color="#545650" lineWidth={0.7} transparent opacity={0.55} />)}
      {nodes.map(([x, y, z, size], index) => <mesh key={`${x}-${y}-${z}`} ref={(node) => { nodeRefs.current[index] = node; }} position={[x, y, z]} castShadow>
        <icosahedronGeometry args={[size, 1]} />
        <meshStandardMaterial color={index % 4 === 0 ? '#c6f04c' : '#3a3b38'} emissive={index % 4 === 0 ? '#c6f04c' : '#20211f'} emissiveIntensity={index % 4 === 0 ? 1.8 : 0.25} roughness={0.42} metalness={0.62} />
      </mesh>)}
      <mesh position={[0, 0, -0.55]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.55, 0.55, 0.55]} />
        <meshStandardMaterial color="#20211f" roughness={0.5} metalness={0.76} wireframe />
      </mesh>
    </group>
  );
}

export function NetworkScene() {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 760px), (pointer: coarse)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 760px), (pointer: coarse)');
    const update = () => setMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return <div className="network-environment" aria-hidden="true">
    {mobile ? <Threads className="mobile-threads" color={[0.15, 0.15, 0.14]} accentColor={[0.62, 0.76, 0.22]} lineCount={40} thickness={0.45} softness={1} amplitude={0.8} waves={0.8} speed={0.25} enableMouseInteraction={false} opacity={0.7} paused={prefersReducedMotion()} /> : <Canvas dpr={[1, 1.35]} camera={{ position: [0, 0, 4.4], fov: 38 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
      <ambientLight intensity={1.2} color="#eeeae2" />
      <directionalLight position={[-3, 4, 4]} intensity={2.7} color="#fff6e7" />
      <pointLight position={[2, 0, 2]} intensity={1.1} color="#c6f04c" />
      <SceneGraph />
    </Canvas>}
  </div>;
}
