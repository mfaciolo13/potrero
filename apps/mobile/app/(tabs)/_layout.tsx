import { Tabs } from "expo-router";

import { t } from "@/i18n";

const TabLayout = () => {
  return (
    <Tabs>
      <Tabs.Screen name="home" options={{ title: t("navigation.home") }} />
      <Tabs.Screen name="team" options={{ title: t("navigation.team") }} />
    </Tabs>
  );
};

export default TabLayout;
