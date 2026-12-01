import { Tabs } from "expo-router";

import { t } from "@/i18n";
import { useProfile } from "@/lib/profile";
import { isOrganizer, isPlayer } from "@/lib/roles";
import { TabBar } from "@/ui";

const TabLayout = () => {
  const { profile } = useProfile();

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="home" options={{ title: t("navigation.home") }} />
      <Tabs.Screen
        name="tournaments"
        options={{ title: t("navigation.tournaments"), href: isOrganizer(profile?.role) ? undefined : null }}
      />
      <Tabs.Screen name="team" options={{ title: t("navigation.team"), href: isPlayer(profile?.role) ? undefined : null }} />
      <Tabs.Screen name="profile" options={{ title: t("navigation.profile") }} />
    </Tabs>
  );
};

export default TabLayout;
