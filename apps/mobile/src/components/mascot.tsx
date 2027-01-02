import { Image } from "react-native";

/* eslint-disable @typescript-eslint/no-require-imports */
const MASCOT_SOURCES = {
  cheer: require("../../assets/mascot/cheer.png"),
  wave: require("../../assets/mascot/wave.png"),
  read: require("../../assets/mascot/read.png"),
  sleep: require("../../assets/mascot/sleep.png"),
  wink: require("../../assets/mascot/wink.png"),
  love: require("../../assets/mascot/love.png"),
  think: require("../../assets/mascot/think.png"),
  sad: require("../../assets/mascot/sad.png"),
  wow: require("../../assets/mascot/wow.png"),
} as const;
/* eslint-enable @typescript-eslint/no-require-imports */

export type MascotPose = keyof typeof MASCOT_SOURCES;

/** CTS Chibi Mascot. Rounded sticker framing so it looks crisp on both light and dark surfaces. */
export function Mascot({ pose, size }: { pose: MascotPose; size: number }) {
  return (
    <Image
      source={MASCOT_SOURCES[pose]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      resizeMode="contain"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        backgroundColor: "#ffffff",
      }}
    />
  );
}
