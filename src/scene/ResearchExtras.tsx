import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Shared } from "./Extras";
import { state } from "../lib/state";

// Actual 3D pairings hover just above the graph-covered surface.
export function MatchingExtras({ pulse, index }: Shared & { index: number }) {
  const packets = useRef<(THREE.Mesh | null)[]>([]);
  const nodes = useRef<(THREE.Mesh | null)[]>([]);
  const links = useMemo(() => {
    const permutation = [2, 0, 4, 1, 6, 3, 5];
    return permutation.map((to, i) => {
      const y = (i - 3) * 0.39;
      const yy = (to - 3) * 0.39;
      const a = new THREE.Vector3(-1.12, y, Math.sqrt(2.27 ** 2 - 1.12 ** 2 - y ** 2));
      const b = new THREE.Vector3(1.12, yy, Math.sqrt(2.27 ** 2 - 1.12 ** 2 - yy ** 2));
      const curve = new THREE.CubicBezierCurve3(a, new THREE.Vector3(-0.4, y, 2.66), new THREE.Vector3(0.4, yy, 2.66), b);
      return { a, b, curve, geometry: new THREE.TubeGeometry(curve, 36, 0.009, 4, false) };
    });
  }, []);
  useEffect(() => () => links.forEach(l => l.geometry.dispose()), [links]);
  useFrame(({ clock }) => {
    if (Math.abs(state.current - index) > 1) return;
    const t = clock.elapsedTime;
    links.forEach((l, i) => {
      const packet = packets.current[i];
      if (packet) {
        l.curve.getPoint((t * (0.13 + pulse.current * 0.25) + i / 7) % 1, packet.position);
        packet.scale.setScalar(1 + pulse.current * 1.2);
      }
      for (let j = 0; j < 2; j++) nodes.current[i * 2 + j]?.scale.setScalar(1 + 0.14 * Math.sin(t * 1.7 + i) + pulse.current * 0.5);
    });
  });
  return <group>
    {links.map((l, i) => <group key={i}>
      <mesh geometry={l.geometry}><meshBasicMaterial color={i % 2 ? "#b6f0d2" : "#a9baff"} transparent opacity={0.5} /></mesh>
      {[l.a, l.b].map((p, j) => <group key={j} position={p}>
        <mesh ref={el => { nodes.current[i * 2 + j] = el; }}>
          <icosahedronGeometry args={[0.065, 1]} />
          <meshBasicMaterial color={j ? "#ffc2d9" : "#94d6ff"} />
        </mesh>
        <mesh><sphereGeometry args={[0.10, 12, 8]} /><meshBasicMaterial color={j ? "#ffc2d9" : "#94d6ff"} transparent opacity={0.16} depthWrite={false} /></mesh>
      </group>)}
      <mesh ref={el => { packets.current[i] = el; }}>
        <sphereGeometry args={[0.033, 10, 8]} /><meshBasicMaterial color={new THREE.Color("#e5fff5").multiplyScalar(1.8)} />
      </mesh>
    </group>)}
  </group>;
}

// A small population of curved stems. Each responds with a different lag to
// a moving light cue; the click pulse strengthens the visible bend response.
export function BendLabExtras({ pulse, index }: Shared & { index: number }) {
  const stems = useRef<(THREE.Group | null)[]>([]);
  const lamp = useRef<THREE.Mesh>(null!);
  const curve = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(), new THREE.Vector3(0.02, 0.42, 0), new THREE.Vector3(0.22, 0.74, 0)
  ), 16, 0.019, 5, false), []);
  useEffect(() => () => curve.dispose(), [curve]);
  const plants = useMemo(() => Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.39996;
    const r = 0.35 + 0.13 * Math.sqrt(i);
    const x = Math.cos(a) * r, y = 0.6 + Math.sin(a) * r;
    const pos = new THREE.Vector3(x, y, Math.sqrt(2.22 ** 2 - x*x - y*y));
    return { pos, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),pos.clone().normalize()), scale: 0.65 + (i % 4) * 0.12 };
  }), []);
  useFrame(({ clock }, dt) => {
    if (Math.abs(state.current - index) > 1) return;
    const t = clock.elapsedTime;
    lamp.current.position.set(Math.sin(t * 0.26) * 1.5, 2.65, 1.55 + Math.cos(t * 0.26) * 0.28);
    stems.current.forEach((g, i) => {
      if (!g) return;
      const desired = Math.sin(t * 0.26 - (i % 4) * 0.3) * (0.25 + pulse.current * 0.4);
      g.rotation.z += (desired - g.rotation.z) * Math.min(1, dt * (1.5 + (i % 3)));
    });
  });
  return <group>
    <mesh ref={lamp}><sphereGeometry args={[0.095, 16, 12]} /><meshBasicMaterial color={new THREE.Color("#fff0a8").multiplyScalar(2)} /></mesh>
    {plants.map((plant,i) => <group key={i} position={plant.pos} quaternion={plant.q} scale={plant.scale}>
      <group ref={el => { stems.current[i] = el; }}>
        <mesh geometry={curve}><meshStandardMaterial color="#9bd6a7" roughness={0.65} /></mesh>
        <mesh position={[0.10,0.39,0]} rotation={[0.2,0,-0.65]} scale={[0.12,0.25,0.035]}>
          <sphereGeometry args={[1,12,8]} /><meshStandardMaterial color={i%2 ? "#c0e4a1" : "#72cbaa"} roughness={0.7} />
        </mesh>
        <mesh position={[-0.06,0.26,0.01]} rotation={[0.1,0,0.9]} scale={[0.09,0.18,0.03]}>
          <sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#86bd92" roughness={0.7} />
        </mesh>
        <mesh position={[0.22,0.74,0]} scale={[0.07,0.10,0.055]}>
          <sphereGeometry args={[1,12,8]} /><meshStandardMaterial color="#e6edaf" roughness={0.5} />
        </mesh>
      </group>
    </group>)}
  </group>;
}
