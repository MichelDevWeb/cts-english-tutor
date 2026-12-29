import { ActivityIndicator } from "react-native";
import { t } from "../lib/i18n";
import { BigButton, colors, EmptyState } from "./ui";

/** Shown in place of the content while it loads, or when it could not be loaded. */
export function LoadState({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  if (!failed)
    return <ActivityIndicator size="large" color={colors.primary} style={{ flexGrow: 1 }} />;
  return (
    <>
      <EmptyState pose="sad" text={t.play.loadFailed} />
      <BigButton label={t.play.retry} onPress={onRetry} />
    </>
  );
}
