import { Link } from "expo-router";
import { View } from "react-native";

import { TeamMarketItem } from "@/components";
import { t } from "@/i18n";
import { useMyTeams } from "@/lib/useMyTeams";
import { useTeamMarket } from "@/lib/useTeamMarket";
import { makeStyles } from "@/theme";
import { Button, Card, Chip, Screen, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
  member: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.spacing.s2 },
}));

const Team = () => {
  const styles = useStyles();
  const { teams, error, reload } = useMyTeams();
  const team = teams?.[0];
  const market = useTeamMarket();

  if (error && !team) {
    return (
      <Screen contentStyle={styles.body}>
        <Text color="badFg">{t("team.loadFailed")}</Text>
        <Button label={t("team.retry")} variant="outline" onPress={reload} />
      </Screen>
    );
  }

  if (!team) {
    return (
      <Screen contentStyle={styles.body}>
        {teams !== null && (
          <>
            <Text variant="displayTitle">{t("team.emptyTitle")}</Text>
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
    <Screen contentStyle={styles.body}>
      <Text variant="displayTitle">{team.name}</Text>
      <Text color="mute">{team.regionName}</Text>
      <Text variant="secondary" color="mute">
        {t("team.inviteCode", { code: team.inviteCode })}
      </Text>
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
