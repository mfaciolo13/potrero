import { Pressable, View } from "react-native";

import { makeStyles } from "@/theme";

import { Text } from "./Text";

export type SegmentedOption<T extends string | number> = { value: T; label: string };

export type SegmentedProps<T extends string | number> = {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

const useStyles = makeStyles((t) => ({
  container: { gap: t.spacing.s1 + 2 },
  track: {
    flexDirection: "row",
    backgroundColor: t.colors.chipBg,
    borderRadius: t.radius.md,
    padding: t.spacing.s1,
    gap: t.spacing.s1,
  },
  option: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: t.radius.sm,
  },
  selected: { backgroundColor: t.colors.pitch },
}));

export const Segmented = <T extends string | number>({ label, options, value, onChange }: SegmentedProps<T>) => {
  const styles = useStyles();

  return (
    <View style={styles.container}>
      <Text variant="label" color="mute">
        {label}
      </Text>
      <View style={styles.track} accessibilityRole="radiogroup">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              style={[styles.option, selected && styles.selected]}
            >
              <Text variant="label" color={selected ? "onPitch" : "mute"}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
