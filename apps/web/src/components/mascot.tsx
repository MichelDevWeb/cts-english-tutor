export const MASCOT_POSES = [
  "cheer",
  "wave",
  "read",
  "sleep",
  "wink",
  "love",
  "think",
  "sad",
  "wow",
] as const;

export type MascotPose = (typeof MASCOT_POSES)[number];

/** CTS Chibi Mascot. Decorative: always put the meaning in text next to it. */
export function Mascot({
  pose = "wave",
  className = "size-32",
}: {
  pose?: MascotPose;
  className?: string;
}) {
  return (
    <img
      src={`/mascot/${pose}.png`}
      alt=""
      aria-hidden
      className={`rounded-3xl bg-white object-contain ring-1 ring-line ${className}`}
    />
  );
}
