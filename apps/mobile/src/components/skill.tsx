import { skillColors, type Skill } from "@cts/shared";
import {
  AudioLines,
  BookOpen,
  FileText,
  Headphones,
  Mic,
  PenLine,
  SpellCheck,
  type LucideIcon,
} from "./icons";
import { View } from "react-native";

const ICON: Record<Skill, LucideIcon> = {
  vocabulary: BookOpen,
  grammar: SpellCheck,
  reading: FileText,
  listening: Headphones,
  writing: PenLine,
  speaking: Mic,
  pronunciation: AudioLines,
};

/** Icon tile of a skill, same icons and colours as the web. */
export function SkillTile({ skill }: { skill: Skill }) {
  const Icon = ICON[skill];
  const { dark, soft } = skillColors[skill];
  return (
    <View
      style={{
        width: 52,
        height: 52,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: soft,
      }}
    >
      <Icon size={26} color={dark} />
    </View>
  );
}
