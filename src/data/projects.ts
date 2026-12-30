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
    desc: "How does a browser turn HTML into pixels? I built one using only Python’s standard library, from the network connection and CSS parser to the layout engine and renderer.",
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
    desc: "A Y2K photo booth for your browser or Windows desktop. Try eight live filters, then save a photo or video. Everything stays on your device.",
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
    desc: "Turn a WhatsApp conversation into a scrapbook. Import a chat, arrange your favourite messages on a canvas, and save the page as a PNG.",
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
    desc: "What colour is a name? Veyra turns text into a pattern of colour and motion. The same words always give you the same result, and you can share it with an encrypted link.",
    hint: "pulse the aura",
    tags: ["SHA-256", "AES-GCM", "Canvas", "HTML"],
    live: "https://veyra-ivory.vercel.app",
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
    desc: "Learn German at your own pace with 50 beginner lessons. Practise with a conversation coach and follow the colour cues for der, die, and das.",
    hint: "say Hallo",
    tags: ["JavaScript", "Web App", "LLM Coach"],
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
    name: "RoadSOS",
    kind: "Road safety",
    desc: "A road safety prototype for the 2026 CoERS hackathon at IIT Madras. It uses GPS to find nearby trauma centres and sends a map link to emergency contacts by SMS.",
    hint: "test the beacon",
    tags: ["React", "Node", "Express", "Groq"],
    repo: "https://github.com/Yash-Tripath1/road-sos",
    accent: "#ff9fb8",
    type: 5,
    colors: ["#ff6f91", "#6fb1ff", "#ffe6a8", "#2a2150"],
    rim: "#ff9fb8",
    rotSpeed: 0.07,
  },
  {
    id: "shakespeare",
    name: "Shakespeare GPT",
    kind: "Language model",
    desc: "I built a Transformer in PyTorch and trained it on roughly 80,000 lines of Shakespeare. Give it a starting line and it writes the next passage one character at a time.",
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
    desc: "Paint with the colours of a photograph. Forge can stamp the image along a stroke or smear its colours like wet paint. Export the brush to GIMP or Krita.",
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
  linkedin: "https://linkedin.com/in/anadi-tripathi-4a33543a6",
  glymph: "https://github.com/glymph-studio",
};

export const RESEARCH: Project[] = [
  {
    id: "matching",
    name: "Sequential Matching",
    kind: "Policy evaluation",
    desc: "A matching strategy looked promising in a small trial. When I tested four policies across 2,880 episodes with 120 fresh random seeds, the apparent advantage disappeared.",
    paper: "https://github.com/Yash-Tripath1/sequential-matching-public-simulator-lab/blob/main/PAPER.pdf",
    hint: "send a signal through the pairings",
    tags: ["Simulation", "Policy evaluation", "Uncertainty"],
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
    desc: "Can you infer how a plant grows from the way its stem bends? I compared simulations with published sunflower data and found that different parameters can produce nearly identical curves.",
    paper: "https://yash-tripath1.github.io/Bendlab/research-paper.html",
    hint: "bend the stems towards the light",
    tags: ["Mechanistic models", "Clustering", "Inverse problems"],
    repo: "https://github.com/Yash-Tripath1/Bendlab",
    accent: "#b6f0d2",
    type: 9,
    colors: ["#b6f0d2", "#7ebcab", "#fff0a8", "#cdb8ff"],
    rim: "#b6f0d2",
    rotSpeed: 0.04,
  },
];
