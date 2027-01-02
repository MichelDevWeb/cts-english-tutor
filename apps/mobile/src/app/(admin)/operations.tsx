import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ProScreen } from "../../components/pro-ui";
import { StudentsTuitionPanel } from "../../components/students-tuition-panel";
import { t } from "../../lib/i18n";

export default function AdminOperationsScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [segment, setSegment] = useState<"students" | "tuition">(
    params.tab === "tuition" ? "tuition" : "students",
  );

  useEffect(() => {
    if (params.tab === "tuition" || params.tab === "students") {
      setSegment(params.tab);
    }
  }, [params.tab]);

  return (
    <ProScreen title={t.adminPanel.operationsTab} showWorkspaceBanner={false}>
      <StudentsTuitionPanel
        segment={segment}
        onSegmentChange={setSegment}
        canCreateStudent={false}
        studentsLabel={t.adminPanel.allStudentsSystem}
        tuitionLabel={t.adminPanel.allTuitionSystem}
      />
    </ProScreen>
  );
}
