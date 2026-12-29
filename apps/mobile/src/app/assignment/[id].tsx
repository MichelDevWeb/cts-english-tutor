import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Player } from "../../components/player/player";
import { colors } from "../../components/ui";

export default function AssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      style={{ flex: 1, backgroundColor: colors.canvas, padding: 16 }}
    >
      <Player assignmentId={id} />
    </SafeAreaView>
  );
}
