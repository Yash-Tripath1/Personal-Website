import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { state } from "../lib/state";
import { planetVertex } from "./shaders";

// Work in the planet's tilted equatorial frame so the rings and their shadows
// stay aligned as the camera moves. The weather texture encodes three fields.
const surface = /* glsl */ `
varying vec2 vUv;
varying vec3 vObjPos;
uniform sampler2D weather;
uniform float phase;
uniform float drag;
uniform bool moon;
uniform vec3 lightDir;
uniform vec3 eye;
void main(){
 vec3 n = normalize(vObjPos);
 float mu = max(dot(n,eye),0.);
 float lum = dot(n,lightDir);
 float edge = 1.-mu;
 vec2 uv = vUv+vec2(phase+drag,0.);
 vec3 tex = texture2D(weather,uv).rgb;
 vec3 deep = vec3(.085,.13,.30);
 vec3 blue = vec3(.36,.52,.78);
 vec3 pearl = vec3(.99,.875,.735);
 vec3 autumn = vec3(.81,.395,.248);
 float f = tex.r*.91 + .21*(tex.b-.5);
 vec3 pigment = mix(deep,blue,smoothstep(.04,.39,f));
 pigment = mix(pigment,pearl,smoothstep(.32,.67,f));
 pigment = mix(pigment,autumn,smoothstep(.65,.83,f));
 pigment = mix(pigment,vec3(1.,.81,.65),smoothstep(.82,.99,f));
 pigment *= .83+.32*tex.b;
 if(moon) {
    float rock=tex.g*.65+tex.b*.35;
    pigment = mix(vec3(.18,.18,.24),vec3(.99,.83,.68),rock);
    pigment *= .64+.7*smoothstep(.36,.65,tex.b);
 }
 float day = smoothstep(-.26,.84,lum);
 float light = pow(max(lum,0.),.62);
 vec3 c = pigment*(.075+.32*day+.74*light)*mix(vec3(.37,.49,1.),vec3(1.,.97,.91),day);
 c += vec3(.015,.021,.055) + vec3(.08,.095,.23)*pow(1.-abs(lum),4.);
 if(!moon && n.y<0.) {
   vec3 hit = n - lightDir*n.y/lightDir.y;
   float r = length(hit.xz);
   float shadow = smoothstep(1.22,1.42,r)*(1.-smoothstep(1.78,1.93,r));
   c *= 1.-shadow*.42*day;
 }
 float sun = smoothstep(-.6,1.,lum);
 c += pow(edge,3.)*mix(vec3(.06,.13,.32),vec3(1.,.58,.28),sun)*(.36+sun*.72);
 c += pow(edge,12.)*vec3(.55,.71,1.)*(.27+sun);
 c = mix(c,vec3(.84)+.16*(1.-exp(-6.25*(c-.84))),step(.84,c));
 gl_FragColor=vec4(c,1.);
}`;

const haze = /* glsl */ `
varying vec3 vObjPos;
void main(){
 vec2 p=vObjPos.xy;
 float d=max(length(p)-1.,0.);
 float sun=smoothstep(-.5,1.,dot(normalize(p),vec2(-.77,.64)));
 float aura=(.33*exp(-d*37.)+.18*exp(-d*6.))*(.28+.89*sun);
 float flare=length(p-vec2(-.77,.64));
 vec3 c=mix(vec3(.28,.46,1.),vec3(1.,.76,.54),sun);
 gl_FragColor=vec4(c,(aura+.23*exp(-flare*6.))*(1.-smoothstep(.35,.55,d)));
}
`;
const rings = /* glsl */ `
varying vec3 vObjPos;
uniform vec3 lightDir;
void main(){
 vec3 p=vec3(vObjPos.x,0.,-vObjPos.y);
 float r=length(p);
 float s=dot(p,lightDir);
 float dist=length(p-lightDir*s);
 float shade=s<0.?smoothstep(.88,1.12,dist):1.;
 float t = (r-1.18)/.75;

 float freq = fwidth(t);
 float noise=.5+.11*sin(t*48.);
 noise+=(.18*sin(t*222.)+.13*cos(t*152.)+.11*sin(t*308.))*(1.-smoothstep(.004,.022,freq));
 noise+=.09*sin(t*571.)*(1.-smoothstep(.002,.010,freq));
 float alpha = .12*smoothstep(.01,.17,t)+.18*smoothstep(.12,.2,t)+.43*smoothstep(.32,.34,t);
 alpha *= 1.-.53*smoothstep(.68,.71,t);
 alpha *= 1.-smoothstep(.84,.93,t);
 alpha += .18*(1.-smoothstep(.001,.007+freq,abs(t-.966)));
 alpha *= 1.-.96*smoothstep(.631-freq,.639+freq,t)*(1.-smoothstep(.67-freq,.682+freq,t));
 alpha *= 1.-.74*(1.-smoothstep(.002,.013+freq,abs(t-.797)));
 alpha *= .61+noise*.86;
 vec3 light = mix(vec3(.56,.65,.95),vec3(1.,.84,.67),smoothstep(.02,.54,t));
 light += .155*noise;
 light *= .74+.26*smoothstep(-.25,.45,-p.x);
 vec3 c = mix(light*vec3(.21,.22,.35),light,shade);
 gl_FragColor=vec4(c,alpha*(.68+.32*shade));
}`;

export function Saturn({ weather }: { weather: THREE.Texture }) {
  const body = useRef<THREE.Group>(null!);
  const uniforms = useMemo(
    () => ({
      drag: { value: 0 },
      weather: { value: weather },
      phase: { value: 0 },
      moon: { value: false },
      lightDir: { value: new THREE.Vector3(-0.43, 0.87, 0.17).normalize() },
      eye: { value: new THREE.Vector3() },
    }),
    [weather],
  );
  const rock = useMemo(
    () => ({
      ...uniforms,
      phase: { value: 0.3 },
      moon: { value: true },
      lightDir: { value: new THREE.Vector3(-0.74, 0.59, -0.02).normalize() },
      eye: { value: new THREE.Vector3(0, 0, 1) },
    }),
    [uniforms],
  );
  const moons = useRef<THREE.Group>(null!);
  const inv = useMemo(() => new THREE.Quaternion(), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    body.current.rotation.set(
      0.235 + state.tilt + 0.049 * Math.sin(t * 0.49),
      0,
      0.39 + 0.038 * Math.sin(0.41 * t),
      "ZYX",
    );
    uniforms.eye.value.set(0, 0, 1).applyQuaternion(inv.copy(body.current.quaternion).invert());
    uniforms.phase.value += Math.min(0.06, dt) * 0.012;
    uniforms.drag.value = state.spin / (Math.PI * 2);
    uniforms.phase.value %= 1;
    rock.phase.value = 0.25 + t * 0.022;
    const orbit = t * 0.117;
    moons.current.children[0].position.set(
      -1.18 * Math.cos(orbit) + 0.07,
      0.79 - 0.27 * Math.sin(orbit),
      1.24 * Math.sin(orbit),
    );
    moons.current.children[1].position.set(
      1.27 * Math.cos(orbit * 0.78),
      -0.67 - 0.19 * Math.sin(orbit * 0.78),
      -1.28 * Math.sin(orbit * 0.78),
    );
    moons.current.children[2].position.set(
      1.49 * Math.cos(orbit * 1.13),
      -0.49 + 0.32 * Math.sin(orbit * 1.13),
      1.54 * Math.sin(orbit * 1.13),
    );
  });
  return (
    <>
      <mesh position={[0, 0, -1.9]}>
        <planeGeometry args={[3.1, 3.1]} />
        <shaderMaterial
          vertexShader={planetVertex}
          fragmentShader={haze}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <group ref={body}>
        <mesh>
          <sphereGeometry args={[1, 160, 96]} />
          <shaderMaterial vertexShader={planetVertex} fragmentShader={surface} uniforms={uniforms} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.18, 1.94, 320]} />
          <shaderMaterial
            vertexShader={planetVertex}
            fragmentShader={rings}
            uniforms={uniforms}
            side={THREE.DoubleSide}
            transparent
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={moons}>
        {[
          [-1.12, 0.86, 0.108],
          [1.18, -0.62, 0.157],
          [1.46, -0.48, 0.037],
        ].map(([x, y, r]) => (
          <mesh key={x} position={[x, y, 0.32]}>
            <sphereGeometry args={[r, 48, 32]} />
            <shaderMaterial vertexShader={planetVertex} fragmentShader={surface} uniforms={rock} />
          </mesh>
        ))}
      </group>
    </>
  );
}
