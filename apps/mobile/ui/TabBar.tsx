import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { Tabs } from "expo-router";

import { makeStyles, useTheme } from "@/theme";

import { TabIcon, type TabIconName } from "./TabIcons";
import { Text } from "./Text";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

const ICONS: Record<string, TabIconName> = {
  home: "home",
  tournaments: "trophy",
  team: "team",
  profile: "person",
};

const useStyles = makeStyles((t) => ({
  bar: {
    flexDirection: "row",
    paddingTop: t.spacing.s2 + 1,
    paddingHorizontal: t.spacing.s2,
    backgroundColor: t.colors.bg,
    borderTopWidth: t.stroke.hair,
    borderTopColor: t.colors.line,
  },
  tab: { flex: 1, alignItems: "center", gap: 3 },
  pill: { width: 48, height: 28, borderRadius: t.radius.pill, alignItems: "center", justifyContent: "center" },
  pillActive: { backgroundColor: t.colors.lime },
}));

export const TabBar = ({ state, descriptors, navigateToTab, insets }: TabBarProps) => {
  const styles = useStyles();
  const theme = useTheme();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, theme.spacing.tabBottom) }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key]!;
        if ((options as { href?: string | null }).href === null) return null;

        const focused = state.index === index;
        const label = typeof options.title === "string" ? options.title : route.name;
        const iconName = ICONS[route.name];
        const color = focused ? theme.colors.pitch : theme.colors.mute;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={() => navigateToTab(route.key)}
            style={styles.tab}
          >
            <View style={[styles.pill, focused && styles.pillActive]}>
              {iconName !== undefined && <TabIcon name={iconName} color={color} />}
            </View>
            <Text variant="label" style={{ color }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
