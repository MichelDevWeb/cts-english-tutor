import { formatDay, formatVndInput, parseVndInput } from "@cts/shared";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { t } from "../lib/i18n";
import { useTheme } from "../lib/theme";
import { CalendarDays, Clock } from "./icons";
import { Text, TextInput } from "./text";

function parseDateValue(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseTimeValue(value: string): Date {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  const d = new Date();
  d.setHours(m ? Number(m[1]) : 18, m ? Number(m[2]) : 0, 0, 0);
  return d;
}

function toHhMm(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Native iOS/Android date picker that stores `YYYY-MM-DD` and renders `DD/MM/YYYY`. */
export function DateField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
}) {
  const { colors, surface, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => parseDateValue(value));

  function openPicker() {
    setDraft(parseDateValue(value));
    setOpen(true);
  }

  function handleChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === "android") {
      setOpen(false);
      if (event.type === "set" && selected) onChange(toIsoDate(selected));
      return;
    }
    if (selected) setDraft(selected);
  }

  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={openPicker}
        style={[
          st.pickerBtn,
          { backgroundColor: surface.inputBg, borderColor: colors.line },
        ]}
      >
        <CalendarDays size={18} color={colors.primary} />
        <Text
          tabular
          style={{
            fontSize: 16,
            fontWeight: value ? "700" : "400",
            color: value ? colors.ink : colors.muted,
            flex: 1,
          }}
        >
          {value ? formatDay(value) : (placeholder ?? t.scheduleV2.selectDate)}
        </Text>
      </Pressable>

      {open && Platform.OS === "android" && (
        <DateTimePicker
          value={draft}
          mode="date"
          display="default"
          onChange={handleChange}
        />
      )}

      {open && Platform.OS === "ios" && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <View style={[st.modalRoot, { backgroundColor: surface.overlay }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
            <View
              style={[
                st.iosCard,
                { backgroundColor: surface.surfaceElevated, borderColor: colors.line },
              ]}
            >
              <View style={st.iosBar}>
                <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                  <Text style={{ fontSize: 16, color: colors.muted, fontWeight: "700" }}>
                    {t.mobileTeacher.cancel}
                  </Text>
                </Pressable>
                <Text style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}>{label}</Text>
                <Pressable
                  onPress={() => {
                    onChange(toIsoDate(draft));
                    setOpen(false);
                  }}
                  hitSlop={8}
                >
                  <Text style={{ fontSize: 16, color: colors.primary, fontWeight: "800" }}>
                    {t.mobileTeacher.save}
                  </Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={draft}
                mode="date"
                display="spinner"
                themeVariant={isDark ? "dark" : "light"}
                onChange={handleChange}
                style={{ width: "100%" }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

/** Native iOS/Android time picker storing and showing `HH:MM`. */
export function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hhmm: string) => void;
}) {
  const { colors, surface, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => parseTimeValue(value));

  function openPicker() {
    setDraft(parseTimeValue(value));
    setOpen(true);
  }

  function handleChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === "android") {
      setOpen(false);
      if (event.type === "set" && selected) onChange(toHhMm(selected));
      return;
    }
    if (selected) setDraft(selected);
  }

  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={openPicker}
        style={[
          st.pickerBtn,
          { backgroundColor: surface.inputBg, borderColor: colors.line },
        ]}
      >
        <Clock size={18} color={colors.primary} />
        <Text tabular style={{ fontSize: 16, fontWeight: "700", color: colors.ink, flex: 1 }}>
          {value || "18:00"}
        </Text>
      </Pressable>

      {open && Platform.OS === "android" && (
        <DateTimePicker
          value={draft}
          mode="time"
          is24Hour
          display="default"
          onChange={handleChange}
        />
      )}

      {open && Platform.OS === "ios" && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <View style={[st.modalRoot, { backgroundColor: surface.overlay }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
            <View
              style={[
                st.iosCard,
                { backgroundColor: surface.surfaceElevated, borderColor: colors.line },
              ]}
            >
              <View style={st.iosBar}>
                <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                  <Text style={{ fontSize: 16, color: colors.muted, fontWeight: "700" }}>
                    {t.mobileTeacher.cancel}
                  </Text>
                </Pressable>
                <Text style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}>{label}</Text>
                <Pressable
                  onPress={() => {
                    onChange(toHhMm(draft));
                    setOpen(false);
                  }}
                  hitSlop={8}
                >
                  <Text style={{ fontSize: 16, color: colors.primary, fontWeight: "800" }}>
                    {t.mobileTeacher.save}
                  </Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={draft}
                mode="time"
                is24Hour
                display="spinner"
                themeVariant={isDark ? "dark" : "light"}
                onChange={handleChange}
                style={{ width: "100%" }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

/** VND currency input with live thousand-dot formatting (`1.000.000 ₫`) and number-pad keyboard. */
export function CurrencyField({
  label,
  value,
  onChangeText,
  placeholder = "200.000",
}: {
  label: string;
  value: string;
  onChangeText: (formatted: string) => void;
  placeholder?: string;
}) {
  const { colors, surface } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>{label}</Text>
      <View
        style={[
          st.currencyWrap,
          { backgroundColor: surface.inputBg, borderColor: colors.line },
        ]}
      >
        <TextInput
          value={formatVndInput(value)}
          onChangeText={(txt) => onChangeText(formatVndInput(txt))}
          keyboardType="number-pad"
          placeholder={placeholder}
          accessibilityLabel={label}
          style={[st.currencyInput, { color: colors.ink }]}
        />
        <View style={[st.vndPill, { backgroundColor: colors["primary-soft"] }]}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: colors["primary-dark"] }}>
            VND
          </Text>
        </View>
      </View>
    </View>
  );
}

export { parseVndInput, formatVndInput };

const st = StyleSheet.create({
  pickerBtn: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  iosCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingBottom: 24,
  },
  iosBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  currencyWrap: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  currencyInput: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    paddingVertical: 10,
  },
  vndPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
});
