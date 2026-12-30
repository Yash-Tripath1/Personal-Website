import { Reaction } from "../ui/Reaction";
import "../ui/reaction.css";
import { sfx } from "../lib/audio";
import { memo, Component, Suspense, useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CONTACT, ABOUT, PROJECTS, state } from "../lib/state";
import { emit } from "../lib/bus";
import { ContactAstronaut } from "./Astronaut";
import { HomePlanet, Meteors } from "./Home";
import { Planet } from "./Planet";
import { Saturn } from "./Saturn";
import weatherUrl from "../art/weather.webp";

function Model({ index, ready }: { index: number; ready: () => void }) {
  const group = useRef<THREE.Group>(null!);
  const weather = useLoader(THREE.TextureLoader, weatherUrl);
  weather.wrapS = THREE.RepeatWrapping;
  const { width, height } = useThree((s) => s.viewport);
  const scale = index === 0 ? Math.min(width / 3.78, height / 2.52) : Math.min(width / 9.35, height / 7.4);
  useEffect(() => {
    // Show the matching still until the new world has actually drawn.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(ready);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
  // Keep the text and flight layers sharp even on a slow graphics adapter.
  // Only lower the WebGL resolution after a sustained run of slow frames.
  const slow = useRef(0);
  useFrame(({ clock, pointer, viewport, setDpr }, dt) => {
    slow.current = dt > 0.042 && dt < 0.3 ? slow.current + 1 : 0;
    if (slow.current >= 10 && viewport.dpr > 0.8) {
      slow.current = 0;
      setDpr(Math.max(0.8, viewport.dpr * 0.8));
    }
    const k = Math.min(0.06, dt);
    state.spin += state.velocity * k;
    state.velocity *= Math.exp(-k * 3.8);
    state.tilt *= Math.exp(-k * 2.7);
    const pass = state.approach;
    group.current.rotation.set(-pass * 0.24, pass * 0.62, pass * 0.09);
    const p = group.current.position;
    const damp = 1 - Math.exp(-k * 3.2);
    p.x += ((state.isTouch ? 0 : pointer.x) * width * 0.012 - p.x) * damp;
    p.y +=
      ((state.isTouch ? 0 : pointer.y) * height * 0.012 + Math.sin(clock.elapsedTime * 0.49) * height * 0.009 - p.y) *
      damp;
  }, -1);
  return (
    <group ref={group} scale={scale}>
      {index === 0 ? (
        <Saturn weather={weather} />
      ) : index === ABOUT ? (
        <HomePlanet weather={weather} />
      ) : index === CONTACT ? (
        <ContactAstronaut />
      ) : (
        <Planet key={index} weather={weather} index={index} project={PROJECTS[index - 1]} />
      )}
    </group>
  );
}

class CanvasBoundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Scene({ index, travelling }: { index: number; travelling: boolean }) {
  const [failed, fail] = useState(false);
  const [enabled, enable] = useState(false);
  // Check support before React Three Fiber starts its asynchronous renderer.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const probe = document.createElement("canvas").getContext("webgl2");
      enable(!!probe);
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    return () => cancelAnimationFrame(id);
  }, []);
  const [rendered, setRendered] = useState(-1);
  const ready = rendered === index;
  const [hidden, setHidden] = useState(document.hidden);
  const start = useRef<{ x: number; y: number; time: number; id: number } | null>(null);
  const loaded = useCallback(() => setRendered(index), [index]);
  useEffect(() => {
    const change = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  const live = enabled && !failed;
  const [reaction, setReaction] = useState<number | null>(null);
  const locked = useRef(false);
  const turns = useRef(0);
  const timer = useRef(0);
  useEffect(() => {
    locked.current = false;
    setReaction(null);
    return () => clearTimeout(timer.current);
  }, [index, travelling]);
  function activate() {
    if (locked.current || travelling || state.current !== index || (live && !ready)) return;
    locked.current = true;
    setReaction(turns.current++);
    const event =
      index === 0 ? "meteor" : index === ABOUT ? "roar" : index === CONTACT ? "astro-wave" : "activate-planet";
    emit(event);
    if (index === 0) sfx("ping");
    timer.current = window.setTimeout(
      () => {
        locked.current = false;
        setReaction(null);
      },
      index === 0 ? 3600 : index >= ABOUT ? 3000 : 2600,
    );
  }

  const verb = state.isTouch ? "Tap" : "Click";
  const hint =
    index === 0
      ? live
        ? "Drag to rotate · " + verb + " for meteors"
        : verb + " for a comet"
      : index === ABOUT
        ? verb + (live ? " the dinosaur" : " for stardust")
        : index === CONTACT
          ? verb + (live ? " to wave" : " for stardust")
          : verb + " to " + PROJECTS[index - 1].hint;
  return (
    <div className="stage" data-ready={live && ready} data-fallback={!live}>
      <div
        aria-hidden="true"
        className={"art " + (live ? "interactive" : "")}
        onPointerDownCapture={(e) => {
          if (!e.isPrimary) return;
          start.current = { x: e.clientX, y: e.clientY, time: e.timeStamp, id: e.pointerId };
          state.velocity = 0;
          state.dragged = false;
        }}
        onPointerMoveCapture={(e) => {
          const a = start.current;
          if (!a || a.id !== e.pointerId || !e.buttons) return;
          const dx = e.clientX - a.x,
            dy = e.clientY - a.y;
          if (!state.dragged && Math.abs(dx) < 5) return;
          if (!state.dragged && e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return;
          state.dragged = true;
          if (!live) return;
          state.spin += dx * 0.011;
          if (e.pointerType !== "touch") state.tilt = Math.max(-0.16, Math.min(0.22, state.tilt + dy * 0.004));
          state.velocity = Math.max(-4, Math.min(4, (dx * 7) / Math.max(8, e.timeStamp - a.time)));
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, time: e.timeStamp };
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerLeave={() => {
          start.current = null;
        }}
        onPointerUp={() => {
          start.current = null;
        }}
        onClick={(e) => {
          if (state.dragged) return;
          const r = e.currentTarget.getBoundingClientRect();
          const unit = Math.min(r.width / 9.35, r.height / 7.4);
          const dx = (e.clientX - r.left - r.width / 2) / unit;
          const dy = (e.clientY - r.top - r.height / 2) / unit;
          if (Math.hypot(dx, dy) < (index === 0 ? 4.3 : index >= ABOUT ? 3.6 : 2.85)) activate();
        }}
      >
        {reaction !== null && <Reaction index={index} turn={reaction} />}
        {live && (
          <CanvasBoundary fail={() => fail(true)}>
            <Canvas
              resize={{ scroll: false, debounce: 0, offsetSize: true }}
              flat
              orthographic
              camera={{ zoom: 100, position: [0, 0, 12], near: 0.01, far: 80 }}
              frameloop={hidden || travelling ? "never" : "always"}
              dpr={[1, state.isTouch ? 1.25 : 1.4]}
              gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
              onCreated={({ gl }) =>
                gl.domElement.addEventListener("webglcontextlost", () => fail(true), { once: true })
              }
            >
              <ambientLight intensity={1.12} color="#e2e0ff" />
              <directionalLight position={[-5, 7, 5]} intensity={2.2} color="#fff4df" />
              <Suspense fallback={null}>
                <Model index={index} ready={loaded} />
              </Suspense>
              <Meteors />
            </Canvas>
          </CanvasBoundary>
        )}
      </div>
      {(!live || ready) && (
        <button
          type="button"
          className="hint mono"
          style={{ "--accent": PROJECTS[index - 1]?.accent ?? "#ffcca4" } as React.CSSProperties}
          aria-label={hint}
          aria-disabled={reaction !== null}
          onClick={activate}
        >
          <svg viewBox="0 0 28 20" width="26" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M8 6C-5 9 3 15 14 15s19-6 6-9M17 12l-3 3 3 3" />
            <circle cx="14" cy="7" r="4.6" />
          </svg>
          {hint}
        </button>
      )}
    </div>
  );
}

// Header and progress updates must not reconfigure the renderer mid-flight.
export default memo(Scene);
