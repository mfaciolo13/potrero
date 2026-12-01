import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { makeStyles } from "@/theme";

import { Text } from "./Text";

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: t.spacing.s3,
    marginBottom: -t.spacing.s1,
  },
  texts: { flex: 1 },
  title: { fontSize: 34, lineHeight: 41, letterSpacing: 0, textTransform: "uppercase" },
  subtitle: { fontSize: 13, lineHeight: 16, marginTop: -2 },
  action: { marginTop: 31 },
}));

export type ScreenHeaderProps = { title: string; subtitle?: string; action?: ReactNode };

export const ScreenHeader = ({ title, subtitle, action }: ScreenHeaderProps) => {
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.row, { paddingTop: insets.top + 8 }]}>
      <View style={styles.texts}>
        <Text variant="displaySection" style={styles.title}>
          {title}
        </Text>
        {subtitle !== undefined && (
          <Text variant="body" color="mute" style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </View>
      {action !== undefined && <View style={styles.action}>{action}</View>}
    </View>
  );
};
