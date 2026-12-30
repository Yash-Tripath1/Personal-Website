import { PROJECTS, ABOUT, CONTACT, state } from "../lib/state";
import { hashWord } from "../scene/textures";
import vynt from "../art/stills/vynt.webp";
import memoir from "../art/stills/memoir.webp";
import home from "../art/stills/home.webp";
import bend from "../art/stills/bendlab.webp";

const sequence = (count: number) => Array.from({ length: count }, (_, i) => i);
const greetings = [
  ["Guten Morgen!", "Good morning!"],
  ["Wie geht’s?", "How are you?"],
  ["Bis bald!", "See you soon!"],
];
const verse = [
  ["We are such stuff", "As dreams are made on", "The Tempest"],
  ["The rest is silence.", "", "Hamlet"],
  ["All the world’s a stage,", "", "As You Like It"],
];

function Cards({ camera }: { camera: boolean }) {
  return (
    <>
      {camera && (
        <g className="focus-frame">
          {sequence(4).map((i) => (
            <path key={i} d="M-175 -225H-225V-175" transform={"rotate(" + i * 90 + ")"} strokeWidth="7" />
          ))}
          <rect x="-224" y="-224" width="448" height="448" fill="white" stroke="none" className="shutter" />
        </g>
      )}
      {(camera ? [vynt] : [home, memoir, bend]).map((picture, i) => {
        const j = camera ? 0 : i - 1;
        return (
          <g key={i} transform={"translate(" + j * 239 + " " + j * j * 35 + ") rotate(" + (camera ? -9 : j * 14) + ")"}>
            <g className="instant" style={{ animationDelay: i * 0.09 + "s" }}>
              <rect x="-135" y="-152" width="270" height="312" fill="#fff5e2" rx="5" stroke="none" />
              <rect x="-123" y="-140" width="246" height="246" fill="#121426" stroke="none" />
              <svg x="-123" y="-140" width="246" height="246" overflow="hidden">
                <image href={picture} x="-52" y="-52" width="350" height="350" />
              </svg>
              <path d="M-58 132h116" stroke="#af8664" opacity=".7" />
            </g>
          </g>
        );
      })}
    </>
  );
}

function Motif({ index, turn }: { index: number; turn: number }) {
  if (index === 0)
    return (
      <g transform="rotate(-24)">
        <path className="sweep" d="M-450 -54C-710 212 583 107 471 -15" strokeWidth="4" />
        <circle r="9" fill="#fff" className="spark">
          <animateMotion dur="1.68s" fill="freeze" path="M-450 -54C-710 212 583 107 471 -15" />
        </circle>
      </g>
    );
  if (index === ABOUT || index === CONTACT)
    return (
      <g>
        {sequence(12).map((i) => (
          <g key={i} transform={"rotate(" + i * 30 + ")"}>
            <path
              className="sparkle"
              style={{ animationDelay: i * 0.05 + "s" }}
              d="M0 -315l5 18 18 5-18 5-5 18-5-18-18-5 18-5Z"
              fill="currentColor"
            />
          </g>
        ))}
      </g>
    );
  const id = PROJECTS[index - 1].id;
  switch (id) {
    case "surfgambit":
      return (
        <g className="blueprint">
          <rect x="-215" y="-154" width="430" height="308" rx="15" fill="#051825" fillOpacity=".86" />
          {[
            "M-215 -108H215",
            "M-178 -70H-20V115H-178Z",
            "M12 -64H174M12 -32H149M12 0H162M12 32H129",
            "M12 75H142V113H12Z",
          ].map((d, i) => (
            <path className="sweep" key={i} d={d} strokeWidth="5" style={{ animationDelay: i * 0.16 + "s" }} />
          ))}
          {sequence(3).map((i) => (
            <circle key={i} cx={-187 + i * 20} cy="-131" r="5" fill="currentColor" />
          ))}
        </g>
      );
    case "vynt":
    case "memoir":
      return <Cards camera={id === "vynt"} />;
    case "veyra": {
      const seed = hashWord(state.word || "void")[0];
      return (
        <g className="mandala">
          {sequence(19).map((i) => (
            <ellipse
              key={i}
              rx={80 + (seed % 87)}
              ry="313"
              transform={"rotate(" + (i * 180) / 19 + ")"}
              stroke={"hsl(" + ((seed + i * 6) % 360) + " 90% 80%)"}
              className="sweep"
              style={{ animationDelay: i * 0.018 + "s" }}
            />
          ))}
        </g>
      );
    }
    case "klar":
    case "shakespeare": {
      const german = id === "klar";
      const [first, second, source] = german ? greetings[turn % 3] : verse[turn % 3];
      return (
        <g className="inscription">
          <rect
            x="-334"
            y="-110"
            width="668"
            height="220"
            rx="110"
            fill="#080f20"
            fillOpacity=".92"
            strokeOpacity=".6"
          />
          <text y={german ? 0 : second ? -32 : -5} fontSize={german ? 88 : 61}>
            {first}
          </text>
          {!german && second && (
            <text y="27" fontSize="61" fontStyle="italic">
              {second}
            </text>
          )}
          <text y={german ? 57 : 75} className="attribution">
            {german ? second : source}
          </text>
        </g>
      );
    }
    case "roadsos":
      return (
        <g>
          {sequence(4).map((i) => (
            <circle className="echo" key={i} r="300" style={{ animationDelay: i * 0.28 + "s" }} strokeWidth="5" />
          ))}
          <path d="M-234 0H-72L-42 -80L3 96L36 -40L64 0H234" strokeWidth="8" className="sweep" />
        </g>
      );
    case "forge":
      return (
        <g transform="rotate(-34)">
          {["#ff8b64", "#ffd379", "#dc87d3", "#89e1ec"].map((color, i) => (
            <g key={color} transform={"translate(0 " + (i * 64 - 84) + ")"}>
              {sequence(8).map((j) => (
                <path
                  key={j}
                  d={"M-289 " + (44 + j * 7) + "Q-72 -129 82 " + j * 7 + "T294 " + (-7 + j * 6)}
                  stroke={color}
                  strokeWidth={j === 7 ? 2 : 9}
                  strokeLinecap="round"
                  className="sweep"
                  style={{ animationDelay: i * 0.14 + j * 0.016 + "s" }}
                />
              ))}
            </g>
          ))}
        </g>
      );
    case "matching":
      return (
        <g transform="rotate(-14)">
          {[2, 0, 4, 1, 3].map((j, i) => {
            const y = (i - 2) * 75,
              end = (j - 2) * 75;
            const path = "M-240 " + y + "C-58 " + y + " 58 " + end + " 240 " + end;
            return (
              <g key={i}>
                <path d={path} className="sweep" style={{ animationDelay: i * 0.12 + "s" }} strokeWidth="3" />
                <circle cx="-240" cy={y} r="9" fill="#9cf0ff" />
                <circle cx="240" cy={end} r="9" fill="#ffcfaa" />
                <circle r="6" fill="white">
                  <animateMotion dur="1.25s" begin={i * 0.12 + "s"} path={path} fill="freeze" />
                </circle>
              </g>
            );
          })}
        </g>
      );
    case "bendlab":
      return (
        <g className="mandala">
          {sequence(34).map((i) => (
            <g key={i} transform={"rotate(" + (i * 360) / 34 + ")"}>
              <path
                d="M0 -70 Q-47 -160 0 -283 Q47 -160 0 -70"
                fill={i % 2 ? "#ffad35b0" : "#ffe683c9"}
                stroke="#ffe1a1"
                className="petal"
                style={{ animationDelay: i * 0.017 + "s" }}
              />
            </g>
          ))}
          <circle r="86" fill="#39212a" stroke="#f9ca7a" />
          {sequence(110).map((i) => (
            <circle
              key={i}
              r="3.7"
              fill="#ffdb8b"
              stroke="none"
              transform={"rotate(" + i * 137.508 + ") translate(" + Math.sqrt(i) * 7.65 + " 0)"}
            />
          ))}
        </g>
      );
  }
}
export function Reaction({ index, turn }: { index: number; turn: number }) {
  return (
    <svg
      aria-hidden="true"
      className="reaction"
      viewBox="-467 -370 934 740"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      style={{ color: PROJECTS[index - 1]?.accent ?? "#ffdaa3" }}
    >
      <Motif index={index} turn={turn} />
    </svg>
  );
}
