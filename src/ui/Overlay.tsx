import { memo, useState, type ReactNode } from "react";
import { BUILD_PROJECTS, LINKS, RESEARCH, type Project } from "../data/projects";
import { state, PROJECTS, ABOUT } from "../lib/state";
import { toast } from "../lib/bus";
import { Terminal } from "./Terminal";
import { hashWord } from "../scene/textures";

export function Arrow({ angle = 0 }: { angle?: number }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      style={{ transform: "rotate(" + angle + "deg)" }}
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}
export function Star() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
      <path d="M10 0C11 8 12 9 20 10C12 11 11 12 10 20C9 12 8 11 0 10C8 9 9 8 10 0Z" />
    </svg>
  );
}
function External({ url, children, primary = false }: { url: string; children: ReactNode; primary?: boolean }) {
  return (
    <a className={primary ? "pill primary" : "textlink"} target="_blank" rel="noreferrer" href={url}>
      {children}
      <Arrow angle={-45} />
    </a>
  );
}
function Label({ children }: { children: ReactNode }) {
  return (
    <div className="label mono">
      <Star />
      {children}
    </div>
  );
}
function Intro() {
  return (
    <>
      <Label>
        Developer <b /> Lucknow, India
      </Label>
      <h1>
        Anadi <em>Tripathi.</em>
      </h1>
      <p>
        I co-founded Glymph Studio, where we build creative tools. I use simulations to study matching algorithms and
        how sunflowers bend towards light.
      </p>
      <div className="actions">
        <a className="pill primary" href="#surfgambit">
          Explore projects <Arrow angle={90} />
        </a>
        <External url={LINKS.github}>
          <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
            <path d="M12 .5a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.21.08 1.84 1.23 1.84 1.23 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.55 11.55 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.87.12 3.17a4.6 4.6 0 0 1 1.24 3.22c0 4.61-2.81 5.62-5.49 5.92.43.37.82 1.11.82 2.24v3.3c0 .32.22.69.83.57A12 12 0 0 0 12 .5Z" />
          </svg>
          GitHub
        </External>
      </div>
    </>
  );
}
export function number(n: number) {
  return String(n).padStart(2, "0");
}

function Work({ project: p }: { project: Project }) {
  const research = p.type >= BUILD_PROJECTS.length;
  const list = research ? RESEARCH : BUILD_PROJECTS;
  const [word, setWord] = useState(state.word);
  return (
    <>
      <Label>
        {research ? "Research" : "Project"} {number(list.indexOf(p) + 1)} / {number(list.length)} <b />
        {p.kind}
      </Label>
      <h2 className={p.name.length > 13 ? "long" : ""}>
        {p.name.includes(" ") ? (
          <>
            {p.name.slice(0, p.name.lastIndexOf(" "))} <em>{p.name.slice(p.name.lastIndexOf(" ") + 1)}</em>
          </>
        ) : (
          p.name
        )}
      </h2>
      <p>{p.desc}</p>
      {(p.id === "memoir" || p.id === "forge") && (
        <p className="credit">
          Built at <a href={LINKS.glymph}>Glymph Studio</a>
        </p>
      )}
      {p.id === "veyra" && (
        <label className="aura">
          <span className="mono">Aura of</span>
          <input
            value={word}
            placeholder="Enter a word"
            onChange={(e) => {
              setWord(e.target.value);
              state.word = e.target.value;
              // Give the static rendering the same colour shift as the live aura.
              const hue = hashWord(state.word.trim().toLowerCase() || "void")[0] % 360;
              e.currentTarget
                .closest("section")
                ?.style.setProperty("--hue", hue - (hashWord("anadi")[0] % 360) + "deg");
            }}
            maxLength={28}
            spellCheck={false}
          />
        </label>
      )}
      <ul className="tags">
        {p.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="actions">
        {p.paper && (
          <External primary url={p.paper}>
            Read the paper
          </External>
        )}
        {p.live && (
          <External primary url={p.live}>
            Try {p.name}
          </External>
        )}
        <External primary={!p.live && !research} url={p.repo}>
          {p.live || research ? "View code" : "View on GitHub"}
        </External>
      </div>
    </>
  );
}

function About() {
  return (
    <>
      <Label>About me</Label>
      <h2>
        Hi, I’m <em>Anadi.</em>
      </h2>
      <p>
        I’m a self-taught developer based in Lucknow. I wanted to understand how a browser turns HTML into a page, so I
        wrote <a href="#surfgambit">SurfGambit</a> in Python.
      </p>
      <p>
        At <a href={LINKS.glymph}>Glymph Studio</a>, we built <a href="#memoir">Memoir</a> for saving conversations and{" "}
        <a href="#forge">Forge</a> for painting with photos. Outside of code, I’m into music and dinosaurs.
      </p>
      <dl>
        <div>
          <dt>IIT Madras</dt>
          <dd>BS in Data Science and Applications</dd>
        </div>
        <div>
          <dt>University of Lucknow</dt>
          <dd>Bachelor of Computer Applications</dd>
        </div>
        <div>
          <dt>City Montessori School</dt>
          <dd>Mahanagar, Lucknow</dd>
        </div>
      </dl>
      <details>
        <summary>Languages and tools</summary>
        <ul className="tags">
          {[
            "Python",
            "JavaScript",
            "TypeScript",
            "React",
            "Vite",
            "Node.js",
            "Express",
            "Tailwind",
            "Electron",
            "Firebase",
            "Groq",
            "llama.cpp",
            "Ollama",
            "Linux",
            "Vercel",
            "n8n",
          ].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
    </>
  );
}
type MusicCommand = (arg: string) => string;
function Contact({ onMusic }: { onMusic: MusicCommand }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(LINKS.email);
      toast("Email address copied");
    } catch {
      toast("Select the address to copy it.");
    }
  };
  return (
    <>
      <Label>Contact</Label>
      <h2>
        Let’s <em>talk.</em>
      </h2>
      <div className="address">
        <a href={"mailto:" + LINKS.email}>{LINKS.email}</a>
        <button aria-label="Copy email address" title="Copy email address" onClick={copy}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="8" y="8" width="12" height="13" rx="2" />
            <path d="M16 5V3H3v13h2" />
          </svg>
        </button>
      </div>
      <div className="socials">
        <External url={LINKS.github}>GitHub</External>
        <External url={LINKS.linkedin}>LinkedIn</External>
        <External url={LINKS.orcid}>ORCID</External>
        <External url={LINKS.glymph}>Glymph Studio</External>
      </div>
      <Terminal onMusic={onMusic} />
    </>
  );
}

export const Overlay = memo(function Overlay({ index, onMusic }: { index: number; onMusic: MusicCommand }) {
  return (
    <div className="copy">
      {index === 0 ? (
        <Intro />
      ) : index === ABOUT ? (
        <About />
      ) : index > ABOUT ? (
        <Contact onMusic={onMusic} />
      ) : (
        <Work project={PROJECTS[index - 1]} />
      )}
    </div>
  );
});
