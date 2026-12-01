import { Tabs } from "expo-router";

import { t } from "@/i18n";
import { useProfile } from "@/lib/profile";
import { isPlayer } from "@/lib/roles";

const TabLayout = () => {
  const { profile } = useProfile();

  return (
    <Tabs>
      <Tabs.Screen name="home" options={{ title: t("navigation.home") }} />
      <Tabs.Screen name="team" options={{ title: t("navigation.team"), href: isPlayer(profile?.role) ? undefined : null }} />
      <Tabs.Screen name="profile" options={{ title: t("navigation.profile") }} />
    </Tabs>
  );
};

export default TabLayout;
