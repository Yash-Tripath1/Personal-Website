import { useEffect, useRef, useState } from "react";
import { TRACKS, type TrackId } from "../lib/audio";
import { BUILD_PROJECTS, RESEARCH } from "../data/projects";
import type { useMotion, MotionChoice } from "../lib/motion";
import { ABOUT, stops } from "../lib/state";
import { Arrow, number } from "./Overlay";

export function Header({
  index,
  soundOn,
  track,
  onToggle,
  onTrack,
}: {
  index: number;
  soundOn: boolean;
  track: TrackId;
  onToggle: () => void;
  onTrack: (id: TrackId) => void;
}) {
  const [open, setOpen] = useState(false);
  const sound = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function close(e: Event) {
      if (!sound.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        sound.current?.querySelector("button")?.focus();
      }
    }
    if (!open) return;
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const section = index === 0 ? 0 : index <= BUILD_PROJECTS.length ? 1 : index < ABOUT ? 2 : index === ABOUT ? 3 : 4;
  return (
    <header>
      <a className="brand" href="#home" aria-label="Anadi Tripathi home">
        <svg width="45" height="42" viewBox="0 0 48 44" fill="none" aria-hidden="true">
          <g transform="rotate(-26 24 22)">
            <circle cx="24" cy="22" r="13" fill="currentColor" />
            <path d="M11 20q0 5 13 5t13-5" stroke="#0a0d18" strokeWidth="3" />
            <path d="M11 17Q2 19 2 22c0 8 44 8 44 0q0-3-9-5" stroke="currentColor" strokeWidth="1.7" />
          </g>
          <path d="M36 0q0 6-6 6 6 0 6 6 0-6 6-6-6 0-6-6" fill="var(--gold)" />
        </svg>
        Anadi Tripathi
      </a>
      <nav aria-label="Main">
        {["Home", "Projects", "Research", "About"].map((name, i) => (
          <a
            key={name}
            href={"#" + ["home", BUILD_PROJECTS[0].id, RESEARCH[0].id, "about"][i]}
            aria-current={section === i ? "page" : undefined}
          >
            {name}
          </a>
        ))}
      </nav>
      <div className="utilities">
        <div className="sound" ref={sound}>
          <button type="button" aria-label="Sound" aria-pressed={soundOn} onClick={onToggle}>
            <span className="wave">
              {[6, 14, 20, 10, 16, 7].map((h, i) => (
                <i key={i} style={{ height: h, animationDelay: i * -0.17 + "s" }} />
              ))}
            </span>
            <span>Sound {soundOn ? "on" : "off"}</span>
          </button>
          <button aria-label="Choose soundtrack" aria-expanded={open} onClick={() => setOpen(!open)}>
            <svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" fill="none">
              <path d="m3 6 5 5 5-5" />
            </svg>
          </button>
          {open && (
            <div className="tracks">
              {TRACKS.map((t) => (
                <button
                  key={t.id}
                  aria-pressed={soundOn && track === t.id}
                  onClick={() => {
                    onTrack(t.id);
                    setOpen(false);
                  }}
                >
                  {t.name}
                  <small>{t.mood}</small>
                </button>
              ))}
            </div>
          )}
        </div>
        <a className="pill contact" href="#contact" aria-current={section === 4 ? "page" : undefined}>
          Contact <Arrow angle={-45} />
        </a>
      </div>
    </header>
  );
}

export function MotionIcon({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true" fill="currentColor">
      {paused ? (
        <path d="M5 3.2a1 1 0 0 1 1.5-.87l11 6.8a1 1 0 0 1 0 1.74l-11 6.8A1 1 0 0 1 5 16.8Z" />
      ) : (
        <path d="M4 3h4v14H4zM12 3h4v14h-4z" />
      )}
    </svg>
  );
}

export function Navigation({ index, motion }: { index: number; motion: ReturnType<typeof useMotion> }) {
  const label = motion.still ? "Play animations" : "Pause animations";
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <footer>
        <div className="footer-tools">
          <button className="index-button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
            <svg
              width="17"
              height="17"
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              aria-hidden="true"
            >
              {[0, 1, 2, 3].map((i) => (
                <rect key={i} x={1 + 9 * (i % 2)} y={1 + 9 * Math.floor(i / 2)} rx="1" width="6" height="6" />
              ))}
            </svg>
            <span>Index</span>
          </button>
          <button type="button" className="motion-control" onClick={motion.toggle} aria-label={label} title={label}>
            <MotionIcon paused={motion.still} />
          </button>
        </div>
        <nav className="rail" aria-label="Destinations">
          {stops.map((s, i) => (
            <a
              key={s.id}
              style={{ "--tone": "accent" in s ? s.accent : "#ffcca4" } as React.CSSProperties}
              href={"#" + s.id}
              aria-label={s.name}
              aria-current={index === i ? "step" : undefined}
            >
              <i className={"orb orb-" + i} />
              <span>{s.name}</span>
            </a>
          ))}
        </nav>
        <div className="pager">
          <span className="mono">
            {number(index + 1)} <span>/ {number(stops.length)}</span>
          </span>
          {[-1, 1].map((d) => (
            <a
              key={d}
              className="circle"
              href={"#" + stops[(index + d + stops.length) % stops.length].id}
              data-step={d}
              aria-label={d < 0 ? "Previous destination" : "Next destination"}
            >
              <Arrow angle={d < 0 ? 180 : 0} />
            </a>
          ))}
        </div>
      </footer>
      <dialog
        ref={dialog}
        aria-label="Portfolio index"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="directory">
          <div className="directory-title">
            <h2>Index</h2>
            <label className="motion-setting">
              Motion
              <select value={motion.choice} onChange={(e) => motion.choose(e.target.value as MotionChoice)}>
                <option value="system">System</option>
                <option value="on">On</option>
                <option value="off">Off</option>
              </select>
            </label>
            <button className="circle" aria-label="Close index" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </div>
          <nav aria-label="Portfolio index">
            {stops.map((s, i) => (
              <a
                href={"#" + s.id}
                key={s.id}
                aria-current={i === index ? "step" : undefined}
                onClick={() => dialog.current?.close()}
              >
                <span className="mono">{number(i + 1)}</span>
                <i className={"orb orb-" + i} />
                {s.name}
                <small>{i > 0 && i < ABOUT ? (i <= BUILD_PROJECTS.length ? "Project" : "Research") : ""}</small>
                <Arrow />
              </a>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}
