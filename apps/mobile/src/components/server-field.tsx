import { parseServerAddress } from "@cts/shared";
import { reloadAppAsync } from "expo";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { API_URL, saveServer } from "../lib/config";
import { t } from "../lib/i18n";
import { useTheme } from "../lib/theme";
import { Text, TextInput } from "./text";
import { BigButton } from "./ui";

/** Test builds: the address of the computer that runs the API. Saved only when it answers. */
export function ServerField() {
  const { colors, surface } = useTheme();
  const [value, setValue] = useState(API_URL);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function connect() {
    const url = parseServerAddress(value);
    setFailed(false);
    setBusy(true);
    try {
      if (!url) throw new Error("not an address");
      const res = await fetch(`${url}/api/health`);
      if (!res.ok) throw new Error(`status ${res.status}`);
      saveServer(url);
      await reloadAppAsync();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <View style={[s.box, { borderColor: colors.line }]}>
      <Text style={[s.label, { color: colors.ink }]}>{t.signIn.server}</Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="192.168.1.10"
        accessibilityLabel={t.signIn.server}
        style={[
          s.input,
          { backgroundColor: surface.inputBg, borderColor: colors.line, color: colors.ink },
        ]}
      />
      {failed && (
        <Text accessibilityRole="alert" style={{ fontSize: 16, color: colors.danger }}>
          {t.signIn.serverFailed}
        </Text>
      )}
      <BigButton
        label={t.signIn.serverConnect}
        variant="secondary"
        loading={busy}
        onPress={() => void connect()}
      />
    </View>
  );
}

const s = StyleSheet.create({
  box: { gap: 8, marginTop: 8, paddingTop: 16, borderTopWidth: 1 },
  label: { fontSize: 16, fontWeight: "700" },
  input: {
    minHeight: 56,
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 18,
  },
});
