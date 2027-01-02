import { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Camera, LogOut, RotateCcw } from "../components/icons";
import { Mascot } from "../components/mascot";
import { useToast } from "../components/motion";
import {
  Avatar,
  Badge,
  FormField,
  ProButton,
  ProCard,
  ProScreen,
  ThemePicker,
} from "../components/pro-ui";
import { Text } from "../components/text";
import { api } from "../lib/api";
import { authClient } from "../lib/auth-client";
import { API_URL } from "../lib/config";
import { haptics } from "../lib/haptics";
import { t } from "../lib/i18n";
import { useAppSession } from "../lib/session";
import { useTheme } from "../lib/theme";
import { useLoad } from "../lib/use-load";

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function TeacherPendingScreen() {
  const { colors, surface } = useTheme();
  const { reloadMe, signOut } = useAppSession();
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
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(resubmit = false) {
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
        resubmit,
      });
      await reload();
      await reloadMe();
      toast.show(resubmit ? t.teacherProfile.resubmit : t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function checkApproval() {
    await reload();
    await reloadMe();
    toast.show(t.teacherProfile.checkStatus, "info");
  }

  const rejected = data?.status === "rejected";

  return (
    <ProScreen
      title={rejected ? t.teacherProfile.rejectedTitle : t.teacherProfile.pendingTitle}
      subtitle={rejected ? t.teacherProfile.rejectedSubtitle : t.teacherProfile.pendingSubtitle}
      showWorkspaceBanner={false}
      refreshing={refreshing}
      onRefresh={() => void checkApproval()}
    >
      <ProCard style={{ alignItems: "center", gap: 10, padding: 18 }}>
        <Mascot pose={rejected ? "sad" : "think"} size={108} />
        <Badge
          label={rejected ? t.teacherProfile.statusRejected : t.teacherProfile.statusPending}
          tone={rejected ? "danger" : "accent"}
        />
        {rejected && data?.rejectionReason ? (
          <View
            style={[
              st.reasonBox,
              { backgroundColor: colors["danger-soft"], borderColor: colors.danger },
            ]}
          >
            <Text style={{ fontSize: 13, fontWeight: "800", color: colors.danger }}>
              {t.teacherProfile.rejectionReason}
            </Text>
            <Text style={{ fontSize: 14, color: colors.danger }}>{data.rejectionReason}</Text>
          </View>
        ) : null}
        <ProButton
          size="sm"
          variant="secondary"
          icon={RotateCcw}
          label={t.teacherProfile.checkStatus}
          onPress={() => void checkApproval()}
        />
      </ProCard>

      <ProCard style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar name={name || "GV"} image={avatarUrl} size={60} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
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
        </View>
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
        <ProButton
          label={rejected ? t.teacherProfile.resubmit : t.mobileTeacher.save}
          loading={busy}
          onPress={() => void saveProfile(Boolean(rejected))}
        />
      </ProCard>

      <ProCard>
        <ThemePicker />
      </ProCard>

      <ProButton
        label={t.signOut}
        variant="secondary"
        icon={LogOut}
        onPress={() => void signOut()}
      />
    </ProScreen>
  );
}

const st = StyleSheet.create({
  reasonBox: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 2,
  },
  chip: {
    width: 38,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
