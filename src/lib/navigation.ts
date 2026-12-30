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
    const passing = new Set<HTMLElement>();
    function clearPasses() {
      for (const page of passing) page.removeAttribute("data-pass");
      passing.clear();
    }
    let mounted = active,
      movingScene = false;
    function depart() {
      if (movingScene || still) return;
      movingScene = true;
      setTravelling(true);
    }
    function arrive() {
      clearPasses();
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
      if (wheelGoal !== null) {
        wheelGoal = Math.max(0, Math.min(el.scrollHeight - lastHeight, goal));
        return;
      }
      interrupt();
      clearTimeout(timer);
      wheelGoal = Math.max(0, Math.min(el.scrollHeight - lastHeight, goal));
      let time = performance.now(),
        position = el.scrollTop;
      const step = (now: number) => {
        if (wheelGoal === null) return;
        const delta = wheelGoal - position;
        const k = 1 - Math.exp(-Math.min(40, Math.max(0, now - time)) / 82);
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
      clearPasses();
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
        const phase = clamp(d / 0.94);
        const k = phase * phase * (3 - 2 * phase);
        // Cancel most of the vertical scroll so each world glides across a
        // common horizon. Both directions use the same reversible path.
        const scale = incoming ? 1 / (1 + 1.45 * k) : 1 + 0.24 * k;
        const slide = (incoming ? -0.245 : 0.295) * width * k;
        const lift = diff * 0.72 * h;
        const fade = clamp((d - 0.14) / 0.68);
        const opacity = String(1 - fade * fade * (3 - 2 * fade));
        const pose = d < 0.001 ? "" : "translate3d(" + slide + "px," + lift + "px,0) scale(" + scale + ")";
        slots[i].style.transform = pose;
        slots[i].style.opacity = opacity;
        if (i === mounted) {
          scene.current!.style.transform = pose;
          scene.current!.style.opacity = opacity;
        }
        const textFade = clamp((d - 0.105) / 0.45);
        copies[i].style.transform = d < 0.001 || d > 0.75 ? "" : "translate3d(0," + diff * h * 0.84 + "px,0)";
        copies[i].style.opacity = String(1 - textFade * textFade * (3 - 2 * textFade));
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
      if (!pages[i] || (flight && destination === i)) return;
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

      // Accelerate once, coast through the intermediate planets, then brake
      // once. Velocity and acceleration are continuous at both joins.
      const span = target - from;
      const count = Math.abs(span) / lastHeight;
      const duration = count < 1 ? 850 * Math.sqrt(count) : 850 + 332 * (count - 1);
      const ramp = Math.min(0.5, 475 / duration);
      const integral = (x: number) => x * x * x * (1 - 0.5 * x);
      const path = (t: number) => {
        if (t < ramp) return (ramp * integral(t / ramp)) / (1 - ramp);
        if (t > 1 - ramp) return 1 - (ramp * integral((1 - t) / ramp)) / (1 - ramp);
        return (t - 0.5 * ramp) / (1 - ramp);
      };
      for (let j = Math.min(active, i) + 1; j < Math.max(active, i); j++) {
        pages[j].dataset.pass = "true";
        passing.add(pages[j]);
      }
      let elapsed = 0,
        last = performance.now();
      depart();
      const animate = (now: number) => {
        elapsed += Math.max(0, Math.min(42, now - last));
        last = now;
        if (elapsed >= duration) return finish();
        el.scrollTop = from + span * path(elapsed / duration);
        update();
        flight = requestAnimationFrame(animate);
      };
      flight = requestAnimationFrame(animate);
    }
    let lastLink: HTMLAnchorElement | null = null,
      lastTap = -Infinity;
    function click(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.altKey || e.shiftKey || e.ctrlKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const i = stops.findIndex((s) => "#" + s.id === a.hash);
      if (i < 0) return;
      e.preventDefault();
      if (lastLink === a && e.timeStamp - lastTap < 340) return;
      lastLink = a;
      lastTap = e.timeStamp;
      const step = Number(a.dataset.step);
      if (step && destination !== null && flight) return;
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
      clearPasses();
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
