import { ApiError } from "@cts/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useToast } from "../components/motion";
import { FormField, ProButton, ProCard, ProScreen } from "../components/pro-ui";
import { Text } from "../components/text";
import { api } from "../lib/api";
import { authClient } from "../lib/auth-client";
import { haptics } from "../lib/haptics";
import { t } from "../lib/i18n";
import { useTheme } from "../lib/theme";

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function RegisterTeacherScreen() {
  const { colors, surface } = useTheme();
  const toast = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showOptional, setShowOptional] = useState(false);
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [grades, setGrades] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  function toggleGrade(g: number) {
    haptics.selection();
    setGrades((cur) => (cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g].sort((a, b) => a - b)));
  }

  async function submit() {
    if (!name.trim() || !email.trim() || phone.trim().length < 8 || password.length < 8) {
      toast.show("Vui lòng nhập đủ họ tên, email, SĐT (≥8 số) và mật khẩu (≥8 ký tự).", "error");
      return;
    }
    setBusy(true);
    try {
      await api.registerTeacher({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        bankName: bankName.trim() || undefined,
        bankAccountNumber: bankAccountNumber.trim() || undefined,
        bankAccountHolder: bankAccountHolder.trim() || undefined,
        address: address.trim() || undefined,
        bio: bio.trim() || undefined,
        gradeLevels: grades.length > 0 ? grades : undefined,
      });
      // Sign in immediately so the teacher lands on the pending approval screen.
      await authClient.signIn.email({ email: email.trim().toLowerCase(), password });
      toast.show(t.teacherProfile.pendingTitle, "success");
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.show(
        code === "email_taken" ? t.adminPanel.emailTaken : t.adminPanel.saveFailed,
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProScreen
      title={t.teacherProfile.registerTitle}
      subtitle={t.teacherProfile.registerSubtitle}
      showWorkspaceBanner={false}
      onBack={() => router.back()}
    >
      <ProCard style={{ gap: 12 }}>
        <FormField label={`${t.adminPanel.teacherName} *`} value={name} onChangeText={setName} />
        <FormField
          label={`${t.adminPanel.teacherEmail} *`}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormField
          label={`${t.teacherProfile.phone} *`}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="0901234567"
        />
        <FormField
          label={`${t.adminPanel.teacherPassword} *`}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder={t.adminPanel.resetHint}
        />
      </ProCard>

      <ProButton
        variant="secondary"
        label={`${showOptional ? "▾" : "▸"} ${t.teacherProfile.optionalSection}`}
        onPress={() => setShowOptional((v) => !v)}
      />

      {showOptional && (
        <ProCard style={{ gap: 12 }}>
          <FormField
            label={t.teacherProfile.bankName}
            value={bankName}
            onChangeText={setBankName}
            placeholder="VD: Vietcombank"
          />
          <FormField
            label={t.teacherProfile.bankAccountNumber}
            value={bankAccountNumber}
            onChangeText={setBankAccountNumber}
            keyboardType="number-pad"
          />
          <FormField
            label={t.teacherProfile.bankAccountHolder}
            value={bankAccountHolder}
            onChangeText={setBankAccountHolder}
            autoCapitalize="words"
          />
          <FormField label={t.teacherProfile.address} value={address} onChangeText={setAddress} />
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>
              {t.teacherProfile.gradeLevels}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {GRADES.map((g) => {
                const on = grades.includes(g);
                return (
                  <Pressable
                    key={g}
                    onPress={() => toggleGrade(g)}
                    style={[
                      st.chip,
                      {
                        backgroundColor: on ? colors.primary : surface.surface,
                        borderColor: on ? colors.primary : colors.line,
                      },
                    ]}
                  >
                    <Text
                      tabular
                      style={{
                        fontSize: 13,
                        fontWeight: "800",
                        color: on ? surface.onPrimary : colors.ink,
                      }}
                    >
                      {g}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <FormField
            label={t.teacherProfile.bio}
            value={bio}
            onChangeText={setBio}
            multiline
          />
        </ProCard>
      )}

      <ProButton
        label={t.teacherProfile.registerSubmit}
        loading={busy}
        onPress={() => void submit()}
      />
    </ProScreen>
  );
}

const st = StyleSheet.create({
  chip: {
    width: 38,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
