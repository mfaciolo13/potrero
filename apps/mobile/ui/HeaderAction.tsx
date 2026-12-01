import { Pressable, View } from "react-native";

import { makeStyles, useTheme } from "@/theme";

import { PlusIcon } from "./TabIcons";
import { Text } from "./Text";

const useStyles = makeStyles((t) => ({
  button: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 14,
    paddingRight: 13,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.lime,
  },
  icon: { width: 16, height: 16, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 13, lineHeight: 16 },
}));

export type HeaderActionProps = { label: string; onPress: () => void };

export const HeaderAction = ({ label, onPress }: HeaderActionProps) => {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.button}>
      <View style={styles.icon}>
        <PlusIcon color={theme.colors.ink2} />
      </View>
      <Text variant="button" color="ink2" style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
};
