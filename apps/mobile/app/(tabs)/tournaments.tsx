import { Link } from "expo-router";

import { t } from "@/i18n";
import { useMyTournaments } from "@/lib/useMyTournaments";
import { makeStyles } from "@/theme";
import { Button, Card, Chip, Screen, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
  card: { gap: theme.spacing.s2 },
}));

const Tournaments = () => {
  const styles = useStyles();
  const { tournaments, error, reload } = useMyTournaments();

  return (
    <Screen contentStyle={styles.body}>
      <Text variant="displayTitle">{t("tournaments.title")}</Text>
      {error && tournaments === null && (
        <>
          <Text color="badFg">{t("tournaments.loadFailed")}</Text>
          <Button label={t("tournaments.retry")} variant="outline" onPress={reload} />
        </>
      )}
      {tournaments?.length === 0 && <Text color="mute">{t("tournaments.empty")}</Text>}
      {tournaments?.map((tournament) => (
        <Card key={tournament.id} style={styles.card}>
          <Text variant="title">{tournament.name}</Text>
          <Text variant="secondary" color="mute">
            {t("tournaments.summary", {
              format: tournament.format,
              legs: tournament.legs,
              date: tournament.startDate,
              count: tournament.teamCount,
            })}
          </Text>
          <Chip label={t("tournaments.registrationOpen")} tone="ok" />
        </Card>
      ))}
      <Link href="/create-tournament" asChild>
        <Button label={t("tournaments.create")} fullWidth />
      </Link>
    </Screen>
  );
};

export default Tournaments;
