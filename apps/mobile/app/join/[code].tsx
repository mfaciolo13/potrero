import { useLocalSearchParams } from "expo-router";

import { t } from "@/i18n";
import { useTeamInvite } from "@/lib/useTeamInvite";
import { makeStyles } from "@/theme";
import { Button, Card, Screen, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { justifyContent: "center", gap: theme.spacing.s4 },
}));

const JoinTeam = () => {
  const styles = useStyles();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { team, status, signedIn, canApply, submitting, message, handleApply } = useTeamInvite(code);

  if (status === "loading") {
    return (
      <Screen contentStyle={styles.body}>
        <Text color="mute">{t("invite.loading")}</Text>
      </Screen>
    );
  }

  if (status !== "ready" || !team) {
    const notFound = status === "notFound";
    return (
      <Screen contentStyle={styles.body}>
        <Text variant="displayTitle">{t(notFound ? "invite.notFoundTitle" : "invite.failedTitle")}</Text>
        <Text color="mute">{t(notFound ? "invite.notFoundMessage" : "invite.failedMessage")}</Text>
      </Screen>
    );
  }

  return (
    <Screen contentStyle={styles.body}>
      <Text variant="displayTitle">{team.name}</Text>
      <Text color="mute">{t("invite.summary", { region: team.regionName, count: team.memberCount })}</Text>
      <Card>
        <Text color="mute">{t("invite.explanation")}</Text>
      </Card>
      {message !== "" && <Text color="mute">{message}</Text>}
      {canApply ? (
        <Button
          label={t(signedIn ? "invite.apply" : "invite.signIn")}
          loading={submitting}
          fullWidth
          onPress={handleApply}
        />
      ) : (
        <Text color="mute">{t("invite.playersOnly")}</Text>
      )}
    </Screen>
  );
};

export default JoinTeam;
