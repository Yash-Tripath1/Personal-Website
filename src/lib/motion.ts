import { useEffect, useState } from "react";

export type MotionChoice = "system" | "on" | "off";

const key = "portfolio.motion";
const preference = matchMedia("(prefers-reduced-motion: reduce)");

function readChoice(): MotionChoice {
  try {
    const value = localStorage.getItem(key);
    if (value === "on" || value === "off") return value;
  } catch {
    // A local file or private window can block storage.
  }
  return "system";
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
      if (next === "system") localStorage.removeItem(key);
      else localStorage.setItem(key, next);
    } catch {
      // The choice is still active for this visit.
    }
  }

  return { choice, choose, still, toggle: () => choose(still ? "on" : "off") };
}
