export type Project = {
  id:
    "matching" | "bendlab" | "surfgambit" | "vynt" | "memoir" | "veyra" | "klar" | "roadsos" | "shakespeare" | "forge";
  name: string;
  kind: string;
  desc: string;
  hint: string; // what clicking the planet does
  tags: string[];
  live?: string;
  paper?: string;
  repo: string;
  accent: string; // UI accent colour
  type: number; // shader branch
  colors: [string, string, string, string]; // planet palette
  rim: string;
  rotSpeed: number;
};

export const BUILD_PROJECTS: Project[] = [
  {
    id: "surfgambit",
    name: "SurfGambit",
    kind: "Browser engine",
    desc: "I wrote the parts of a browser that turn HTML and CSS into pixels. SurfGambit fetches pages over a socket, calculates the layout and draws each element in Tkinter.",
    hint: "restart the render pipeline",
    tags: ["Python", "Tkinter", "Rendering"],
    repo: "https://github.com/Yash-Tripath1/SurfGambit",
    accent: "#b6f0d2",
    type: 0,
    colors: ["#ffc2d9", "#cdb8ff", "#b5dcff", "#b6f0d2"],
    rim: "#b6f0d2",
    rotSpeed: 0.08,
  },
  {
    id: "vynt",
    name: "Vynt",
    kind: "Photo booth",
    desc: "Vynt brings the look of early digital cameras to a webcam. Preview eight filters in real time, then take a photo or record a short video in your browser or on Windows.",
    hint: "trigger the flash",
    tags: ["React", "TypeScript", "Canvas", "Electron"],
    live: "https://yash-tripath1.github.io/Vynt/",
    repo: "https://github.com/Yash-Tripath1/Vynt",
    accent: "#ffc2d9",
    type: 1,
    colors: ["#ffc2d9", "#cdb8ff", "#b5dcff", "#fff0a8"],
    rim: "#ffc2d9",
    rotSpeed: 0.12,
  },
  {
    id: "memoir",
    name: "Memoir",
    kind: "Scrapbook editor",
    desc: "Some conversations are worth keeping. Import a WhatsApp chat, pick out messages and photos, and arrange them on a scrapbook page you can save as a PNG.",
    hint: "pop a chat bubble",
    tags: ["React", "Vite", "Tailwind", "Framer Motion"],
    live: "https://memoirr-sigma.vercel.app",
    repo: "https://github.com/Glymph-Studio/memoir",
    accent: "#ffd2a8",
    type: 2,
    colors: ["#ffe3c4", "#ffc2d9", "#fff0a8", "#c9ecff"],
    rim: "#ffd2a8",
    rotSpeed: 0.1,
  },
  {
    id: "veyra",
    name: "Veyra",
    kind: "Generative art",
    desc: "Type a name and Veyra draws a moving pattern from its letters. The same text always produces the same colours and curves. Change one letter to see how far they shift.",
    hint: "pulse the aura",
    tags: ["SHA-256", "AES-GCM", "Canvas", "HTML"],
    live: "https://veyra-crypt.vercel.app/",
    repo: "https://github.com/Yash-Tripath1/Veyra",
    accent: "#cdb8ff",
    type: 3,
    colors: ["#cdb8ff", "#ffc2d9", "#b5dcff", "#ffffff"],
    rim: "#cdb8ff",
    rotSpeed: 0.05,
  },
  {
    id: "klar",
    name: "Klar",
    kind: "Language learning",
    desc: "Klar covers A1 and A2 German in 50 lessons. Listen to a phrase, review the vocabulary from your lessons and use it in a short conversation with the coach.",
    hint: "say hello in German",
    tags: ["JavaScript", "Groq", "A1 and A2"],
    live: "https://klar-german.vercel.app",
    repo: "https://github.com/Yash-Tripath1/Klar",
    accent: "#b5dcff",
    type: 4,
    colors: ["#9ccbff", "#ff9fb8", "#9fe6bd", "#fff7ee"],
    rim: "#d9ecff",
    rotSpeed: 0.035,
  },
  {
    id: "roadsos",
    name: "RoadSoS",
    kind: "Road safety",
    desc: "A prototype for the 2026 CoERS hackathon at IIT Madras. It uses the device’s location to look up nearby trauma centres and send a map link to saved contacts by SMS.",
    hint: "test the beacon",
    tags: ["React", "Express", "Twilio", "Google Places"],
    repo: "https://github.com/Yash-Tripath1/road-sos",
    accent: "#ff9fb8",
    type: 5,
    colors: ["#ff6f91", "#6fb1ff", "#ffe6a8", "#2a2150"],
    rim: "#ff9fb8",
    rotSpeed: 0.07,
  },
  {
    id: "shakespeare",
    name: "Tiny Shakespeare GPT",
    kind: "Language model",
    desc: "I trained a small Transformer on Shakespeare’s plays. It learns to predict one character at a time, down to the line breaks and the names that come before each speech.",
    hint: "summon a line of verse",
    tags: ["Python", "PyTorch", "Transformers"],
    repo: "https://github.com/Yash-Tripath1/Shakespeare-GPT",
    accent: "#fff0a8",
    type: 6,
    colors: ["#f6e2b8", "#5a3b2b", "#d9b27c", "#fff7e0"],
    rim: "#fff0a8",
    rotSpeed: 0.06,
  },
  {
    id: "forge",
    name: "Forge",
    kind: "Brush editor",
    desc: "Forge turns an image into a paintbrush. Stamp the image along a stroke or drag its colours across the canvas like wet paint. Save the brush for GIMP or Krita.",
    hint: "stamp the planet",
    tags: ["HTML", "Canvas", "GIMP", "Krita"],
    repo: "https://github.com/Glymph-Studio/forge",
    accent: "#ffb29e",
    type: 7,
    colors: ["#ffb29e", "#ffd2a8", "#ffc2d9", "#cdb8ff"],
    rim: "#ffb29e",
    rotSpeed: 0.09,
  },
];

export const LINKS = {
  orcid: "https://orcid.org/0009-0002-9827-698X",
  email: "tripathiyash382@gmail.com",
  github: "https://github.com/Yash-Tripath1",
  githubNote: "I go by Yash on GitHub.",
  linkedin: "https://www.linkedin.com/in/anadi-tripathi-4a33543a6",
  glymph: "https://github.com/glymph-studio",
};

export const RESEARCH: Project[] = [
  {
    id: "matching",
    name: "Sequential Matching",
    kind: "Policy evaluation",
    desc: "I tested 17 ways to pair people in a simulation. Asking for clarification before a match looked promising on 10 random seeds. On 120 new seeds, the advantage disappeared.",
    paper: "https://github.com/Yash-Tripath1/sequential-matching-public-simulator-lab/blob/main/PAPER.pdf",
    hint: "speed up both moons",
    tags: ["Simulation", "Statistics", "Reproducibility"],
    repo: "https://github.com/Yash-Tripath1/sequential-matching-public-simulator-lab",
    accent: "#b5dcff",
    type: 8,
    colors: ["#80bfff", "#b5dcff", "#cdb8ff", "#b6f0d2"],
    rim: "#b5dcff",
    rotSpeed: 0.055,
  },
  {
    id: "bendlab",
    name: "BendLab",
    kind: "Plant modelling",
    desc: "I fitted a model to 48 published curves of sunflower stems bending towards light. Several sets of parameters traced the same curve almost exactly.",
    paper: "https://yash-tripath1.github.io/Bendlab/research-paper.html",
    hint: "speed up the moon",
    tags: ["Model fitting", "Clustering", "Inverse problems"],
    repo: "https://github.com/Yash-Tripath1/Bendlab",
    accent: "#b6f0d2",
    type: 9,
    colors: ["#b6f0d2", "#7ebcab", "#fff0a8", "#cdb8ff"],
    rim: "#b6f0d2",
    rotSpeed: 0.04,
  },
];
