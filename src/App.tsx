import { useCallback, useEffect, useMemo, useState } from "react";
import { PROJECTS, selectSystem, type SystemId } from "./data/projects";
import { setStopCount } from "./lib/state";
import { SystemTransition } from "./ui/SystemTransition";
import Scene from "./scene/Scene";
import { Overlay } from "./ui/Overlay";
import { Hud } from "./ui/Hud";
import { NavArrows } from "./ui/NavArrows";
import { Preloader } from "./ui/Preloader";
import { Cursor } from "./ui/Cursor";
import { Flash, Toasts } from "./ui/Effects";
import { STOP_COUNT, STOP_VH, cancelFlight, isMobileViewport, state } from "./lib/state";
import { initSmoothWheel } from "./lib/smoothWheel";
import { emit, toast } from "./lib/bus";
import { TRACKS, getTrack, isMuted, setTrack, sfx, startMusic, stopMusic, type TrackId } from "./lib/audio";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const FLIGHT_BREAK_KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"];

export default function App() {
  const mobile = useMemo(() => isMobileViewport() || window.matchMedia("(pointer: coarse)").matches, []);
  const [system, setSystem] = useState<SystemId>("projects");
  const [travelling, setTravelling] = useState(false);
  const changeSystem = (next: SystemId) => {
    if (next === system || travelling) return;
    setTravelling(true);
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 1900;
    state.flight = null;
    state.systemTravel = { start: performance.now(), duration };
    document.body.classList.add("locked");
    window.setTimeout(() => {
      state.flight = null;
      selectSystem(next);
      setStopCount(PROJECTS.length);
      state.current = state.target = 0;
      window.scrollTo(0, 0);
      setActive(0);
      setSystem(next);
    }, duration * 0.5);
    window.setTimeout(() => {
      state.systemTravel = null;
      setTravelling(false);
      document.body.classList.remove("locked");
    }, duration);
  };
  const [showPre, setShowPre] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [entered, setEntered] = useState(false);
  const [active, setActive] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [track, setTrackState] = useState<TrackId>(getTrack());

  // lock scroll until launch, and turn page scroll into camera progress
  useEffect(() => {
    state.isTouch = window.matchMedia("(pointer: coarse)").matches;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.body.classList.add("locked");
    const onScroll = () => {
      if (state.flight) return; // a guided flight owns the camera
      const p = window.scrollY / (window.innerHeight * STOP_VH);
      state.target = Math.min(STOP_COUNT - 1, Math.max(0, p));
    };
    const onKey = (e: KeyboardEvent) => {
      if (FLIGHT_BREAK_KEYS.includes(e.key)) cancelFlight();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("wheel", cancelFlight, { passive: true });
    window.addEventListener("touchstart", cancelFlight, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", cancelFlight);
      window.removeEventListener("touchstart", cancelFlight);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // buttery wheel scrolling on laptops; touch devices keep native momentum
  useEffect(() => initSmoothWheel(), []);

  // which stop are we at (for the HUD and the arrival chime)
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = () => {
      const i = Math.round(state.current);
      if (i !== last) {
        last = i;
        setActive(i);
        // during a guided flight the camera rig chimes once on arrival
        if (state.entered && !state.flight) sfx("arrive", i);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Konami code gives a meteor shower
  useEffect(() => {
    let k = 0;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      k = key === KONAMI[k] ? k + 1 : key === KONAMI[0] ? 1 : 0;
      if (k === KONAMI.length) {
        k = 0;
        emit("meteor");
        sfx("roar");
        toast("↑↑↓↓←→←→BA, you found the dino cheat 🦖");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const enter = useCallback((sound: boolean) => {
    state.entered = true;
    state.enterTime = performance.now() / 1000;
    setEntered(true);
    setLeaving(true);
    if (sound) {
      startMusic();
      setSoundOn(true);
    } else {
      stopMusic();
      setSoundOn(false);
    }
    window.setTimeout(() => document.body.classList.remove("locked"), 1200);
    window.setTimeout(() => setShowPre(false), 1400);
  }, []);

  // the logo restarts the whole experience — loader and all — no browser reload needed
  const restart = useCallback(() => {
    state.entered = false;
    state.flight = null;
    state.target = 0;
    state.current = 0;
    window.scrollTo(0, 0);
    document.body.classList.add("locked");
    setEntered(false);
    setLeaving(false);
    setShowPre(true);
  }, []);

  // back/forward cache restores would skip the loader: force a true reload then
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const trackName = (id: TrackId) => TRACKS.find((t) => t.id === id)?.name ?? id;

  const turnOn = useCallback(() => {
    startMusic();
    setSoundOn(true);
    return `Music on, now playing ${trackName(getTrack())}.`;
  }, []);

  const turnOff = useCallback(() => {
    stopMusic();
    setSoundOn(false);
    return "Music off.";
  }, []);

  const toggleSound = useCallback(() => {
    if (isMuted()) turnOn();
    else turnOff();
  }, [turnOn, turnOff]);

  const selectTrack = useCallback((id: TrackId) => {
    setTrack(id);
    setTrackState(id);
    if (isMuted()) {
      startMusic();
      setSoundOn(true);
    }
  }, []);

  // used by the terminal: music, music list, music next, music <name>, music off
  const musicCommand = useCallback(
    (arg: string) => {
      const a = arg.trim().toLowerCase();
      if (!a) return isMuted() ? turnOn() : turnOff();
      if (a === "on") return turnOn();
      if (a === "off" || a === "stop") return turnOff();
      if (a === "list") {
        return [`Tracks: ${TRACKS.map((t) => t.name).join(", ")}`, "Use: music <name>, music next, music off"].join("\n");
      }
      if (a === "next") {
        const i = TRACKS.findIndex((t) => t.id === getTrack());
        const next = TRACKS[(i + 1) % TRACKS.length];
        selectTrack(next.id);
        return `Now playing ${next.name}.`;
      }
      const q = a.replace(/\s+/g, "");
      const hit = TRACKS.find((t) => t.id === q || t.name.toLowerCase().replace(/\s+/g, "") === q);
      if (!hit) return `No track called "${arg}". Try: music list`;
      selectTrack(hit.id);
      return `Now playing ${hit.name}.`;
    },
    [turnOn, turnOff, selectTrack],
  );

  return (
    <>
      <div className="fixed inset-0 z-0">
        <Scene mobile={mobile} system={system} />
      </div>

      <Overlay key={`overlay-${system}`} onMusic={musicCommand} />
      {entered && <nav className={`system-switch system-switch--${system}`} aria-label="Solar system" aria-busy={travelling}>
        {(["projects", "research"] as const).map((id) => <button key={id} type="button" aria-label={`${id === "projects" ? "Projects" : "Research"} system`} aria-pressed={system === id} disabled={travelling} onClick={() => changeSystem(id)}><svg className="system-orbit" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r={id === "projects" ? 3 : 2} fill="currentColor" /><ellipse cx="12" cy="12" rx="10" ry="4" stroke="currentColor" strokeWidth="1" transform={id === "projects" ? "rotate(-28 12 12)" : "rotate(55 12 12)"} />{id === "research" && <ellipse cx="12" cy="12" rx="10" ry="4" stroke="currentColor" strokeWidth="1" transform="rotate(-55 12 12)" />}</svg><span className="system-label">{id === "projects" ? "Projects" : "Research"}</span><span className="system-count">{id === "projects" ? "08" : "02"}</span></button>)}
      </nav>}
      {travelling && state.systemTravel && <SystemTransition start={state.systemTravel.start} duration={state.systemTravel.duration} />}
      {travelling && <div className="system-travel-guard" aria-hidden="true" onWheel={e => e.preventDefault()} onTouchMove={e => e.preventDefault()} />}
      <span className="sr-only" role="status">{travelling ? "Travelling between systems" : `${system === "projects" ? "Projects" : "Research"} system`}</span>
      <Hud
        visible={entered}
        active={active}
        soundOn={soundOn}
        track={track}
        onToggleSound={toggleSound}
        onSelectTrack={selectTrack}
        onLogo={restart}
      />
      <NavArrows key={`arrows-${system}`} visible={entered && mobile} />
      <Toasts />
      <Flash />
      <Cursor />
      {showPre && <Preloader onEnter={enter} leaving={leaving} />}

      {/* scroll spacer: the page scroll drives the camera flight */}
      <div aria-hidden style={{ height: `${((STOP_COUNT - 1) * STOP_VH + 1) * 100}vh` }} />
    </>
  );
}
