import { z } from "zod";
import { sourcesSchema, nonEmptyText } from "./common";

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "determiner",
  "interjection",
  "phrase",
  "phrasal_verb",
  "idiom",
] as const;
export const partOfSpeechSchema = z.enum(PARTS_OF_SPEECH);

export const vocabItemSchema = z.object({
  word: nonEmptyText(),
  /** IPA between slashes, e.g. "/ˈɡɑːdn/". */
  ipa: z.string().regex(/^\/.+\/$/, "IPA must be written between slashes"),
  pos: partOfSpeechSchema,
  meaningVi: nonEmptyText(),
  example: nonEmptyText(),
  exampleVi: z.string().nullable(),
  /** Word family, synonyms, collocations. */
  related: z.array(nonEmptyText()),
  sources: sourcesSchema,
});
export type VocabItem = z.infer<typeof vocabItemSchema>;

/** Danh sách từ vựng của một bài. */
export const vocabListSchema = z.object({
  title: nonEmptyText(),
  items: z.array(vocabItemSchema).min(1),
});
export type VocabList = z.infer<typeof vocabListSchema>;
