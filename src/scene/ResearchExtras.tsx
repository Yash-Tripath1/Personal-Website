import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Shared } from "./Extras";
import { moonFragment } from "./researchShaders";
import { planetVertex } from "./shaders";

const dust = /* glsl */ `
varying vec3 vObjPos;
uniform sampler2D uWeather;
void main() {
  float r = length(vObjPos.xy);
  float bands = texture2D(uWeather,vec2(.12,.15+(r-2.9)*.66)).r;
  float dust = smoothstep(3.03,3.34,r)*(1.-smoothstep(3.68,3.88,r));
  dust *= (.11+.76*bands)*(.79+.21*sin(294.*r));
  dust *= smoothstep(.0,.04,abs(r-3.62));
  dust += .54*exp(-abs(r-3.94)*108.) + .28*exp(-abs(r-2.98)*92.);
  float light = .48+.56*smoothstep(-3.,3.,-vObjPos.x);
  light *= 1.-.75*smoothstep(.4,2.1,vObjPos.x)*smoothstep(.0,1.7,vObjPos.y);
  gl_FragColor = vec4(vec3(.47,.69,.94)*light,dust);
  #include <colorspace_fragment>
}
`;

export function ResearchExtras({
  pulse,
  weather,
  pair,
}: Pick<Shared, "pulse"> & { weather: THREE.Texture; pair: boolean }) {
  const first = useRef<THREE.Mesh>(null!);
  const second = useRef<THREE.Mesh>(null!);
  const phase = useRef(0);
  const uniforms = useMemo(() => ({ uWeather: { value: weather } }), [weather]);
  useFrame((_, dt) => {
    phase.current += Math.min(0.06, dt) * (0.115 + pulse.current * 2.6);
    const a = phase.current + (pair ? 0.32 : 2.74);
    first.current.position.set(Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0);
    first.current.rotation.y = a;
    if (pair) {
      const b = 3.69 + phase.current * 0.74;
      second.current.position.set(Math.cos(b) * 4.28, Math.sin(b) * 4.28, 0);
      second.current.rotation.y = b;
    }
  });
  return (
    <group rotation={[0, 0, pair ? -0.44 : 0.33]}>
      <group rotation={[1.22, 0, 0]}>
        {pair && (
          <mesh>
            <ringGeometry args={[2.91, 4.03, 160]} />
            <shaderMaterial
              uniforms={uniforms}
              vertexShader={planetVertex}
              fragmentShader={dust}
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
        <mesh ref={first}>
          <sphereGeometry args={[pair ? 0.225 : 0.34, 32, 24]} />
          <shaderMaterial uniforms={uniforms} vertexShader={planetVertex} fragmentShader={moonFragment} />
        </mesh>
        {pair && (
          <mesh ref={second}>
            <sphereGeometry args={[0.34, 32, 24]} />
            <shaderMaterial uniforms={uniforms} vertexShader={planetVertex} fragmentShader={moonFragment} />
          </mesh>
        )}
      </group>
    </group>
  );
}
