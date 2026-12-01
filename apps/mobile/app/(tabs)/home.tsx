import { Link } from "expo-router";

import { SignOutButton } from "@/components";
import { t } from "@/i18n";
import { useSessionActions } from "@/lib/useSessionActions";
import { useTheme } from "@/theme";
import { Button, Screen, ScreenHeader, Text } from "@/ui";

const Index = () => {
  const theme = useTheme();
  const { session, message, handleCheckApi } = useSessionActions();

  return (
    <Screen contentStyle={{ gap: theme.spacing.s4, paddingTop: 0 }}>
      <ScreenHeader title={t("navigation.home")} subtitle={t("home.signedInAs", { email: session?.user.email ?? "" })} />
      <Button label={t("home.checkApi")} variant="lime" onPress={handleCheckApi} />
      <SignOutButton />
      {message !== "" && (
        <Text color="mute" align="center">
          {message}
        </Text>
      )}
      {__DEV__ && (
        <Link href="/showcase" asChild>
          <Button label={t("home.openShowcase")} variant="lime" />
        </Link>
      )}
    </Screen>
  );
};

export default Index;
