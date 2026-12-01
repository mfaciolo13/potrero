import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { createElement, useState, type ChangeEvent } from "react";
import { Platform, Pressable, View, type StyleProp, type ViewStyle } from "react-native";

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
  picker: { gap: t.spacing.s2 },
}));

export const DateField = ({ label, value, onChange, error, minimumDate, style }: DateFieldProps) => {
  const theme = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const current = fromIsoDate(value) ?? minimumDate ?? new Date();

  const handlePicked = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === "set" && date) onChange(toIsoDate(date));
  };

  const handlePress = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({ value: current, mode: "date", minimumDate, onChange: handlePicked });
      return;
    }
    setOpen((isOpen) => !isOpen);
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
      {open && Platform.OS === "ios" && (
        <View style={styles.picker}>
          <DateTimePicker
            value={current}
            mode="date"
            display="inline"
            locale="es-AR"
            minimumDate={minimumDate}
            themeVariant={theme.scheme}
            onChange={handlePicked}
          />
          <Button label={t("dateField.done")} variant="ghost" onPress={() => setOpen(false)} />
        </View>
      )}
    </View>
  );
};
