import { matchdayCount } from "@potrero/domain";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { t } from "@/i18n";
import { formatDayMonth } from "@/lib/format";
import { useManageTournament } from "@/lib/useManageTournament";
import { makeStyles, useTheme } from "@/theme";
import { Button, Card, Chip, PitchHeader, Screen, Segmented, Text } from "@/ui";

type Tab = "teams" | "fixture";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
  center: { justifyContent: "center", gap: theme.spacing.s4 },
  team: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.spacing.s3 },
  teamInfo: { flex: 1, gap: 2 },
  match: { gap: theme.spacing.s3 },
  footer: {
    gap: theme.spacing.s2,
    paddingHorizontal: theme.spacing.s4,
    paddingTop: theme.spacing.s3,
    backgroundColor: theme.colors.bg,
    borderTopWidth: theme.stroke.hair,
    borderTopColor: theme.colors.line,
  },
}));

const OrganizeTournament = () => {
  const styles = useStyles();
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tournament, status, generating, error, notice, handleGenerate } = useManageTournament(id);
  const [tab, setTab] = useState<Tab>("teams");

  const handleBack = () => {
    router.back();
  };

  if (status !== "ready" || !tournament) {
    return (
      <>
        <PitchHeader title={t("navigation.tournaments")} subtitle="" onBack={handleBack} />
        <Screen contentStyle={styles.center}>
          {status === "loading" ? (
            <Text color="mute">{t("invite.loading")}</Text>
          ) : (
            <Text color={status === "notFound" ? "mute" : "badFg"}>
              {t(status === "notFound" ? "organize.notFound" : "organize.loadFailed")}
            </Text>
          )}
        </Screen>
      </>
    );
  }

  const readyCount = tournament.teams.filter((team) => team.ready).length;
  const hasFixture = tournament.matchdays.length > 0;
  const canGenerate = !hasFixture && tournament.status === "REGISTRATION" && readyCount >= 2;

  const handleConfirm = () => {
    Alert.alert(
      t("organize.confirmTitle"),
      t("organize.confirmMessage", { count: matchdayCount(readyCount, tournament.legs === 2 ? 2 : 1) }),
      [
        { text: t("organize.cancel"), style: "cancel" },
        { text: t("organize.confirmAction"), onPress: handleGenerate },
      ],
    );
  };

  return (
    <>
      <PitchHeader
        title={tournament.name}
        subtitle={t("organize.subtitle", {
          region: tournament.regionName,
          format: tournament.format,
          date: formatDayMonth(tournament.startDate),
        })}
        onBack={handleBack}
        badge={<Chip label={t("organize.badge")} tone="lime" />}
      />
      <Screen contentStyle={styles.body}>
        <Segmented
          label={t("organize.view")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "teams", label: t("organize.teamsTab", { count: tournament.teams.length }) },
            { value: "fixture", label: t("organize.fixtureTab") },
          ]}
        />
        {tab === "teams" && (
          <>
            {tournament.teams.length === 0 && <Text color="mute">{t("organize.teamsEmpty")}</Text>}
            {tournament.teams.map((team) => (
              <Card key={team.registrationId}>
                <View style={styles.team}>
                  <View style={styles.teamInfo}>
                    <Text variant="title">{team.name}</Text>
                    <Text variant="secondary" color="mute">
                      {t("organize.teamVerified", {
                        have: team.verifiedCount,
                        min: tournament.minPlayers,
                        total: team.memberCount,
                      })}
                    </Text>
                  </View>
                  <Chip label={t(team.ready ? "organize.ready" : "organize.missing")} tone={team.ready ? "ok" : "warn"} />
                </View>
              </Card>
            ))}
          </>
        )}
        {tab === "fixture" && (
          <>
            {!hasFixture && <Text color="mute">{t("organize.fixtureEmpty")}</Text>}
            {tournament.matchdays.map((day) => (
              <View key={day.number} style={styles.body}>
                <Text variant="displaySection" uppercase>
                  {t("organize.matchday", { number: day.number, date: formatDayMonth(day.weekStart) })}
                </Text>
                <Card style={styles.match}>
                  {day.matches.map((match) => (
                    <Text key={match.id} variant="title">
                      {t("organize.versus", { home: match.home, away: match.away })}
                    </Text>
                  ))}
                </Card>
              </View>
            ))}
          </>
        )}
        {notice !== "" && <Text color="mute">{notice}</Text>}
        {error !== "" && <Text color="badFg">{error}</Text>}
      </Screen>
      {!hasFixture && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, theme.spacing.s4) }]}>
          {readyCount < 2 && (
            <Text variant="secondary" color="mute">
              {t("organize.notEnough")}
            </Text>
          )}
          <Button
            label={t("organize.generate")}
            size="lg"
            fullWidth
            loading={generating}
            disabled={!canGenerate}
            onPress={handleConfirm}
          />
        </View>
      )}
    </>
  );
};

export default OrganizeTournament;
