import { useEffect } from "react";

type Props = { leaving: boolean; onEnter: () => void };

// Load the fonts and hero in parallel with the eclipse. A deep link goes
// straight to its destination and a slow image never blocks navigation.
export function Launch({ leaving, onEnter }: Props) {
  useEffect(() => {
    if (leaving) return;
    let active = true;
    const art = document.querySelector<HTMLImageElement>(".intro .still");
    const minTime = new Promise<void>((resolve) => window.setTimeout(resolve, 1650));
    const ready = Promise.allSettled([document.fonts.ready, art?.decode(), minTime]);
    const maxTime = window.setTimeout(onEnter, 2800);
    ready.then(() => {
      if (active) onEnter();
    });
    window.addEventListener("keydown", onEnter);
    window.addEventListener("wheel", onEnter, { passive: true });
    window.addEventListener("touchmove", onEnter, { passive: true });
    return () => {
      active = false;
      clearTimeout(maxTime);
      window.removeEventListener("keydown", onEnter);
      window.removeEventListener("wheel", onEnter);
      window.removeEventListener("touchmove", onEnter);
    };
  }, [onEnter, leaving]);
  return (
    <div className="launch" data-leaving={leaving}>
      <div className="orrery" aria-hidden="true">
        <svg viewBox="-260 -220 520 440" fill="none">
          <g stroke="#cebba6" strokeWidth=".75">
            <circle r="187" opacity=".32" strokeDasharray="1 6" />
            <circle r="159" opacity=".22" />
            <ellipse rx="242" ry="99" transform="rotate(-28)" opacity=".41" />
            <ellipse rx="212" ry="70" transform="rotate(32)" opacity=".24" />
          </g>
          <g className="revolve">
            <circle r="159" stroke="#ffe8cf" strokeWidth="1" strokeDasharray="118 882" opacity=".66" />
            <circle cx="159" r="6" fill="#ffcc98" />
            <circle cx="-159" r="3.5" fill="#c0d6ff" />
          </g>
          <path d="M0 -200V-177 M0 177V200 M-200 0H-177 M177 0H200" stroke="#b9bbd1" opacity=".76" />
        </svg>
        <div className="eclipse">
          <i />
        </div>
      </div>
      <div className="launch-name">
        Anadi <em>Tripathi.</em>
      </div>
      <div className="launch-caption mono" role="status">
        Entering orbit
      </div>
      <button className="mono" type="button" onClick={onEnter}>
        Skip intro <span aria-hidden="true">↗</span>
      </button>
    </div>
  );
}
