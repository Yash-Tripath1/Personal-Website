import { useEffect, useState, useRef } from "react";

export type MotionChoice = "system" | "on" | "off";

const key = "portfolio.motion";
const preference = matchMedia("(prefers-reduced-motion: reduce)");

function readChoice(): MotionChoice {
  try {
    const value = localStorage.getItem(key);
    if (value === "on" || value === "off" || value === "system") return value;
  } catch {
    // A local file or private window can block storage.
  }
  return "on";
}

export function useMotion() {
  const [choice, setChoice] = useState(readChoice);
  const [reduced, setReduced] = useState(preference.matches);
  const still = choice === "system" ? reduced : choice === "off";

  useEffect(() => {
    const syncPreference = () => setReduced(preference.matches);
    const syncTabs = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setChoice(readChoice());
    };
    preference.addEventListener("change", syncPreference);
    window.addEventListener("storage", syncTabs);
    return () => {
      preference.removeEventListener("change", syncPreference);
      window.removeEventListener("storage", syncTabs);
    };
  }, []);

  function choose(next: MotionChoice) {
    setChoice(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // The choice is still active for this visit.
    }
  }

  // Avoid repeated WebGL context recreation on an accidental double tap.
  const lastToggle = useRef(-Infinity);
  function toggle() {
    const now = performance.now();
    if (now - lastToggle.current < 450) return;
    lastToggle.current = now;
    choose(still ? "on" : "off");
  }
  return { choice, choose, still, toggle };
}
