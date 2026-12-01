import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { createElement, useState, type ChangeEvent } from "react";
import { Modal, Platform, Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { t } from "@/i18n";
import { formatShortDate, fromIsoDate, toIsoDate } from "@/lib/dates";
import { makeStyles, useTheme } from "@/theme";

import { Button } from "./Button";
import { Text } from "./Text";

export type DateFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  minimumDate?: Date;
  style?: StyleProp<ViewStyle>;
};

const useStyles = makeStyles((t) => ({
  container: { gap: t.spacing.s1 + 2 },
  box: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: t.spacing.touch,
    paddingHorizontal: t.spacing.s3,
    borderRadius: t.radius.field,
    borderWidth: t.stroke.field,
    borderColor: t.colors.fieldBorder,
    backgroundColor: t.colors.card,
  },
  boxOpen: { borderColor: t.colors.focus },
  boxError: { borderColor: t.colors.badFg },
  value: { flex: 1, fontSize: 15, paddingVertical: t.spacing.s2 },
  backdrop: { flex: 1, backgroundColor: "rgba(0, 0, 0, 0.4)" },
  sheet: {
    backgroundColor: t.colors.card,
    borderTopLeftRadius: t.radius.xl,
    borderTopRightRadius: t.radius.xl,
    paddingHorizontal: t.spacing.s4,
    paddingTop: t.spacing.s4,
    gap: t.spacing.s3,
  },
}));

export const DateField = ({ label, value, onChange, error, minimumDate, style }: DateFieldProps) => {
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const current = fromIsoDate(value) ?? minimumDate ?? new Date();

  const handlePicked = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === "set" && date) onChange(toIsoDate(date));
  };

  const handleDone = () => {
    if (value === "") onChange(toIsoDate(current));
    setOpen(false);
  };

  const handlePress = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({ value: current, mode: "date", minimumDate, onChange: handlePicked });
      return;
    }
    setOpen(true);
  };

  if (Platform.OS === "web") {
    return (
      <View style={[styles.container, style]}>
        <Text variant="label" color="ink">
          {label}
        </Text>
        <View style={[styles.box, !!error && styles.boxError]}>
          {createElement("input", {
            type: "date",
            value,
            min: minimumDate ? toIsoDate(minimumDate) : undefined,
            "aria-label": label,
            onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
            style: {
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              color: theme.colors.ink,
              fontSize: 15,
              fontFamily: "Inter_400Regular",
              padding: "8px 0",
            },
          })}
        </View>
        {error !== undefined && (
          <Text variant="secondary" color="badFg">
            {error}
          </Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Text variant="label" color="ink">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={handlePress}
        style={[styles.box, open && styles.boxOpen, !!error && styles.boxError]}
      >
        <Text color={value === "" ? "mute" : "ink"} style={styles.value}>
          {value === "" ? t("dateField.placeholder") : formatShortDate(value)}
        </Text>
      </Pressable>
      {error !== undefined && (
        <Text variant="secondary" color="badFg">
          {error}
        </Text>
      )}
      {Platform.OS === "ios" && (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable accessibilityLabel={t("dateField.done")} style={styles.backdrop} onPress={handleDone} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, theme.spacing.s4) }]}>
            <DateTimePicker
              value={current}
              mode="date"
              display="inline"
              locale="es-AR"
              minimumDate={minimumDate}
              accentColor={theme.colors.focus}
              themeVariant={theme.scheme}
              onChange={handlePicked}
            />
            <Button label={t("dateField.done")} fullWidth onPress={handleDone} />
          </View>
        </Modal>
      )}
    </View>
  );
};
