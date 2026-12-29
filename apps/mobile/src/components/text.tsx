import { Nunito_400Regular } from "@expo-google-fonts/nunito/400Regular";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { createContext, useContext } from "react";
import {
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from "react-native";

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
  };
}

const Nested = createContext(false);

/** Text in Nunito. Use it instead of the one from react-native. */
export function Text({ style, ...props }: TextProps) {
  const nested = useContext(Nested);
  // Text inside text keeps the font of its parent unless it sets a weight.
  const inherits = nested && StyleSheet.flatten(style)?.fontWeight === undefined;
  return (
    <Nested.Provider value>
      <NativeText {...props} style={inherits ? style : [style, fontStyle(style)]} />
    </Nested.Provider>
  );
}

export function TextInput({ style, ...props }: TextInputProps) {
  return <NativeTextInput {...props} style={[style, fontStyle(style)]} />;
}
