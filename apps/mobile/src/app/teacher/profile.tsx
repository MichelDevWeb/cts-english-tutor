import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Camera } from "../../components/icons";
import { useToast } from "../../components/motion";
import { Avatar, FormField, ProButton, ProCard, ProScreen } from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { authClient } from "../../lib/auth-client";
import { API_URL } from "../../lib/config";
import { haptics } from "../../lib/haptics";
import { t } from "../../lib/i18n";
import { useAppSession } from "../../lib/session";
import { setStoredItem } from "../../lib/storage";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function TeacherProfileScreen() {
  const { colors, surface } = useTheme();
  const { me, reloadMe } = useAppSession();
  const toast = useToast();

  const load = useCallback(() => api.getTeacherProfile(), []);
  const { data, refreshing, reload } = useLoad(load);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [gradeLevels, setGradeLevels] = useState<number[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    setName(data.name);
    setPhone(data.phone ?? "");
    setBankName(data.bankName ?? "");
    setBankAccountNumber(data.bankAccountNumber ?? "");
    setBankAccountHolder(data.bankAccountHolder ?? "");
    setAddress(data.address ?? "");
    setBio(data.bio ?? "");
    setGradeLevels(data.gradeLevels ?? []);
    setAvatarUrl(data.image);
  }, [data]);

  async function pickAvatar() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.show(t.mobileTeacher.noPhotoPermission, "error");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setBusy(true);
    try {
      const bytes = await (await fetch(asset.uri)).arrayBuffer();
      const cookie = Platform.OS === "web" ? undefined : await authClient.getCookie();
      const contentType =
        asset.mimeType === "image/png" || asset.mimeType === "image/webp"
          ? asset.mimeType
          : "image/jpeg";
      const up = await fetch(`${API_URL}/api/me/avatar`, {
        method: "PUT",
        headers: { "content-type": contentType, ...(cookie ? { cookie } : {}) },
        body: bytes,
      });
      if (!up.ok) throw new Error("avatar_failed");
      const json = (await up.json()) as { image: string };
      setAvatarUrl(json.image);
      await reloadMe();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    try {
      await api.updateTeacherProfile({
        name: name.trim() || undefined,
        phone: phone.trim() || null,
        bankName: bankName.trim() || null,
        bankAccountNumber: bankAccountNumber.trim() || null,
        bankAccountHolder: bankAccountHolder.trim() || null,
        address: address.trim() || null,
        bio: bio.trim() || null,
        gradeLevels,
      });
      // Sync bank details directly into tuition payment notice default.
      if (me?.id && (bankName.trim() || bankAccountNumber.trim())) {
        const line = [bankName.trim(), bankAccountNumber.trim(), bankAccountHolder.trim()]
          .filter(Boolean)
          .join(" - ");
        setStoredItem(`cts-payment-info:${me.id}`, line);
      }
      await reload();
      await reloadMe();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProScreen
      title={t.teacherProfile.profileTitle}
      subtitle={t.teacherProfile.bankSavedNote}
      onBack={() => router.back()}
      refreshing={refreshing}
      onRefresh={() => void reload()}
    >
      <ProCard style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Avatar name={name || me?.name || "GV"} image={avatarUrl} size={64} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}>
            {t.teacherProfile.avatarLabel}
          </Text>
          <ProButton
            size="sm"
            variant="secondary"
            icon={Camera}
            label={t.teacherProfile.changeAvatar}
            loading={busy}
            onPress={() => void pickAvatar()}
          />
        </View>
      </ProCard>

      <ProCard style={{ gap: 12 }}>
        <FormField label={t.adminPanel.teacherName} value={name} onChangeText={setName} />
        <FormField
          label={t.teacherProfile.phone}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <FormField label={t.teacherProfile.bankName} value={bankName} onChangeText={setBankName} />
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
              const on = gradeLevels.includes(g);
              return (
                <Pressable
                  key={g}
                  onPress={() => {
                    haptics.selection();
                    setGradeLevels((cur) =>
                      cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g].sort((a, b) => a - b),
                    );
                  }}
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
        <FormField label={t.teacherProfile.bio} value={bio} onChangeText={setBio} multiline />
        <ProButton label={t.mobileTeacher.save} loading={busy} onPress={() => void save()} />
      </ProCard>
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
