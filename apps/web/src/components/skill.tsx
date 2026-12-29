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
} from "lucide-react";
import { t } from "@/lib/i18n";

const ICON: Record<Skill, LucideIcon> = {
  vocabulary: BookOpen,
  grammar: SpellCheck,
  reading: FileText,
  listening: Headphones,
  writing: PenLine,
  speaking: Mic,
  pronunciation: AudioLines,
};

/** Icon tile of a skill. Decorative: put the skill or the exercise name next to it. */
export function SkillTile({ skill }: { skill: Skill }) {
  const Icon = ICON[skill];
  const { dark, soft } = skillColors[skill];
  return (
    <span
      aria-hidden
      className="grid size-13 shrink-0 place-items-center rounded-2xl"
      style={{ color: dark, background: soft }}
    >
      <Icon size={26} />
    </span>
  );
}

export function SkillBadge({ skill }: { skill: Skill }) {
  const Icon = ICON[skill];
  const { dark, soft } = skillColors[skill];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap"
      style={{ color: dark, background: soft }}
    >
      <Icon size={14} aria-hidden />
      {t.skills[skill]}
    </span>
  );
}
