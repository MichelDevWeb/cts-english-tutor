import { Nunito_400Regular } from "@expo-google-fonts/nunito/400Regular";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { createContext, useContext } from "react";
import {
  Platform,
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from "react-native";
import { useTheme } from "../lib/theme";

/** For `useFonts` in the root layout. */
export const fonts = { Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold };

/** Android needs one font family per weight, so `fontWeight` is turned into a family. */
export function fontStyle(style: StyleProp<TextStyle>): TextStyle {
  const weight = Number(StyleSheet.flatten(style)?.fontWeight ?? 400);
  return {
    fontFamily:
      weight >= 800
        ? "Nunito_800ExtraBold"
        : weight >= 600
          ? "Nunito_700Bold"
          : "Nunito_400Regular",
    fontWeight: "normal",
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  };
}

const Nested = createContext(false);

/** Text in Nunito with dark-mode aware default ink colour. Use instead of react-native Text. */
export function Text({
  style,
  tabular,
  ...props
}: TextProps & { tabular?: boolean }) {
  const nested = useContext(Nested);
  const { colors } = useTheme();
  const flat = StyleSheet.flatten(style);
  // Text inside text keeps the font and colour of its parent unless it sets its own.
  const inherits = nested && flat?.fontWeight === undefined;
  const colorStyle = !nested && flat?.color === undefined ? { color: colors.ink } : undefined;
  const tabStyle = tabular ? { fontVariant: ["tabular-nums" as const] } : undefined;
  return (
    <Nested.Provider value>
      <NativeText
        {...props}
        style={
          inherits
            ? [tabStyle, style]
            : [colorStyle, tabStyle, style, fontStyle(style)]
        }
      />
    </Nested.Provider>
  );
}

export function TextInput({ style, placeholderTextColor, ...props }: TextInputProps) {
  const { colors } = useTheme();
  const flat = StyleSheet.flatten(style);
  return (
    <NativeTextInput
      placeholderTextColor={placeholderTextColor ?? colors.muted}
      {...props}
      style={[
        flat?.color === undefined ? { color: colors.ink } : undefined,
        style,
        fontStyle(style),
      ]}
    />
  );
}
