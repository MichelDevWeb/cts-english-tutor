import { dateSchema, monthSchema, mondayOf, vietnamToday } from "@cts/shared";

type Param = string | string[] | undefined;

/** Monday of the `?week=` date; the current week when it is missing or not a date. */
export function weekFromParam(value: Param): string {
  const parsed = dateSchema.safeParse(value);
  return mondayOf(parsed.success ? parsed.data : vietnamToday());
}

/** The `?month=` value; the current month when it is missing or invalid. */
export function monthFromParam(value: Param): string {
  const parsed = monthSchema.safeParse(value);
  return parsed.success ? parsed.data : vietnamToday().slice(0, 7);
}
