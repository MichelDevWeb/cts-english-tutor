export const MASCOT_POSES = [
  "wave",
  "read",
  "cheer",
  "sleep",
  "wink",
  "love",
  "think",
  "sad",
  "wow",
] as const;
export type MascotPose = (typeof MASCOT_POSES)[number];

const C = {
  fur: "#cf9b6e",
  furDark: "#b98257",
  ear: "#a36f49",
  light: "#f5dcbd",
  dark: "#43291c",
  blush: "#ff9c8a",
  teal: "#0f766e",
  tealLight: "#2fb3a6",
  orange: "#f9a11b",
  leaf: "#58b368",
};

const line = { fill: "none", stroke: C.dark, strokeWidth: 4.5, strokeLinecap: "round" } as const;

const HEART = "M0 9C-16-3-9-13 0-6 9-13 16-3 0 9z";

function Eye({ x, look = 0, big = false }: { x: number; look?: number; big?: boolean }) {
  return (
    <>
      <ellipse cx={x} cy={84} rx={big ? 12.5 : 11} ry={big ? 14.5 : 12.5} fill={C.dark} />
      <circle cx={x + 3.5} cy={79 + look} r={4.5} fill="#fff" />
      <circle cx={x - 4} cy={89 + look} r={2.2} fill="#fff" opacity={0.85} />
    </>
  );
}

function Eyes({ pose }: { pose: MascotPose }) {
  switch (pose) {
    case "cheer":
      return <path d="M39 88q10-14 20 0M141 88q10-14 20 0" {...line} />;
    case "sleep":
      return <path d="M39 83q10 10 20 0M141 83q10 10 20 0" {...line} />;
    case "wink":
      return (
        <>
          <Eye x={49} />
          <path d="M141 88q10-14 20 0" {...line} />
        </>
      );
    case "love":
      return (
        <g fill="#e5484d">
          <path d={HEART} transform="translate(49 85) scale(1.25)" />
          <path d={HEART} transform="translate(151 85) scale(1.25)" />
        </g>
      );
    case "think":
      return (
        <>
          <Eye x={49} look={-3} />
          <Eye x={151} look={-3} />
          <path d="M40 64q9-4 17 0M142 60q9-7 18-2" {...line} strokeWidth={4} />
        </>
      );
    case "sad":
      return (
        <>
          <Eye x={49} look={2} />
          <Eye x={151} look={2} />
          <path d="M39 68q9-1 15-8M161 68q-9-1-15-8" {...line} strokeWidth={4} />
          <path d="M163 98c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="#7cc8ee" />
        </>
      );
    case "wow":
      return (
        <>
          <Eye x={49} big />
          <Eye x={151} big />
          <path d="M41 61q8-6 16 0M143 61q8-6 16 0" {...line} strokeWidth={4} />
        </>
      );
    default:
      return (
        <>
          <Eye x={49} />
          <Eye x={151} />
        </>
      );
  }
}

function Mouth({ pose }: { pose: MascotPose }) {
  switch (pose) {
    case "cheer":
    case "love":
    case "wink":
      return (
        <>
          <path d="M88 110h24c0 10-5 16-12 16s-12-6-12-16z" fill={C.dark} />
          <ellipse cx={100} cy={122} rx={6.5} ry={3.5} fill={C.blush} />
        </>
      );
    case "sad":
      return <path d="M91 119q9-9 18 0" {...line} strokeWidth={3.5} />;
    case "wow":
      return <ellipse cx={100} cy={117} rx={7} ry={8.5} fill={C.dark} />;
    case "think":
      return <path d="M93 116q7-4 14 0" {...line} strokeWidth={3.5} />;
    default:
      return <path d="M88 111q6 7.5 12 0q6 7.5 12 0" {...line} strokeWidth={3.5} />;
  }
}

function Head({ pose }: { pose: MascotPose }) {
  return (
    <>
      {[48, 152].map((x) => (
        <g key={x}>
          <circle cx={x} cy={40} r={10.5} fill={C.ear} />
          <circle cx={x} cy={42} r={5} fill={C.blush} />
        </g>
      ))}
      <path
        d="M100 32c46 0 66 17 71 50l3 12c5 33-22 49-74 49s-79-16-74-49l3-12c5-33 25-50 71-50z"
        fill={C.fur}
      />
      <ellipse cx={40} cy={110} rx={11} ry={7} fill={C.blush} opacity={0.75} />
      <ellipse cx={160} cy={110} rx={11} ry={7} fill={C.blush} opacity={0.75} />
      <rect x={56} y={76} width={88} height={60} rx={28} fill={C.light} />
      <rect x={83} y={84} width={34} height={15} rx={7.5} fill={C.dark} />
      <ellipse cx={93} cy={91} rx={2.5} ry={1.8} fill={C.furDark} />
      <ellipse cx={107} cy={91} rx={2.5} ry={1.8} fill={C.furDark} />
      <Mouth pose={pose} />
      <Eyes pose={pose} />
      <circle cx={100} cy={22} r={15} fill={C.orange} />
      <path
        d="M91 18q3-6 9-6"
        fill="none"
        stroke="#fde08a"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <path d="M101 8c2-7 9-9 16-7-1 7-9 11-16 7z" fill={C.leaf} />
    </>
  );
}

function Arm({ d }: { d: string }) {
  return <path d={d} fill="none" stroke={C.furDark} strokeWidth={16} strokeLinecap="round" />;
}

function Sitting({ pose }: { pose: MascotPose }) {
  return (
    <>
      <path
        d="M100 122c32 0 45 24 44 46-1 16-16 22-44 22s-43-6-44-22c-1-22 12-46 44-46z"
        fill={C.fur}
      />
      <ellipse cx={100} cy={171} rx={25} ry={17} fill={C.light} />
      <ellipse cx={77} cy={189} rx={13} ry={7.5} fill={C.ear} />
      <ellipse cx={123} cy={189} rx={13} ry={7.5} fill={C.ear} />
      <path d="M116 146l17 22-13 6-13-22z" fill={C.teal} />
      <path d="M64 134h72l2 11q-38 18-76 0z" fill={C.tealLight} />
      <Head pose={pose} />
      {pose === "wave" && (
        <>
          <Arm d="M64 158l-3 11" />
          <g className="capy-wave">
            <Arm d="M138 158l25-19" />
          </g>
        </>
      )}
      {pose === "cheer" && (
        <>
          <Arm d="M62 158L37 139M138 158l25-19" />
          <circle cx={16} cy={62} r={5} fill={C.orange} />
          <circle cx={186} cy={58} r={5} fill={C.tealLight} />
          <circle cx={178} cy={26} r={4} fill={C.blush} />
          <circle cx={22} cy={28} r={4} fill={C.tealLight} />
          <path d="M14 112l3 6 6 1-5 4 1 7-5-4-6 3 2-7-5-4 7-1z" fill={C.orange} />
          <path d="M188 108l3 6 6 1-5 4 1 7-5-4-6 3 2-7-5-4 7-1z" fill={C.orange} />
        </>
      )}
      {pose === "wink" && <Arm d="M64 158l-3 11M138 158l25-19" />}
      {pose === "love" && (
        <>
          <Arm d="M62 157l20 8M138 157l-20 8" />
          <g fill="#e5484d">
            <path d={HEART} transform="translate(180 40) rotate(12)" />
            <path d={HEART} transform="translate(20 46) rotate(-14) scale(.75)" />
            <path d={HEART} transform="translate(100 164) scale(1.3)" />
          </g>
        </>
      )}
      {pose === "think" && (
        <>
          <Arm d="M64 158l-3 11M138 162l-18-20" />
          <path
            d="M170 24q2-11 12-10 11 2 8 12-2 6-9 9v6"
            {...line}
            stroke={C.orange}
            strokeWidth={6}
          />
          <circle cx={181} cy={52} r={4} fill={C.orange} />
        </>
      )}
      {pose === "sad" && <Arm d="M64 158l-3 13M136 158l3 13" />}
      {pose === "wow" && (
        <>
          <Arm d="M62 158L44 136M138 158l18-22" />
          <path d="M170 22l6-12M180 34l13-5M30 22l-6-12M20 34L7 29" {...line} stroke={C.orange} />
        </>
      )}
      {pose === "read" && (
        <>
          <path d="M56 146q23-7 44 3 21-10 44-3v33q-23-7-44 4-21-11-44-4z" fill="#fff8e8" />
          <path d="M56 151q23-7 44 4 21-11 44-4v34q-23-7-44 4-21-11-44-4z" fill={C.teal} />
          <path d="M100 156v31" stroke={C.tealLight} strokeWidth={3} />
          <path
            d="M70 179l7-16 7 16M73 174h8M116 163v16h7q5 0 5-5t-5-4h-7 6q4 0 4-3.5t-4-3.5z"
            {...line}
            strokeWidth={3.5}
            stroke="#fde68a"
          />
          <Arm d="M55 163v6M145 163v6" />
        </>
      )}
    </>
  );
}

function Sleeping() {
  return (
    <>
      <g className="capy-breathe">
        <ellipse cx={140} cy={149} rx={54} ry={42} fill={C.furDark} />
        <ellipse cx={168} cy={187} rx={16} ry={8} fill={C.ear} />
      </g>
      <g transform="translate(-20 50)">
        <Head pose="sleep" />
      </g>
      <ellipse cx={46} cy={189} rx={14} ry={8} fill={C.ear} />
      <ellipse cx={114} cy={189} rx={14} ry={8} fill={C.ear} />
      <path
        d="M136 58h14l-14 16h14M164 26h19l-19 22h19"
        {...line}
        stroke={C.tealLight}
        strokeWidth={5.5}
      />
    </>
  );
}

/** The capybara mascot. Decorative: always put the meaning in text next to it. */
export function Mascot({ pose, className }: { pose: MascotPose; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      {pose === "sleep" ? <Sleeping /> : <Sitting pose={pose} />}
    </svg>
  );
}
