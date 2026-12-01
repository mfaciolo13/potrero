import { Link, useRouter } from "expo-router";
import { Pressable } from "react-native";

import { t } from "@/i18n";
import { useMyTournaments } from "@/lib/useMyTournaments";
import { useRegionName } from "@/lib/useRegionName";
import { makeStyles } from "@/theme";
import { Button, Card, Chip, HeaderAction, Screen, ScreenHeader, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4, paddingTop: 0 },
  card: { gap: theme.spacing.s2 },
}));

const Tournaments = () => {
  const styles = useStyles();
  const router = useRouter();
  const { tournaments, error, reload } = useMyTournaments();
  const regionName = useRegionName();

  const handleCreate = () => {
    router.push("/create-tournament");
  };

  return (
    <Screen contentStyle={styles.body}>
      <ScreenHeader
        title={t("tournaments.title")}
        subtitle={t("tournaments.subtitle", { region: regionName, count: tournaments?.length ?? 0 })}
        action={<HeaderAction label={t("tournaments.createShort")} onPress={handleCreate} />}
      />
      {error && tournaments === null && (
        <>
          <Text color="badFg">{t("tournaments.loadFailed")}</Text>
          <Button label={t("tournaments.retry")} variant="outline" onPress={reload} />
        </>
      )}
      {tournaments?.length === 0 && <Text color="mute">{t("tournaments.empty")}</Text>}
      {tournaments?.map((tournament) => (
        <Link key={tournament.id} href={{ pathname: "/organize/[id]", params: { id: tournament.id } }} asChild>
          <Pressable accessibilityRole="button">
            <Card style={styles.card}>
              <Text variant="title">{tournament.name}</Text>
              <Text variant="secondary" color="mute">
                {t("tournaments.summary", {
                  format: tournament.format,
                  legs: tournament.legs,
                  date: tournament.startDate,
                  count: tournament.teamCount,
                })}
              </Text>
              <Chip
                label={t(tournament.status === "REGISTRATION" ? "tournaments.registrationOpen" : "tournaments.inProgress")}
                tone="ok"
              />
            </Card>
          </Pressable>
        </Link>
      ))}
    </Screen>
  );
};

export default Tournaments;
