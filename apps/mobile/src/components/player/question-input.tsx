import {
  splitBlanks,
  type QuestionResponse,
  type ResponseOf,
  type StudentQuestion,
} from "@cts/shared";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { RotateCcw } from "../icons";
import { AnimatedPressable } from "../motion";
import { Text, TextInput } from "../text";

const LETTERS = "ABCDEF";

export function instructionFor(q: StudentQuestion): string {
  const map: Record<StudentQuestion["type"], string> = {
    mcq: t.play.chooseOne,
    fill_blank: t.play.fillBlanks,
    verb_form: t.play.verbForm,
    reorder: t.play.reorder,
    rewrite: t.play.rewrite,
    reading: t.play.reading,
    error_id: t.play.errorId,
    pronunciation: t.play.pronunciation,
    stress: t.play.stress,
    writing: t.play.writeHere,
    speaking: t.play.speaking,
  };
  return map[q.type];
}

function Choices({
  options,
  value,
  onPick,
  render,
}: {
  options: readonly string[];
  value: number | null;
  onPick: (i: number) => void;
  render?: (i: number) => ReactNode;
}) {
  const { colors, surface } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
      {options.map((o, i) => {
        const on = value === i;
        return (
          <AnimatedPressable
            key={i}
            accessibilityRole="radio"
            aria-checked={on}
            accessibilityLabel={o}
            haptic="selection"
            scaleTo={0.98}
            onPress={() => onPick(i)}
            style={[
              s.choice,
              {
                backgroundColor: on ? colors["primary-soft"] : surface.surface,
                borderColor: on ? colors.primary : colors.line,
              },
            ]}
          >
            <View
              style={[
                s.letter,
                { backgroundColor: on ? colors.primary : colors.canvas },
              ]}
            >
              <Text style={[s.letterText, { color: on ? surface.onPrimary : colors.ink }]}>
                {LETTERS[i]}
              </Text>
            </View>
            <Text style={[s.choiceText, { color: colors.ink }]}>{render ? render(i) : o}</Text>
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

function Gap({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (v: string) => void;
}) {
  const { colors, surface } = useTheme();
  return (
    <TextInput
      accessibilityLabel={label}
      autoCapitalize="none"
      autoCorrect={false}
      value={value}
      onChangeText={onChange}
      style={[
        s.gap,
        { backgroundColor: surface.inputBg, borderColor: colors.line, color: colors.ink },
      ]}
    />
  );
}

function Gaps({
  stem,
  values,
  onChange,
}: {
  stem: string;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const { colors } = useTheme();
  const parts = splitBlanks(stem);
  const numbered = parts.map((p, i) => (i < parts.length - 1 ? `${p}(${i + 1}) ____` : p)).join("");
  return (
    <View style={{ gap: 12 }}>
      <Text style={[s.stem, { color: colors.ink }]}>{parts.length > 2 ? numbered : stem}</Text>
      {parts.slice(0, -1).map((_, i) => (
        <View key={i} style={s.gapRow}>
          {parts.length > 2 && (
            <Text style={[s.gapNumber, { color: colors.muted }]}>({i + 1})</Text>
          )}
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
            <Gap
              value={values[i] ?? ""}
              label={`${t.play.typeHere} ${i + 1}`}
              onChange={(v) => {
                const next = [...values];
                next[i] = v;
                onChange(next);
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

function Underlined({ word, part }: { word: string; part: string }) {
  const at = word.toLowerCase().indexOf(part.toLowerCase());
  if (at < 0) return <Text>{word}</Text>;
  return (
    <Text>
      {word.slice(0, at)}
      <Text style={{ textDecorationLine: "underline", fontWeight: "800" }}>
        {word.slice(at, at + part.length)}
      </Text>
      {word.slice(at + part.length)}
    </Text>
  );
}

export function QuestionInput({
  q,
  value,
  onChange,
}: {
  q: StudentQuestion;
  value: QuestionResponse;
  onChange: (r: QuestionResponse) => void;
}) {
  const { colors, surface } = useTheme();
  switch (q.type) {
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress": {
      const v = value as ResponseOf<"mcq">;
      const pick = (choice: number) => onChange({ type: q.type, choice });
      if (q.type === "mcq" || q.type === "error_id") {
        return (
          <View style={{ gap: 16 }}>
            <Text style={[s.stem, { color: colors.ink }]}>
              {q.type === "mcq" ? q.stem : q.sentence}
            </Text>
            <Choices options={q.options} value={v.choice} onPick={pick} />
          </View>
        );
      }
      const words = q.words.map((w) => w.word);
      return (
        <Choices
          options={words}
          value={v.choice}
          onPick={pick}
          render={
            q.type === "pronunciation"
              ? (i) => <Underlined word={q.words[i]!.word} part={q.words[i]!.underlined} />
              : undefined
          }
        />
      );
    }
    case "fill_blank":
    case "verb_form": {
      const v = value as ResponseOf<"fill_blank">;
      return (
        <View style={{ gap: 12 }}>
          {q.type === "fill_blank" && q.wordBank.length > 0 && (
            <View style={s.bank}>
              {q.wordBank.map((w) => (
                <Text
                  key={w}
                  style={[
                    s.bankWord,
                    { color: colors["accent-dark"], backgroundColor: colors["accent-soft"] },
                  ]}
                >
                  {w}
                </Text>
              ))}
            </View>
          )}
          <Gaps
            stem={q.stem}
            values={v.blanks}
            onChange={(blanks) => onChange({ type: q.type, blanks })}
          />
        </View>
      );
    }
    case "reorder": {
      const v = value as ResponseOf<"reorder">;
      const used = new Set(v.order);
      return (
        <View style={{ gap: 16 }}>
          <View
            style={[s.tray, { borderColor: colors.line }]}
            accessibilityLiveRegion="polite"
          >
            {v.order.map((i, n) => (
              <AnimatedPressable
                key={n}
                accessibilityRole="button"
                haptic="selection"
                onPress={() =>
                  onChange({ type: "reorder", order: v.order.filter((_, k) => k !== n) })
                }
                style={[
                  s.tile,
                  { backgroundColor: colors.primary, borderColor: colors["primary-dark"] },
                ]}
              >
                <Text style={[s.tileText, { color: surface.onPrimary }]}>{q.fragments[i]}</Text>
              </AnimatedPressable>
            ))}
          </View>
          <View style={s.tiles}>
            {q.fragments.map((f, i) =>
              used.has(i) ? null : (
                <AnimatedPressable
                  key={i}
                  accessibilityRole="button"
                  haptic="selection"
                  onPress={() => onChange({ type: "reorder", order: [...v.order, i] })}
                  style={[
                    s.tile,
                    { backgroundColor: surface.surface, borderColor: colors.line },
                  ]}
                >
                  <Text style={[s.tileText, { color: colors.ink }]}>{f}</Text>
                </AnimatedPressable>
              ),
            )}
          </View>
          {v.order.length > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => onChange({ type: "reorder", order: [] })}
              style={s.link}
            >
              <RotateCcw size={20} color={colors.muted} />
              <Text style={[s.linkText, { color: colors.muted }]}>{t.play.reorderAgain}</Text>
            </Pressable>
          )}
        </View>
      );
    }
    case "rewrite": {
      const v = value as ResponseOf<"rewrite">;
      return (
        <View style={{ gap: 12 }}>
          <Text style={[s.stem, { color: colors.ink }]}>{q.original}</Text>
          <Text style={[s.stem, { color: colors["primary-dark"], fontWeight: "800" }]}>
            {q.cue} …
          </Text>
          <TextInput
            accessibilityLabel={t.play.typeHere}
            autoCapitalize="none"
            multiline
            value={v.text}
            onChangeText={(text) => onChange({ type: "rewrite", text })}
            style={[
              s.input,
              {
                minHeight: 96,
                backgroundColor: surface.inputBg,
                borderColor: colors.line,
                color: colors.ink,
              },
            ]}
          />
        </View>
      );
    }
    case "reading": {
      const v = value as ResponseOf<"reading">;
      const set = (i: number, a: number | boolean | string) => {
        const items = [...v.items];
        items[i] = a;
        onChange({ type: "reading", items });
      };
      return (
        <View style={{ gap: 20 }}>
          <View style={[s.passage, { backgroundColor: surface.surface }]}>
            {q.title && (
              <Text style={[s.stem, { fontWeight: "800", color: colors.ink }]}>{q.title}</Text>
            )}
            <Text style={[s.passageText, { color: colors.ink }]}>{q.passage}</Text>
          </View>
          {q.items.map((item, i) => (
            <View key={i} style={{ gap: 10 }}>
              <Text style={[s.stem, { fontWeight: "800", color: colors.ink }]}>
                {i + 1}. {item.kind === "true_false" ? item.statement : item.stem}
              </Text>
              {item.kind === "mcq" && (
                <Choices
                  options={item.options}
                  value={typeof v.items[i] === "number" ? (v.items[i] as number) : null}
                  onPick={(c) => set(i, c)}
                />
              )}
              {item.kind === "true_false" && (
                <Choices
                  options={[t.play.yes, t.play.no]}
                  value={v.items[i] === true ? 0 : v.items[i] === false ? 1 : null}
                  onPick={(c) => set(i, c === 0)}
                />
              )}
              {item.kind === "short_answer" && (
                <TextInput
                  accessibilityLabel={`${t.play.typeHere} ${i + 1}`}
                  autoCapitalize="none"
                  value={typeof v.items[i] === "string" ? (v.items[i] as string) : ""}
                  onChangeText={(text) => set(i, text)}
                  style={[
                    s.input,
                    { backgroundColor: surface.inputBg, borderColor: colors.line, color: colors.ink },
                  ]}
                />
              )}
            </View>
          ))}
        </View>
      );
    }
    case "writing":
    case "speaking": {
      const v = value as ResponseOf<"writing">;
      const words = v.text.trim() ? v.text.trim().split(/\s+/).length : 0;
      return (
        <View style={{ gap: 12 }}>
          <Text style={[s.stem, { color: colors.ink }]}>{q.prompt}</Text>
          {q.type === "speaking" && q.targetSentence && (
            <Text
              style={[
                s.target,
                { color: colors.ink, backgroundColor: colors["accent-soft"] },
              ]}
            >
              {q.targetSentence}
            </Text>
          )}
          <TextInput
            accessibilityLabel={t.play.writeHere}
            multiline
            value={v.text}
            onChangeText={(text) => onChange({ type: q.type, text })}
            style={[
              s.input,
              {
                minHeight: q.type === "writing" ? 180 : 96,
                backgroundColor: surface.inputBg,
                borderColor: colors.line,
                color: colors.ink,
              },
            ]}
          />
          {q.type === "writing" && (
            <Text style={{ color: colors.muted, fontSize: 16 }}>
              {words} {t.play.words}
            </Text>
          )}
        </View>
      );
    }
  }
}

const s = StyleSheet.create({
  stem: { fontSize: 22, lineHeight: 32, fontWeight: "700" },
  choice: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  letter: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  letterText: { fontSize: 18, fontWeight: "800" },
  choiceText: { flex: 1, fontSize: 22, fontWeight: "700" },
  gapRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  gapNumber: { fontSize: 20, fontWeight: "800" },
  gap: {
    width: "100%",
    minWidth: 0,
    minHeight: 56,
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 22,
    fontWeight: "700",
  },
  input: {
    minHeight: 56,
    borderWidth: 2,
    borderRadius: 14,
    padding: 14,
    fontSize: 20,
    textAlignVertical: "top",
  },
  bank: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bankWord: {
    fontSize: 18,
    fontWeight: "800",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    overflow: "hidden",
  },
  tray: {
    minHeight: 80,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    padding: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: "dashed",
  },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    minHeight: 56,
    minWidth: 56,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  tileText: { fontSize: 22, fontWeight: "800" },
  link: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8 },
  linkText: { fontSize: 18, fontWeight: "800" },
  passage: { borderRadius: 16, padding: 16, gap: 8 },
  passageText: { fontSize: 20, lineHeight: 30 },
  target: {
    fontSize: 24,
    fontWeight: "800",
    borderRadius: 16,
    padding: 16,
    overflow: "hidden",
  },
});
