import { useLayoutEffect, useRef, useState } from "react";
import { currentStop, state, stops } from "./state";
import { emit, toast } from "./bus";
import { sfx } from "./audio";

const sequence = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

// The browser owns vertical motion. Use measured sections rather than
// viewport multiples because text zoom, the keyboard and About change heights.
export function useNavigation(still: boolean) {
  const viewport = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [index, show] = useState(currentStop);
  const [positioned, setPositioned] = useState(false);
  useLayoutEffect(() => {
    const el = viewport.current!;
    const pages = Array.from(el.querySelectorAll<HTMLElement>(".page"));
    let active = currentStop(),
      code = 0,
      timer = 0,
      frame = 0;
    let offsets: number[] = [];
    let destination: number | null = null;
    let previous = el.scrollTop,
      direction = 0,
      touching = false,
      fingerStart: number | null = null;
    let lastHeight = el.clientHeight;
    function down(e: TouchEvent) {
      clearTimeout(timer);
      interrupt();
      touching = true;
      fingerStart =
        e.touches.length === 1 && !(e.target as Element).closest("input,.term-scroll") ? el.scrollTop : null;
    }
    function up() {
      touching = false;
      scroll();
    }
    function interrupt() {
      destination = null;
      direction = 0;
    }

    function place() {
      const slot = pages[active].querySelector<HTMLElement>(".slot")!;
      const live = scene.current!;
      Object.assign(live.style, {
        top: pages[active].offsetTop + slot.offsetTop + "px",
        left: slot.offsetLeft + "px",
        width: slot.offsetWidth + "px",
        height: slot.offsetHeight + "px",
      });
    }
    function update() {
      const middle = el.scrollTop + el.clientHeight / 2;
      const next = offsets.findIndex((_, i) => i === offsets.length - 1 || offsets[i + 1] > middle);
      if (next !== active) {
        active = next;
        Object.assign(state, { current: active, tilt: 0, spin: 0, velocity: 0, dragged: false });
        show(active);
        place();
      }
    }
    function settle() {
      update();
      if (touching) return;
      // Only assist a gesture that's approaching an edge. Native CSS snapping
      // pulls small wheel steps back to their starting point in Chromium.
      const y = el.scrollTop,
        height = el.clientHeight;
      const travel = fingerStart === null ? 0 : y - fingerStart;
      fingerStart = null;
      if (destination === null && !still && direction) {
        const from = offsets.findIndex((_, i) => i === offsets.length - 1 || offsets[i + 1] > y + 1);
        const edge = direction > 0 ? offsets[from + 1] : offsets[from] + pages[from].offsetHeight - height;
        const gap = (edge - y) * direction;
        const swipe = travel * direction > height * 0.32;
        if (Number.isFinite(gap) && gap > 1 && gap < height * (swipe ? 0.68 : 0.4)) {
          destination = direction > 0 ? from + 1 : from;
          el.scrollTo({ top: edge, behavior: "smooth" });
          return;
        }
      }
      destination = null;
      if (currentStop() !== active) history.replaceState(null, "", "#" + stops[active].id);
      if (state.lastArrival !== active) {
        state.lastArrival = active;
        sfx("arrive", active);
      }
    }
    function scroll() {
      if (el.scrollTop !== previous) direction = Math.sign(el.scrollTop - previous);
      previous = el.scrollTop;
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          update();
        });
      clearTimeout(timer);
      timer = window.setTimeout(settle, 160);
    }
    function measure() {
      const before = offsets[active];
      offsets = pages.map((p) => p.offsetTop);
      if (before !== undefined && before !== offsets[active]) {
        const within = el.scrollTop - before;
        const max = Math.max(0, pages[active].offsetHeight - el.clientHeight);
        el.scrollTop = offsets[active] + Math.max(0, Math.min(max, (within * el.clientHeight) / lastHeight));
        previous = el.scrollTop;
        direction = 0;
      }
      lastHeight = el.clientHeight;
      place();
    }
    function go(i: number, push = true) {
      if (!pages[i]) return;
      if (push && location.hash !== "#" + stops[i].id) history.pushState(null, "", "#" + stops[i].id);
      destination = i;
      const near = Math.abs(offsets[i] - el.scrollTop) < el.clientHeight * 1.6;
      el.scrollTo({ top: offsets[i], behavior: !still && near ? "smooth" : "instant" });
      scroll();
      if (still || !near) update();
    }
    function click(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.altKey || e.shiftKey || e.ctrlKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const i = stops.findIndex((s) => "#" + s.id === a.hash);
      if (i < 0) return;
      e.preventDefault();
      go(i);
      if (e.detail === 0) pages[i].focus({ preventScroll: true });
    }
    const restore = () => go(currentStop(), false);
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        (e.target as HTMLElement).closest("input,textarea,select,[contenteditable],.term-scroll,summary,.tracks")
      )
        return;
      code = e.key === sequence[code] ? code + 1 : e.key === sequence[0] ? 1 : 0;
      if (code === sequence.length) {
        code = 0;
        emit("meteor");
        sfx("roar");
        toast("Meteor shower unlocked");
      }
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        go(e.key === "Home" ? 0 : pages.length - 1);
        return;
      }
      if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(e.key)) return;
      e.preventDefault();
      if (e.repeat) return;
      const dir = ["ArrowRight", "ArrowDown", "PageDown"].includes(e.key) ? 1 : -1;
      if (!e.key.match(/Left|Right/) && destination === null) {
        const top = offsets[active],
          bottom = top + pages[active].offsetHeight - el.clientHeight;
        if ((dir > 0 && bottom > el.scrollTop + 2) || (dir < 0 && top < el.scrollTop - 2)) {
          el.scrollBy({
            top: dir * Math.min(el.clientHeight * 0.75, Math.abs((dir > 0 ? bottom : top) - el.scrollTop)),
            behavior: still ? "instant" : "smooth",
          });
          return;
        }
      }
      go((destination ?? active) + dir);
    };
    const resize = new ResizeObserver(measure);
    measure();
    if (!positioned) el.scrollTop = offsets[active];
    update();
    place();
    setPositioned(true);
    pages.forEach((p) => resize.observe(p));
    resize.observe(el);
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    el.addEventListener("touchcancel", up, { passive: true });
    el.addEventListener("wheel", interrupt, { passive: true });
    el.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("click", click);
    window.addEventListener("hashchange", restore);
    window.addEventListener("keydown", key);
    return () => {
      resize.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
      el.removeEventListener("wheel", interrupt);
      el.removeEventListener("scroll", scroll);
      document.removeEventListener("click", click);
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("keydown", key);
    };
  }, [still, positioned]);
  return { viewport, scene, index, positioned };
}
