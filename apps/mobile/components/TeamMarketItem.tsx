import { View } from "react-native";

import { t } from "@/i18n";
import type { MarketTeam } from "@/lib/useTeamMarket";
import { makeStyles } from "@/theme";
import { Button, Card, Chip, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.spacing.s3 },
  info: { flex: 1, gap: theme.spacing.s1 },
}));

export type TeamMarketItemProps = {
  team: MarketTeam;
  busy: boolean;
  onApply: () => void;
  onCancel: () => void;
};

export const TeamMarketItem = ({ team, busy, onApply, onCancel }: TeamMarketItemProps) => {
  const styles = useStyles();

  return (
    <Card variant={team.requested ? "raised" : "default"}>
      <View style={styles.row}>
        <View style={styles.info}>
          <Text variant="title">{team.name}</Text>
          <Text variant="secondary" color="mute">
            {t("team.members", { count: team.memberCount })}
          </Text>
          {team.requested && <Chip label={t("team.applied")} tone="warn" />}
        </View>
        {team.requested ? (
          <Button label={t("team.cancelApply")} variant="outline" loading={busy} onPress={onCancel} />
        ) : (
          <Button label={t("team.apply")} loading={busy} onPress={onApply} />
        )}
      </View>
    </Card>
  );
};
