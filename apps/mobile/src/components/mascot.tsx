import { SvgXml } from "react-native-svg";
import { mascotSvg } from "./mascot-svg";

export type MascotPose = keyof typeof mascotSvg;

/** Capy. Decorative: always put the meaning in text next to it. */
export function Mascot({ pose, size }: { pose: MascotPose; size: number }) {
  return <SvgXml xml={mascotSvg[pose]} width={size} height={size} />;
}
