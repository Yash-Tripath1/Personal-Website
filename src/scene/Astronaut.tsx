import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { on, toast } from "../lib/bus";
import { sfx } from "../lib/audio";
import { state } from "../lib/state";

type XYZ = [number, number, number];
const white = 0xe0e3e6,
  fabric = 0xd1d3d5,
  slate = 0x384254,
  gray = 0x848b91,
  black = 0x151824,
  red = 0xaf3022,
  gold = 0xc09452;
const pi = Math.PI;
const { sin, cos } = Math;

// Batch rigid components by joint, including the many seams and fasteners.
class Parts {
  pieces: T.BufferGeometry[] = [];
  add(geo: T.BufferGeometry, at: XYZ, color: number, rotation: XYZ = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new T.Color(color);
    const n = g.getAttribute("position").count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    g.deleteAttribute("uv");
    g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
    g.translate(...at);
    this.pieces.push(g);
  }
  box(at: XYZ, size: XYZ, color = white, r = 0.018, rotation?: XYZ) {
    this.add(new RoundedBoxGeometry(...size, 1, r), at, color, rotation);
  }
  ball(at: XYZ, size: XYZ, color = white, rotation?: XYZ) {
    this.add(new T.SphereGeometry(1, 24, 14).scale(...size), at, color, rotation);
  }
  ring(at: XYZ, r: number, h: number, color: number, rotation?: XYZ) {
    this.add(new T.CylinderGeometry(r, r, h, 32), at, color, rotation);
  }
  hose(path: XYZ[], r: number, color: number) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
    this.add(new T.TubeGeometry(curve, 56, r, 10, false), [0, 0, 0], color);
  }
  // Undulating seams, a soft bulge between cuffs and shallow diagonal folds.
  cloth(at: XYZ, length: number, top: number, bottom: number, phase = 0, depth = 1) {
    const rows = 44,
      sides = 28;
    const points: number[] = [],
      idx: number[] = [],
      dye: number[] = [];
    const base = new T.Color(fabric);
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      for (let i = 0; i < sides; i++) {
        const a = (i * 2 * pi) / sides;
        const fold = t * 42 + phase + 1.35 * sin(2 * a + t * 5) + 0.92 * cos(a - 3 * t);
        const ridge = 0.055 * sin(fold) + 0.03 * cos(fold * 1.86) + 0.024 * sin(6 * a + 13 * t);
        const r = T.MathUtils.lerp(top, bottom, t) * (1 + sin(pi * t) * (0.104 + ridge));
        points.push(cos(a) * r, -t * length, sin(a) * r * depth);
        const ao = 0.73 + 0.27 * Math.pow(sin(pi * t), 0.36) + ridge * 1.1;
        dye.push(base.r * ao, base.g * ao, base.b * ao);
        const k = j * sides + i,
          b = j * sides + ((i + 1) % sides);
        if (j < rows) idx.push(k, b, k + sides, b, b + sides, k + sides);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(dye, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.translate(...at);
    this.pieces.push(g.toNonIndexed());
  }
  build() {
    const mesh = new T.Mesh(
      mergeGeometries(this.pieces),
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 }),
    );
    this.pieces = [];
    return mesh;
  }
}

function helmet() {
  const p = new Parts();
  p.ball([0, 0, 0], [0.646, 0.646, 0.62]);
  p.box([0, 0.581, -0.02], [0.79, 0.15, 0.47], fabric, 0.065);
  for (const s of [-1, 1]) {
    p.box([s * 0.552, 0.144, 0], [0.214, 0.54, 0.52], fabric, 0.075);
    p.box([s * 0.564, 0.305, 0.245], [0.195, 0.227, 0.128], slate, 0.05);
    p.ring([s * 0.564, 0.304, 0.32], 0.078, 0.065, gray, [pi / 2, 0, 0]);
    p.ring([s * 0.564, 0.304, 0.358], 0.056, 0.014, 0xffefc4, [pi / 2, 0, 0]);
    p.ring([s * 0.643, -0.062, 0.015], 0.158, 0.059, gray, [0, 0, pi / 2]);
    p.ring([s * 0.68, -0.062, 0.015], 0.126, 0.027, white, [0, 0, pi / 2]);
  }
  p.ball([0, -0.035, 0.183], [0.628, 0.585, 0.506], slate);
  p.ball([0, -0.04, 0.207], [0.612, 0.56, 0.506], gold);
  p.ball([0, -0.04, 0.229], [0.598, 0.538, 0.5], black);
  const head = p.build();
  // View-dependent gold coating reflecting a bright horizon and a far sun.
  const visor = new T.Mesh(
    new T.SphereGeometry(1, 64, 40),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 vN;void main(){vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 vN;
 void main(){
   vec3 n=normalize(vN);
   vec3 r=reflect(vec3(0.,0.,-1.),n);
   float line=r.y+.07+r.x*.21+.16*r.x*r.x;
   float sun=max(0.,dot(r,normalize(vec3(-.81,.45,.55))));
   float rim=1.-max(.0,n.z);
   vec3 c=mix(vec3(.24,.082,.021),vec3(.066,.033,.026),smoothstep(-.4,.48,line));
   c+=vec3(.83,.37,.087)*exp(-abs(line)*4.);
   c+=vec3(.82,.79,.57)*exp(-abs(line)*74.);
   c+=vec3(.8,.56,.29)*(pow(sun,9.)+.9*pow(sun,110.));
   c+=vec3(.78,.55,.24)*pow(rim,2.);
   c+=vec3(.21,.25,.46)*smoothstep(.0,.83,r.x)*smoothstep(.2,.97,r.y);
   gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  visor.position.set(0, -0.041, 0.255);
  visor.scale.set(0.583, 0.516, 0.508);
  head.add(visor);
  return head;
}
function torso() {
  const p = new Parts();
  // Life support pack, insulation cover, antenna and service panel.
  p.box([0, 0.68, -0.61], [1.51, 2.16, 0.76], white, 0.11);
  p.box([0, 0.73, -0.986], [1.31, 1.98, 0.105], fabric, 0.05);
  p.box([0, 1.93, -0.6], [1.42, 0.44, 0.71], fabric, 0.084);
  for (const y of [1.7, 1.78, -0.16]) p.box([0, y, -0.62], [1.53, 0.049, 0.76], gray);
  p.ring([0.61, 2.35, -0.57], 0.019, 0.75, slate);
  p.ring([0.61, 2.731, -0.57], 0.03, 0.065, white);
  p.cloth([0, 1.37, 0], 1.62, 0.684, 0.541, 2, 0.68);
  p.box([0, 1.05, 0], [1.28, 1.18, 0.92], white, 0.28);
  p.ball([0, -0.1, 0], [0.66, 0.43, 0.46], fabric);
  for (const [y, r, h, color] of [
    [1.55, 0.56, 0.11, fabric],
    [1.64, 0.53, 0.074, slate],
    [1.7, 0.535, 0.055, gray],
    [1.76, 0.496, 0.071, black],
  ]) {
    p.ring([0, y, 0], r, h, color);
  }
  for (const s of [-1, 1]) {
    p.box([s * 0.465, 1.17, 0.409], [0.137, 0.83, 0.128], gray, 0.02, [0, 0, -s * 0.27]);
    p.box([s * 0.465, 1.17, 0.431], [0.112, 0.8, 0.126], fabric, 0.018, [0, 0, -s * 0.27]);
    p.box([s * 0.691, 0.7, -0.65], [0.18, 1.24, 0.6], fabric, 0.07);
    for (let i = 0; i < 5; i++) p.box([s * 0.784, 1.12 - i * 0.079, -0.64], [0.012, 0.033, 0.39], slate);
    p.box([s * 0.482, 0.115, 0.318], [0.294, 0.35, 0.25], white, 0.055);
    for (let j = 0; j < 2; j++) {
      const x = s * (0.19 + 0.246 * j),
        y = 0.173 + 0.078 * j;
      p.ring([x, y, 0.477], 0.122, 0.113, slate, [pi / 2, 0, 0]);
      p.ring([x, y, 0.547], 0.094, 0.06, j ? gray : s > 0 ? red : 0x3464a1, [pi / 2, 0, 0]);
      p.ring([x, y, 0.589], 0.063, 0.058, black, [pi / 2, 0, 0]);
    }
    p.hose(
      [
        [s * 0.44, 0.25, 0.6],
        [s * 0.52, 0.04, 0.659],
        [s * 0.74, -0.078, 0.37],
        [s * 0.82, 0.04, -0.2],
        [s * 0.65, 0.44, -0.48],
      ],
      0.053,
      gray,
    );
    p.hose(
      [
        [s * 0.19, 0.16, 0.61],
        [s * 0.236, -0.13, 0.62],
        [s * 0.56, -0.26, 0.42],
        [s * 0.76, -0.114, -0.063],
        [s * 0.667, 0.22, -0.51],
      ],
      0.044,
      white,
    );
  }
  p.box([0, 0.974, 0.48], [1.01, 0.61, 0.29], slate, 0.067);
  p.box([0, 0.994, 0.539], [0.96, 0.588, 0.34], fabric, 0.05);
  p.box([0, 1.263, 0.551], [0.802, 0.105, 0.316], slate, 0.027);
  p.box([0, 1.112, 0.716], [0.777, 0.172, 0.037], slate);
  for (let i = 0; i < 6; i++)
    p.box([-0.285 + i * 0.112, 1.115, 0.737], [0.07, 0.044, 0.016], i === 5 ? 0x93fdcc : gray);
  for (const s of [-1, 1]) {
    p.ring([s * 0.285, 0.861, 0.724], 0.092, 0.064, gray, [pi / 2, 0, 0]);
    p.ring([s * 0.285, 0.861, 0.767], 0.067, 0.061, black, [pi / 2, 0, 0]);
    p.box([s * 0.285, 0.861, 0.805], [0.094, 0.033, 0.02], white, 0.005, [0, 0, s * 0.6]);
  }
  for (let j = 0; j < 3; j++) p.box([0, 0.815 + j * 0.052, 0.72], [0.218, 0.021, 0.019], slate);
  return p.build();
}
function arm(side: number) {
  const u = new Parts();
  u.ball([0, 0, 0], [0.324, 0.341, 0.32], fabric);
  u.cloth([0, -0.065, 0], 0.835, 0.289, 0.218, side);
  u.ring([0, -0.16, 0], 0.307, 0.085, gray);
  u.ring([0, -0.297, 0], 0.314, 0.101, red);
  u.box([0, -0.526, 0.259], [0.242, 0.212, 0.036], white);
  u.box([0, -0.519, 0.282], [0.183, 0.132, 0.026], 0x284062);
  u.ball([0, -0.517, 0.3], [0.055, 0.055, 0.014], 0x8ccff0);
  u.ring([0, -0.824, 0], 0.231, 0.081, slate);
  const fore = new Parts();
  fore.ball([0, 0, 0], [0.227, 0.237, 0.237], gray);
  fore.cloth([0, 0.015, 0], 0.724, 0.224, 0.168, side + 1);
  fore.ring([0, -0.618, 0], 0.206, 0.091, red);
  fore.ring([0, -0.694, 0], 0.195, 0.069, black);
  fore.ring([0, -0.746, 0], 0.19, 0.055, gray);
  const glove = new Parts();
  glove.ball([0, -0.16, 0], [0.162, 0.235, 0.137], fabric);
  glove.ball([-side * 0.155, -0.227, 0.076], [0.073, 0.145, 0.072], white, [0, 0, -side * 0.61]);
  for (let j = 0; j < 4; j++) {
    const x = side * (j - 1.5) * 0.079,
      y = -0.348 + 0.035 * Math.abs(j - 1);
    glove.ball([x, y, 0.013], [0.046, 0.142, 0.061], white, [-0.24, 0, x * 0.99]);
    glove.ball([x * 1.13, y - 0.102, 0.049], [0.044, 0.075, 0.055], slate, [-0.47, 0, x * 0.99]);
  }
  const shoulder = u.build(),
    elbow = fore.build(),
    hand = glove.build();
  shoulder.add(elbow);
  elbow.position.y = -0.858;
  elbow.add(hand);
  hand.position.y = -0.735;
  return { shoulder, elbow, hand };
}
function leg(side: number) {
  const thigh = new Parts(),
    calf = new Parts();
  thigh.ball([0, 0, 0], [0.334, 0.297, 0.32], fabric);
  thigh.cloth([0, -0.02, 0], 1.15, 0.344, 0.273, side + 3);
  thigh.box([0, -0.572, 0.284], [0.463, 0.571, 0.168], fabric, 0.075);
  thigh.box([0, -0.416, 0.354], [0.472, 0.192, 0.095], white, 0.042);
  thigh.box([0, -0.476, 0.411], [0.11, 0.153, 0.042], gray);
  thigh.ring([0, -1.07, 0], 0.295, 0.095, gray);
  calf.ball([0, 0, 0], [0.301, 0.304, 0.31], fabric);
  calf.cloth([0, 0, 0], 1.063, 0.278, 0.241, side + 6);
  calf.ring([0, -0.315, 0], 0.314, 0.107, red);
  calf.ring([0, -0.895, 0], 0.276, 0.078, gray);
  calf.box([0, -1.155, 0.088], [0.57, 0.531, 0.756], gray, 0.126);
  calf.box([0, -1.226, 0.215], [0.587, 0.377, 1.003], fabric, 0.121);
  calf.box([0, -1.412, 0.215], [0.604, 0.117, 1.049], slate, 0.045);
  for (let i = 0; i < 9; i++) calf.box([0, -1.482, -0.211 + i * 0.102], [0.51, 0.048, 0.063], black);
  const hip = thigh.build(),
    knee = calf.build();
  hip.add(knee);
  knee.position.y = -1.11;
  return { hip, knee };
}
function buildSuit() {
  const body = torso(),
    head = helmet();
  head.position.y = 2.189;
  body.add(head);
  const limbs = [-1, 1].map((side) => {
    const { shoulder, elbow, hand } = arm(side);
    const { hip, knee } = leg(side);
    shoulder.position.set(side * 0.75, 1.288, -0.006);
    hip.position.set(side * 0.348, -0.212, 0);
    body.add(hip, shoulder);
    return { side, hip, knee, shoulder, elbow, hand };
  });
  return { body, head, limbs };
}

export function ContactAstronaut() {
  const { body, head, limbs } = useMemo(buildSuit, []);
  const root = useRef<T.Group>(null!);
  const start = useRef(-10);
  function wave() {
    const now = performance.now() / 1000;
    if (now - start.current < 1.2) return;
    start.current = now;
    sfx("wave");
    toast("Hello from orbit!");
  }
  useEffect(() => on("astro-wave", wave), []);
  useEffect(
    () => () =>
      body.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      }),
    [body],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const elapsed = performance.now() / 1000 - start.current;
    const lift = T.MathUtils.smoothstep(elapsed, 0, 0.51) * (1 - T.MathUtils.smoothstep(elapsed, 2.2, 2.94));
    root.current.rotation.set(
      0.022 + state.tilt + 0.08 * sin(t * 0.66),
      -0.53 + state.spin + 0.2 * sin(t * 0.36),
      0.345 + 0.097 * sin(t * 0.72),
      "ZXY",
    );
    root.current.position.y = 0.19 * sin(0.96 * t);
    head.rotation.set(-0.03 + 0.083 * cos(t), 0.17 + 0.138 * sin(0.8 * t) + 0.26 * lift, 0);
    for (const { side, hip, knee, shoulder, elbow, hand } of limbs) {
      const up = side > 0 ? lift : 0;
      const bend = 0.77 + side * 0.29 + 0.086 * sin(t * 0.67);
      hip.rotation.set(-bend, side * 0.108, side * 0.131);
      knee.rotation.x = bend * 1.38 + 0.14;
      shoulder.rotation.set(-0.25 + 0.066 * sin(t), 0, side * (0.47 + 0.087 * cos(t * 0.86) + up * 0.86));
      elbow.rotation.set(-0.69 - 0.129 * sin(t) + 0.59 * up, 0, side * (0.015 + up * (1.56 + 0.12 * sin(elapsed * 8))));
      hand.rotation.set(-0.17, side * 0.2, side * (0.041 + up * (0.21 + 0.36 * sin(elapsed * 8))));
    }
  });
  return (
    <>
      <directionalLight color="#87b8ff" position={[3, 2, -4]} intensity={4.6} />
      <directionalLight color="#ffe4bc" position={[-4, 3, 0]} intensity={1.06} />
      <group
        ref={root}
        scale={1.04}
        onClick={(e) => {
          e.stopPropagation();
          if (!state.dragged) wave();
        }}
      >
        <primitive object={body} />
      </group>
    </>
  );
}
