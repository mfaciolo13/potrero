import { Link } from "expo-router";

import { SignOutButton } from "@/components";
import { t } from "@/i18n";
import { useProfile } from "@/lib/profile";
import { useRegions } from "@/lib/useRegions";
import { makeStyles } from "@/theme";
import { Button, Screen, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
}));

const Profile = () => {
  const styles = useStyles();
  const { profile } = useProfile();
  const { regions } = useRegions();
  const regionName = regions?.find((region) => region.id === profile?.regionId)?.name;

  return (
    <Screen contentStyle={styles.body}>
      <Text variant="displayTitle">{profile?.name}</Text>
      {regionName !== undefined && <Text color="mute">{regionName}</Text>}
      <Link href="/edit-profile" asChild>
        <Button label={t("profile.edit")} variant="outline" fullWidth />
      </Link>
      <SignOutButton />
    </Screen>
  );
};

export default Profile;
