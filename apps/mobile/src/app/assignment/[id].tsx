import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Player } from "../../components/player/player";
import { useTheme } from "../../lib/theme";

export default function AssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      style={{ flex: 1, backgroundColor: colors.canvas, padding: 16 }}
    >
      <Player assignmentId={id} />
    </SafeAreaView>
  );
}
