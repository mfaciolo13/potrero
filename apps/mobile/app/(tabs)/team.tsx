import { Link } from "expo-router";
import { Pressable, View } from "react-native";

import { JoinRequestItem, TeamMarketItem } from "@/components";
import { t } from "@/i18n";
import { formatDayMonth } from "@/lib/format";
import { useJoinRequests } from "@/lib/useJoinRequests";
import { useMyTeams } from "@/lib/useMyTeams";
import { useOpenTournaments } from "@/lib/useOpenTournaments";
import { useProfile } from "@/lib/profile";
import { useRegionName } from "@/lib/useRegionName";
import { useShareTeam } from "@/lib/useShareTeam";
import { useTeamMarket } from "@/lib/useTeamMarket";
import { makeStyles } from "@/theme";
import { Button, Card, Chip, Screen, ScreenHeader, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
  tournament: { gap: theme.spacing.s1 },
  screen: { gap: theme.spacing.s4, paddingTop: 0 },
  member: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.spacing.s2 },
}));

const Team = () => {
  const styles = useStyles();
  const { teams, error, reload } = useMyTeams();
  const regionName = useRegionName();
  const team = teams?.[0];
  const market = useTeamMarket();
  const { profile } = useProfile();
  const isCaptain = team !== undefined && team.captainId === profile?.id;
  const openTournaments = useOpenTournaments(isCaptain);
  const joinRequests = useJoinRequests(team?.id, isCaptain, reload);
  const { handleShare } = useShareTeam(team?.name ?? "", team?.inviteCode ?? "");

  if (error && !team) {
    return (
      <Screen contentStyle={styles.screen}>
        <ScreenHeader title={t("navigation.team")} />
        <Text color="badFg">{t("team.loadFailed")}</Text>
        <Button label={t("team.retry")} variant="outline" onPress={reload} />
      </Screen>
    );
  }

  if (!team) {
    return (
      <Screen contentStyle={styles.screen}>
        <ScreenHeader title={t("team.marketHeader")} subtitle={t("team.marketSubtitle", { region: regionName })} />
        {teams !== null && (
          <>
            <Text color="mute">{t("team.emptyMessage")}</Text>
            <Text variant="displaySection">{t("team.marketTitle")}</Text>
            {market.error && <Text color="badFg">{t("team.loadFailed")}</Text>}
            {market.teams?.length === 0 && <Text color="mute">{t("team.marketEmpty")}</Text>}
            {market.teams?.map((item) => (
              <TeamMarketItem
                key={item.id}
                team={item}
                busy={market.busyId === item.id}
                onApply={() => market.handleApply(item.id)}
                onCancel={() => market.handleCancel(item.id)}
              />
            ))}
            {market.message !== "" && <Text color="badFg">{market.message}</Text>}
            <Link href="/create-team" asChild>
              <Button label={t("team.create")} variant="outline" fullWidth />
            </Link>
          </>
        )}
      </Screen>
    );
  }

  return (
    <Screen contentStyle={styles.screen}>
      <ScreenHeader title={team.name} subtitle={t("team.rosterSubtitle", { region: team.regionName, count: team.members.length })} />
      <Text variant="secondary" color="mute">
        {t("team.inviteCode", { code: team.inviteCode })}
      </Text>
      {isCaptain && <Button label={t("team.share")} variant="outline" onPress={handleShare} />}
      {isCaptain && joinRequests.requests.length > 0 && (
        <>
          <Text variant="displaySection">{t("team.requests", { count: joinRequests.requests.length })}</Text>
          <Card>
            <View style={styles.body}>
              {joinRequests.requests.map((request) => (
                <JoinRequestItem
                  key={request.id}
                  name={request.name}
                  busy={joinRequests.busyId === request.id}
                  onAccept={() => joinRequests.handleAccept(request.id)}
                  onReject={() => joinRequests.handleReject(request.id)}
                />
              ))}
            </View>
          </Card>
          {joinRequests.error !== "" && <Text color="badFg">{joinRequests.error}</Text>}
        </>
      )}
      {isCaptain && (
        <>
          <Text variant="displaySection">{t("team.openTournaments")}</Text>
          {openTournaments.tournaments?.length === 0 && <Text color="mute">{t("team.openTournamentsEmpty")}</Text>}
          {openTournaments.tournaments?.map((tournament) => (
            <Link key={tournament.id} href={{ pathname: "/tournament/[id]", params: { id: tournament.id } }} asChild>
              <Pressable accessibilityRole="button">
                <Card variant="raised" style={styles.tournament}>
                  <Text variant="title">{tournament.name}</Text>
                  <Text variant="secondary" color="mute">
                    {tournament.maxTeams === null
                      ? t("team.openTournamentSummaryNoCap", {
                          format: tournament.format,
                          date: formatDayMonth(tournament.startDate),
                          count: tournament.teamCount,
                        })
                      : t("team.openTournamentSummary", {
                          format: tournament.format,
                          date: formatDayMonth(tournament.startDate),
                          count: tournament.teamCount,
                          max: tournament.maxTeams,
                        })}
                  </Text>
                </Card>
              </Pressable>
            </Link>
          ))}
        </>
      )}
      <Text variant="displaySection">{t("team.roster", { count: team.members.length })}</Text>
      <Card>
        <View style={styles.body}>
          {team.members.map((member) => (
            <View key={member.userId} style={styles.member}>
              <Text>{member.name}</Text>
              {member.userId === team.captainId && <Chip label={t("team.captain")} tone="lime" />}
            </View>
          ))}
        </View>
      </Card>
    </Screen>
  );
};

export default Team;
