import { View } from "react-native";
import { t } from "../lib/i18n";
import { SkeletonCard } from "./motion";
import { BigButton, EmptyState } from "./ui";

/** Shown in place of the content while it loads (skeleton shimmer), or when it fails. */
export function LoadState({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  if (!failed) {
    return (
      <View style={{ gap: 12 }}>
        <SkeletonCard lines={2} />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={1} />
      </View>
    );
  }
  return (
    <>
      <EmptyState pose="sad" text={t.play.loadFailed} />
      <BigButton label={t.play.retry} onPress={onRetry} />
    </>
  );
}
