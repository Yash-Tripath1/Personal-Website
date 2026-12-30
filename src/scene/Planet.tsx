import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Project } from "../data/projects";
import { PLANET_R } from "../lib/layout";
import { state } from "../lib/state";
import { on, emit, toast } from "../lib/bus";
import { sfx } from "../lib/audio";
import { atmoFragment, atmoVertex, planetFragment, planetVertex } from "./shaders";
import { researchFragment } from "./researchShaders";
import { MatchingExtras, BendLabExtras } from "./ResearchExtras";
import { auraFromWord, lettersTexture } from "./textures";
import {
  ForgeExtras,
  KlarExtras,
  MemoirExtras,
  RoadExtras,
  SurfExtras,
  VerseExtras,
  VeyraExtras,
  VyntExtras,
  type Shared,
} from "./Extras";

const dummyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
dummyTex.needsUpdate = true;

// a planet ignores further clicks for this long after one registers
const CLICK_COOLDOWN_MS = 900;

const rand = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const MESSAGES: Record<string, string[]> = {
  matching: ["Four policies. 2,880 episodes."],
  bendlab: ["Similar behaviour does not uniquely identify parameters."],
  surfgambit: ["parse, layout, paint ✓", "re-rendering the world…", "<html> loading…"],
  vynt: ["say cheese 📸", "click! ✨", "y2k forever 💿"],
  memoir: ["did u eat?? 🍜", "lol remember that trip 😭", "ok but sending this to the scrapbook 📎", "goodnight 🌙"],
  klar: ["Hallo! 👋", "Guten Tag!", "Wie geht's? 🌿", "Alles klar!"],
  roadsos: ["Demo beacon activated", "Test signal received"],
  shakespeare: [
    "Shall I compare thee to a cloudy sky?",
    "What light through yonder window breaks…",
    "Good night, good night! Parting is such sweet code.",
    "The lady doth compile too much, methinks.",
  ],
  forge: ["stamp! 🖌️", "flow engine: on", "exporting to Krita…"],
};

export function Planet({ index, project, weather }: { index: number; project: Project; weather: THREE.Texture }) {
  const clock = useThree((s) => s.clock);

  const research = project.id === "matching" || project.id === "bendlab";
  const root = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.Mesh>(null!);
  const hover = useRef(0);
  const hovering = useRef(false);
  const pulse = useRef(0);
  const modeAcc = useRef(0);
  const lastWord = useRef("");
  const lastClick = useRef(-1e9);

  const colors = useMemo(() => project.colors.map((c) => new THREE.Color(c)), [project]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uType: { value: project.type },
      uHover: { value: 0 },
      uPulse: { value: 0 },
      uFreq: { value: 1 },
      uForm: { value: 0 },
      uMode: { value: 0 },
      uStart: { value: -5 },
      uWeather: { value: weather },
      uA: { value: colors[0].clone() },
      uB: { value: colors[1].clone() },
      uC: { value: colors[2].clone() },
      uD: { value: colors[3].clone() },
      uRim: { value: new THREE.Color(project.rim) },
      uTex: { value: project.type === 6 ? lettersTexture() : dummyTex },
    }),
    [project, colors, weather],
  );
  const atmo = useMemo(
    () => ({
      uColor: { value: new THREE.Color(project.rim) },
      uIntensity: { value: 0.75 },
    }),
    [project],
  );

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    dt = Math.min(0.06, dt);
    hover.current += ((hovering.current ? 1 : 0) - hover.current) * Math.min(1, dt * 6);
    pulse.current = Math.max(0, pulse.current - dt * 0.8);
    mesh.current.rotation.y = t * project.rotSpeed + state.spin;
    mesh.current.rotation.z = research ? 0 : -0.15;
    mesh.current.rotation.x = state.tilt;
    const sc = 1 + hover.current * 0.04 + Math.sin(pulse.current * Math.PI) * 0.05;
    root.current.scale.setScalar(sc);
    const u = uniforms;
    u.uTime.value = t;
    u.uHover.value = hover.current;
    u.uPulse.value = pulse.current;
    modeAcc.current += dt * (0.45 + hover.current * 2.6 + pulse.current * 4);
    u.uMode.value = modeAcc.current;

    if (project.id === "veyra" && lastWord.current !== state.word) {
      lastWord.current = state.word;
      const a = auraFromWord(state.word);
      u.uA.value.copy(a.c1);
      u.uB.value.copy(a.c2);
      u.uC.value.copy(a.c3);
      u.uD.value.copy(a.c4);
      u.uRim.value.copy(a.c1);
      atmo.uColor.value.copy(a.c1);
      u.uFreq.value = a.freq;
      u.uForm.value = a.form;
      pulse.current = Math.max(pulse.current, 0.7);
    }
    atmo.uIntensity.value = 0.7 + hover.current * 0.5 + pulse.current * 0.6;
  });

  const active = () => Math.abs(state.current - index) < 0.6;

  const onClick = (e?: { stopPropagation: () => void; nativeEvent: MouseEvent }) => {
    if (!active() || (e && state.dragged)) return;
    e?.stopPropagation();
    // spam protection: one reaction at a time
    const now = performance.now();
    if (now - lastClick.current < CLICK_COOLDOWN_MS) return;
    lastClick.current = now;

    pulse.current = 1;
    const cx = e?.nativeEvent.clientX,
      cy = e?.nativeEvent.clientY;
    switch (project.id) {
      case "surfgambit":
        uniforms.uStart.value = clock.elapsedTime;
        sfx("click");
        break;
      case "vynt":
        emit("flash");
        sfx("flash");
        break;
      case "roadsos":
        sfx("ping");
        break;
      case "veyra":
        sfx("ping");
        toast(`aura of “${state.word}” ✦`, cx, cy);
        return;
      default:
        sfx("click");
    }
    toast(rand(MESSAGES[project.id]), cx, cy);
  };

  useEffect(() => on("activate-planet", () => onClick()), [index]);
  const shared: Shared = { hover, pulse };

  return (
    <group ref={root}>
      <mesh
        ref={mesh}
        onPointerOver={(e) => {
          if (!active()) return;
          e.stopPropagation();
          hovering.current = true;
        }}
        onPointerOut={() => {
          hovering.current = false;
        }}
        onClick={onClick}
      >
        <sphereGeometry args={[PLANET_R, 96, 96]} />
        <shaderMaterial
          vertexShader={planetVertex}
          fragmentShader={research ? researchFragment : planetFragment}
          uniforms={uniforms}
        />
      </mesh>

      <mesh scale={1.2}>
        <sphereGeometry args={[PLANET_R, 48, 48]} />
        <shaderMaterial
          vertexShader={atmoVertex}
          fragmentShader={atmoFragment}
          uniforms={atmo}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {project.id === "matching" && <MatchingExtras {...shared} index={index} />}
      {project.id === "bendlab" && <BendLabExtras {...shared} index={index} />}
      {project.id === "surfgambit" && <SurfExtras {...shared} />}
      {project.id === "vynt" && <VyntExtras {...shared} />}
      {project.id === "memoir" && <MemoirExtras {...shared} />}
      {project.id === "veyra" && <VeyraExtras {...shared} />}
      {project.id === "klar" && <KlarExtras {...shared} />}
      {project.id === "roadsos" && <RoadExtras {...shared} />}
      {project.id === "shakespeare" && <VerseExtras {...shared} />}
      {project.id === "forge" && <ForgeExtras {...shared} />}
    </group>
  );
}
