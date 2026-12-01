import { Link } from "expo-router";

import { SignOutButton } from "@/components";
import { t } from "@/i18n";
import { useProfile } from "@/lib/profile";
import { useRegionName } from "@/lib/useRegionName";
import { makeStyles } from "@/theme";
import { Button, Card, Screen, ScreenHeader, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4, paddingTop: 0 },
}));

const Profile = () => {
  const styles = useStyles();
  const { profile } = useProfile();
  const regionName = useRegionName();

  return (
    <Screen contentStyle={styles.body}>
      <ScreenHeader title={t("navigation.profile")} subtitle={regionName} />
      <Card>
        <Text variant="title">{profile?.name}</Text>
      </Card>
      <Link href="/edit-profile" asChild>
        <Button label={t("profile.edit")} variant="outline" fullWidth />
      </Link>
      <SignOutButton />
    </Screen>
  );
};

export default Profile;
