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
  // Keep one model resident during a trip. Intermediate stops are already
  // rendered in the document and need no shader compilation or scene changes.
  const [model, setModel] = useState(currentStop);
  const [travelling, setTravelling] = useState(false);
  const [positioned, setPositioned] = useState(false);
  // Position the live canvas in the same React commit as its new model.
  useLayoutEffect(() => {
    const page = viewport.current!.querySelectorAll<HTMLElement>(".page")[model];
    const slot = page.querySelector<HTMLElement>(".slot")!;
    Object.assign(scene.current!.style, {
      top: page.offsetTop + slot.offsetTop + "px",
      left: slot.offsetLeft + "px",
      width: slot.offsetWidth + "px",
      height: slot.offsetHeight + "px",
      transform: slot.style.transform,
      opacity: slot.style.opacity,
    });
  }, [model]);
  useLayoutEffect(() => {
    const el = viewport.current!;
    const pages = Array.from(el.querySelectorAll<HTMLElement>(".page"));
    let active = positioned ? state.current : currentStop(),
      code = 0,
      timer = 0;
    let mounted = active,
      movingScene = false;
    function depart() {
      if (movingScene || still) return;
      movingScene = true;
      setTravelling(true);
    }
    function arrive() {
      mounted = active;
      movingScene = false;
      setModel(active);
      setTravelling(false);
    }
    let offsets: number[] = [];
    let destination: number | null = null;
    let previous = el.scrollTop,
      direction = 0,
      touching = false,
      fingerStart: number | null = null;
    let lastHeight = el.clientHeight,
      width = el.clientWidth;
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
    let flight = 0;
    let wheelGoal: number | null = null;
    let lastFineWheel = -Infinity;
    // Keep trackpad momentum, pinch zoom and nested scrolling native. Only
    // interpolate the large, discrete steps sent by conventional mouse wheels.
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !e.deltaY || (e.target as Element).closest(".term-scroll")) return;
      const notched = e.deltaMode !== 0 || e.deltaY % 100 === 0 || e.deltaY % 120 === 0;
      if (!notched) lastFineWheel = e.timeStamp;
      if (still || !e.cancelable || !notched || e.timeStamp - lastFineWheel < 180) {
        interrupt();
        // An outward wheel gesture at a boundary may produce no scroll event.
        if (movingScene) scroll();
        return;
      }
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? lastHeight : 1;
      const goal = (wheelGoal ?? el.scrollTop) + e.deltaY * unit;
      interrupt();
      clearTimeout(timer);
      wheelGoal = Math.max(0, Math.min(el.scrollHeight - lastHeight, goal));
      let time = performance.now(),
        position = el.scrollTop;
      const step = (now: number) => {
        if (wheelGoal === null) return;
        const delta = wheelGoal - position;
        const k = 1 - Math.exp(-Math.min(40, Math.max(0, now - time)) / 55);
        time = now;
        const done = Math.abs(delta) < 3;
        position += done ? delta : Math.max(-lastHeight * 0.13, Math.min(lastHeight * 0.13, delta * k));
        el.scrollTop = position;
        if (done) {
          wheelGoal = null;
          flight = 0;
          scroll();
        } else {
          update();
          flight = requestAnimationFrame(step);
        }
      };
      flight = requestAnimationFrame(step);
    }
    function interrupt() {
      wheelGoal = null;
      cancelAnimationFrame(flight);
      flight = 0;
      destination = null;
      direction = 0;
    }

    function place() {
      const slot = pages[mounted].querySelector<HTMLElement>(".slot")!;
      const live = scene.current!;
      Object.assign(live.style, {
        top: pages[mounted].offsetTop + slot.offsetTop + "px",
        left: slot.offsetLeft + "px",
        width: slot.offsetWidth + "px",
        height: slot.offsetHeight + "px",
      });
    }

    // Project each passing stop into screen space. Outgoing planets pass
    // above the viewer. The next one grows from the vanishing point.
    const slots = pages.map((p) => p.querySelector<HTMLElement>(".slot")!);
    const copies = pages.map((p) => p.querySelector<HTMLElement>(".copy")!);
    const moving = new Set<number>();
    const clamp = (x: number) => Math.max(0, Math.min(x, 1));
    function project() {
      const y = Math.max(0, el.scrollTop),
        h = lastHeight;
      const row = offsets.findIndex((_, i) => i === offsets.length - 1 || offsets[i + 1] > y);
      const a = offsets[row + 1] ?? offsets[row] + pages[row].offsetHeight;
      const u = clamp((y - a + h) / h);
      state.distance = row + u;
      state.approach = still ? 0 : state.distance - active;
      if (Math.abs(state.distance - mounted) > 0.015) depart();
      for (const i of moving)
        if (still || i < row || i > row + 1) {
          slots[i].style.transform = "";
          copies[i].style.transform = "";
          copies[i].style.opacity = "";
          slots[i].style.opacity = "";
          moving.delete(i);
        }
      if (still) {
        scene.current!.style.transform = "";
        scene.current!.style.opacity = "";
        return;
      }
      for (let i = row; i <= row + 1 && i < pages.length; i++) {
        const diff = state.distance - i;
        const d = Math.abs(diff);
        const incoming = diff < 0;
        const phase = clamp((d - 0.035) / 0.91);
        const k = phase * phase * (3 - 2 * phase);
        const scale = incoming ? 1 / (1 + 2.6 * k) : 1 + k * 0.78;
        const slide = (incoming ? -0.29 : 0.24) * width * k;
        const lift = (incoming ? -0.7 : 0.24) * h * k;
        const opacity = String(1 - clamp((d - 0.32) / 0.56));
        const pose =
          d < 0.01
            ? ""
            : "translate3d(" +
              slide +
              "px," +
              lift +
              "px,0) rotate(" +
              (incoming ? -8 : 9) * k +
              "deg) scale(" +
              scale +
              ")";
        slots[i].style.transform = pose;
        slots[i].style.opacity = opacity;
        if (i === mounted) {
          scene.current!.style.transform = pose;
          scene.current!.style.opacity = opacity;
        }
        copies[i].style.transform =
          d < 0.01 ? "" : "translate3d(" + -width * 0.06 * k + "px,0,0) scale(" + (1 - k * 0.08) + ")";
        copies[i].style.opacity = String(1 - clamp((d - 0.2) / 0.51));
        moving.add(i);
      }
    }
    function update() {
      const middle = el.scrollTop + lastHeight / 2;
      const next = offsets.findIndex((_, i) => i === offsets.length - 1 || offsets[i + 1] > middle);
      if (next !== active) {
        active = next;
        Object.assign(state, { current: active, tilt: 0, spin: 0, velocity: 0, dragged: false });
        show(active);
        if (still) arrive();
      }
      project();
    }
    function settle() {
      update();
      if (touching || flight) return;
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
        if (Number.isFinite(gap) && gap > 1 && gap < height * (swipe ? 0.68 : 0.6)) {
          destination = direction > 0 ? from + 1 : from;
          el.scrollTo({ top: edge, behavior: "smooth" });
          return;
        }
      }
      destination = null;
      arrive();
      if (currentStop() !== active) history.replaceState(null, "", "#" + stops[active].id);
      if (state.lastArrival !== active) {
        state.lastArrival = active;
        sfx("arrive", active);
      }
    }
    function scroll() {
      // Guided steps project synchronously, native gestures arrive just before paint.
      if (flight) return;
      if (el.scrollTop !== previous) direction = Math.sign(el.scrollTop - previous);
      previous = el.scrollTop;
      update();
      clearTimeout(timer);
      timer = window.setTimeout(settle, 110);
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
      width = el.clientWidth;
      place();
      project();
    }
    function go(i: number, push = true) {
      if (!pages[i]) return;
      if (push && location.hash !== "#" + stops[i].id) history.pushState(null, "", "#" + stops[i].id);
      clearTimeout(timer);
      interrupt();
      destination = i;
      fingerStart = null;
      const from = el.scrollTop;
      const target = offsets[i];
      const finish = () => {
        flight = 0;
        el.scrollTop = offsets[i];
        previous = el.scrollTop;
        direction = 0;
        settle();
      };
      if (still || Math.abs(target - from) < lastHeight * 0.035) {
        finish();
        return;
      }

      // Travel through every measured section in either direction. Ease past
      // each centre without stopping, reserving the slowest approach for landing.
      const dir = Math.sign(target - from);
      const route = offsets.filter((y) => dir * (y - from) > 1 && dir * (target - y) >= 0);
      if (dir < 0) route.reverse();
      const count = route.length;
      const step = Math.max(235, 610 / Math.sqrt(count));
      let leg = 0,
        elapsed = 0,
        last = performance.now();
      let start = from;
      depart();
      const animate = (now: number) => {
        // A slow frame should never skip an entire planet.
        elapsed += Math.max(0, Math.min(48, now - last));
        last = now;
        const end = route[leg];
        const final = leg === count - 1;
        const length = Math.min(1.4, Math.abs(end - start) / lastHeight);
        const duration = (step + (final && count > 1 ? 215 : 0)) * Math.sqrt(length);
        const t = clamp(elapsed / duration);
        const exit = leg === 0 ? 0 : 0.42;
        const entry = final ? 0 : 0.42;
        const u = t * t * (3 - 2 * t) + t * (1 - t) * (exit * (1 - t) - entry * t);
        el.scrollTop = start + (end - start) * u;
        update();
        if (t === 1) {
          if (final) return finish();
          elapsed -= duration;
          start = end;
          leg++;
        }
        flight = requestAnimationFrame(animate);
      };
      flight = requestAnimationFrame(animate);
    }
    function click(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.altKey || e.shiftKey || e.ctrlKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const i = stops.findIndex((s) => "#" + s.id === a.hash);
      if (i < 0) return;
      e.preventDefault();
      const step = Number(a.dataset.step);
      if (step && destination !== null) go((destination + step + pages.length) % pages.length);
      else go(i);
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
    arrive();
    place();
    setPositioned(true);
    pages.forEach((p) => resize.observe(p));
    resize.observe(el);
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    el.addEventListener("touchcancel", up, { passive: true });
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("click", click);
    window.addEventListener("hashchange", restore);
    window.addEventListener("keydown", key);
    return () => {
      // A mode switch can happen midway through a flight, before project()
      // gets another chance to reset the outgoing and incoming sections.
      for (const i of moving) {
        slots[i].style.transform = copies[i].style.transform = "";
        slots[i].style.opacity = copies[i].style.opacity = "";
      }
      if (movingScene) history.replaceState(null, "", "#" + stops[active].id);
      cancelAnimationFrame(flight);
      resize.disconnect();
      clearTimeout(timer);

      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("scroll", scroll);
      document.removeEventListener("click", click);
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("keydown", key);
    };
  }, [still, positioned]);
  return { viewport, scene, index, positioned, model, travelling };
}
