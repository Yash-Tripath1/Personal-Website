import { BUILD_PROJECTS, RESEARCH } from "../data/projects";

export const PROJECTS = [...BUILD_PROJECTS, ...RESEARCH];
export const ABOUT = PROJECTS.length + 1;
export const CONTACT = ABOUT + 1;
export const stops = [
  { id: "home", name: "Home" },
  ...PROJECTS,
  { id: "about", name: "About" },
  { id: "contact", name: "Contact" },
];

export function currentStop() {
  return Math.max(
    0,
    stops.findIndex((s) => s.id === location.hash.slice(1)),
  );
}

export function scrollToStop(index: number) {
  if (stops[index]) location.hash = stops[index].id;
}

export const state = {
  current: currentStop(),
  distance: currentStop(),
  approach: 0,
  lastArrival: currentStop(),
  word: "anadi",
  isTouch: matchMedia("(pointer: coarse)").matches,
  dragged: false,
  spin: 0,
  tilt: 0,
  velocity: 0,
};
export const IS_MOBILE = state.isTouch || window.innerWidth < 768;
