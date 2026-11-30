import { View } from "react-native";

import { t } from "@/i18n";
import { makeStyles } from "@/theme";
import { Button, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.spacing.s2 },
  name: { flex: 1 },
  actions: { flexDirection: "row", gap: theme.spacing.s2 },
}));

export type JoinRequestItemProps = {
  name: string;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
};

export const JoinRequestItem = ({ name, busy, onAccept, onReject }: JoinRequestItemProps) => {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <Text style={styles.name}>{name}</Text>
      <View style={styles.actions}>
        <Button label={t("team.reject")} variant="soft" size="sm" disabled={busy} onPress={onReject} />
        <Button label={t("team.accept")} size="sm" loading={busy} onPress={onAccept} />
      </View>
    </View>
  );
};
