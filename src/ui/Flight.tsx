import { useEffect, useRef } from "react";
import { state } from "../lib/state";

const smooth = (n: number) => {
  const x = Math.max(0, Math.min(1, n));
  return x * x * (3 - 2 * x);
};
// Sample the actual display typeface. The accessible HTML title stays in place
// while these points converge and then scatter under the pointer.
function titlePoints(title: HTMLElement) {
  const mask = document.createElement("canvas");
  const { width, height } = title.getBoundingClientRect();
  mask.width = Math.ceil(width);
  mask.height = Math.ceil(height * 1.18);
  const g = mask.getContext("2d", { willReadFrequently: true })!;
  const style = getComputedStyle(title);
  const size = parseFloat(style.fontSize);
  g.letterSpacing = style.letterSpacing;
  g.textBaseline = "middle";
  const words = [title.firstChild!, title.querySelector("em")!.firstChild!];
  words.forEach((node, i) => {
    const range = new Range();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    const b = title.getBoundingClientRect();
    g.font = (i ? "italic " : "") + size + "px " + style.fontFamily;
    g.fillText(node.textContent!.trim(), r.left - b.left, r.top - b.top + r.height / 2);
  });
  const pixels = g.getImageData(0, 0, mask.width, mask.height).data;
  const points = [];
  const step = Math.max(1.6, size / 47);
  for (let y = 0; y < mask.height; y += step)
    for (let x = 0; x < mask.width; x += step) {
      if (pixels[4 * (Math.floor(y) * mask.width + Math.floor(x)) + 3] > 95)
        points.push({
          x,
          y,
          angle: Math.random() * Math.PI * 2,
          r: 30 + Math.random() * 230,
          delay: Math.random() * 0.4,
        });
    }
  return points;
}

export function Flight() {
  const field = useRef<HTMLCanvasElement>(null!);
  useEffect(() => {
    const canvas = field.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const title = document.querySelector<HTMLElement>(".intro h1")!;
    const mobile = state.isTouch;
    const stars = Array.from({ length: mobile ? 180 : 360 }, () => ({
      x: Math.random() - 0.5,
      y: Math.random() - 0.5,
      z: Math.random(),
      size: 0.36 + Math.random() * 0.88,
    }));
    let points: ReturnType<typeof titlePoints> = [];
    let w = 0,
      h = 0,
      frame = 0,
      previous = 0,
      last = state.distance,
      pace = 0,
      alive = true;
    let mouseX = -999,
      mouseY = -999;
    const start = performance.now();
    const move = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    const size = () => {
      w = innerWidth;
      h = innerHeight;
      const dpr = Math.min(devicePixelRatio, mobile ? 1.15 : 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (state.current === 0 && document.fonts.status === "loaded") points = titlePoints(title);
    };
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - previous < 30 && state.distance === last) return;
      const t = (now - start) / 1000,
        dt = Math.min(0.1, (now - previous) / 1000);
      previous = now;
      pace = Math.max(-4, Math.min(4, (state.distance - last) * 14 + pace * Math.exp(-dt * 8)));
      last = state.distance;
      const launch = 1 - smooth(t / 1.9);
      const progress = 0.72 * last + 0.028 * t - launch * 0.86;
      const speed = Math.abs(pace) + launch * 1.5;
      const g = ctx!;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "#d7e7ff";
      const cx = w * 0.54,
        cy = h * 0.48;
      g.fillStyle = "#ffead6";
      for (const star of stars) {
        const z = 0.135 + ((((star.z - progress) % 1) + 1) % 1);
        const x = (star.x * w) / z,
          y = (star.y * h) / z;
        if (x + cx < 0 || x + cx > w || y + cy < 0 || y + cy > h) continue;
        const r = star.size * (1.36 - 0.62 * z);
        g.globalAlpha = Math.min(0.85, 0.55 * (1.14 - z) + 0.19 * speed);
        if (speed > 0.08) {
          const stretch = Math.min(0.16, (0.017 * speed) / z) * (pace < 0 ? -1 : 1);
          g.lineWidth = r;
          g.beginPath();
          g.moveTo(cx + x, cy + y);
          g.lineTo(cx + x * (1 - stretch), cy + y * (1 - stretch));
          g.stroke();
        } else g.fillRect(cx + x, cy + y, r, r);
      }
      g.globalAlpha = 1;
      // Only draw letter dust in the intro, or when a pointer wakes it up.
      if (state.distance < 0.04) {
        const b = title.getBoundingClientRect();
        const x = mouseX - b.left,
          y = mouseY - b.top;
        if (t < 1.85 || (x > -50 && x < b.width + 50 && y > -50 && y < b.height + 50)) {
          g.fillStyle = "#ffcfaa";
          for (const p of points) {
            const d = Math.hypot(p.x - x, p.y - y);
            const k = 1 - smooth((t - p.delay) / 0.98),
              hover = smooth(1 - d / 88);
            if (t > 1.85 && hover < 0.01) continue;
            const a = p.angle + k * 1.6;
            g.globalAlpha = Math.max(0.84 * (1 - smooth((t - 1.1) / 0.74)), hover * 0.89);
            const r = p.r * k + hover * (24 + 9 * Math.sin(t * 2 + p.r));
            g.fillRect(b.left + p.x + r * Math.cos(a), b.top + p.y + r * Math.sin(a), 1.6, 1.6);
          }
          g.globalAlpha = 1;
        }
      }
    }
    size();
    document.fonts.ready.then(() => {
      if (alive) size();
    });
    window.addEventListener("resize", size);
    if (!mobile) window.addEventListener("pointermove", move);
    frame = requestAnimationFrame(draw);
    return () => {
      alive = false;
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas className="flight" ref={field} aria-hidden="true" />;
}
