import { Launch } from "./ui/Launch";
import "./ui/launch.css";
import { Flight } from "./ui/Flight";
import { useCallback, useState, useEffect, useRef, type CSSProperties } from "react";
import { CONTACT, PROJECTS, stops } from "./lib/state";
import { useNavigation } from "./lib/navigation";
import { TRACKS, getTrack, isMuted, setTrack, startMusic, stopMusic, type TrackId } from "./lib/audio";
import Scene from "./scene/Scene";
import { Overlay } from "./ui/Overlay";
import { useMotion } from "./lib/motion";
import { Header, Navigation, MotionIcon } from "./ui/Hud";
import { Toasts } from "./ui/Effects";

// Each section has a matching still behind the shared WebGL renderer.
const stills = import.meta.glob<string>("./art/stills/*.webp", { eager: true, import: "default" });
export default function App() {
  const motion = useMotion();
  const { still } = motion;
  const [soundOn, setSoundOn] = useState(false);
  const [track, setTrackState] = useState<TrackId>(getTrack());
  const { viewport, scene, index, positioned, model, travelling } = useNavigation(still);
  useEffect(() => {
    document.title = (model ? stops[model].name + " · " : "") + "Anadi Tripathi · Developer";
  }, [model]);
  const [opening, setOpening] = useState(!still && index === 0);
  const [loading, setLoading] = useState(opening);
  const enter = useCallback(() => setLoading(false), []);
  useEffect(() => {
    if (loading || !opening) return;
    const id = window.setTimeout(() => setOpening(false), 480);
    return () => clearTimeout(id);
  }, [loading, opening]);
  const [intro, setIntro] = useState(opening);
  useEffect(() => {
    if (!intro || loading) return;
    if (index || still) return setIntro(false);
    const timeout = window.setTimeout(() => setIntro(false), 1800);
    return () => clearTimeout(timeout);
  }, [intro, index, still, loading]);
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

  const lastToggle = useRef(-Infinity);
  const toggleSound = useCallback(() => {
    const now = performance.now();
    if (now - lastToggle.current < 350) return;
    lastToggle.current = now;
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
        return [`Tracks: ${TRACKS.map((t) => t.name).join(", ")}`, "Use: music <name>, music next, music off"].join(
          "\n",
        );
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
      {opening && <Launch leaving={!loading} onEnter={enter} />}
      <div className="universe" inert={loading} data-still={still} data-intro={intro && !loading}>
        <div className="sky" aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 38.27 + 8) % 100) + "%",
                top: ((i * i * 16.77 + 19) % 100) + "%",
                animationDelay: -i * 0.41 + "s",
              }}
            />
          ))}
        </div>
        {!still && !loading && <Flight />}
        <Header index={index} soundOn={soundOn} track={track} onToggle={toggleSound} onTrack={selectTrack} />
        <main data-travel={travelling} ref={viewport} aria-label="Portfolio" tabIndex={-1}>
          {stops.map((stop, i) => (
            <section
              className={"page " + (i === 0 ? "intro" : i === CONTACT ? "connect" : "work")}
              key={stop.id}
              data-active={index === i}
              data-model={model === i}
              aria-label={stop.name}
              tabIndex={-1}
              style={{ "--accent": PROJECTS[i - 1]?.accent ?? "#ffcca4" } as CSSProperties}
            >
              <div className="slot" aria-hidden="true">
                <div className="placeholder">
                  <img className="still" draggable={false} alt="" src={stills["./art/stills/" + stop.id + ".webp"]} />
                </div>
              </div>
              <Overlay index={i} onMusic={musicCommand} />
            </section>
          ))}
          <div ref={scene} className={"live " + (model === 0 ? "intro" : model === CONTACT ? "connect" : "work")}>
            {positioned &&
              (still ? (
                <button className="start-motion" onClick={motion.toggle}>
                  <MotionIcon paused />
                  Play animations
                </button>
              ) : (
                <Scene index={model} travelling={travelling} />
              ))}
          </div>
        </main>
        <Navigation index={index} motion={motion} />
        <div className="sr-only" role="status">
          {stops[model].name}
        </div>
        <Toasts key={index} />
      </div>
    </>
  );
}
