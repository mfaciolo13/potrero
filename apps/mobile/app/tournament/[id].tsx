import { useLocalSearchParams, useRouter } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { t } from "@/i18n";
import { formatDayMonth, formatMoney } from "@/lib/format";
import { useTournamentRegistration, type TournamentDetail } from "@/lib/useTournamentRegistration";
import { makeStyles, useTheme } from "@/theme";
import { Button, Card, Checkbox, Chip, PitchHeader, Screen, Text } from "@/ui";

const CREST = 56;

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
  teamRow: { flexDirection: "row", alignItems: "center", gap: theme.spacing.s3 },
  crest: {
    width: CREST,
    height: CREST,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.lime,
    alignItems: "center",
    justifyContent: "center",
  },
  teamInfo: { flex: 1, gap: 2 },
  notice: {
    borderRadius: theme.radius.lg,
    padding: theme.spacing.s4,
    gap: theme.spacing.s1,
    backgroundColor: theme.colors.warnBg,
  },
  noticeOk: { backgroundColor: theme.colors.okBg },
  table: { paddingVertical: theme.spacing.s1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.s3,
    paddingVertical: theme.spacing.s3,
    borderBottomWidth: theme.stroke.hair,
    borderBottomColor: theme.colors.lineSoft,
  },
  rowLast: { borderBottomWidth: 0 },
  value: { alignItems: "flex-end", flexShrink: 1 },
  footer: {
    flexDirection: "row",
    gap: theme.spacing.s3,
    paddingHorizontal: theme.spacing.s4,
    paddingTop: theme.spacing.s3,
    backgroundColor: theme.colors.bg,
    borderTopWidth: theme.stroke.hair,
    borderTopColor: theme.colors.line,
  },
  grow: { flex: 1 },
  center: { justifyContent: "center", gap: theme.spacing.s4 },
}));

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");

type RowProps = { label: string; last?: boolean; children: ReactNode };

const Row = ({ label, last, children }: RowProps) => {
  const styles = useStyles();
  return (
    <View style={[styles.row, last && styles.rowLast]}>
      <Text color="mute">{label}</Text>
      <View style={styles.value}>{children}</View>
    </View>
  );
};

const badgeLabel = (tournament: TournamentDetail) =>
  tournament.maxTeams === null
    ? t("registration.badgeOpen", { count: tournament.teamCount })
    : t("registration.badge", { count: tournament.teamCount, max: tournament.maxTeams });

const TournamentRegistration = () => {
  const styles = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tournament, status, accepted, setAccepted, submitting, message, handleRegister } = useTournamentRegistration(id);

  const handleBack = () => {
    router.back();
  };

  const handleFindPlayer = () => {
    router.navigate("/team");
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
              {t(status === "notFound" ? "registration.notFound" : "registration.loadFailed")}
            </Text>
          )}
        </Screen>
      </>
    );
  }

  const { team } = tournament;
  const missing = team ? Math.max(tournament.minPlayers - team.verifiedCount, 0) : 0;
  const start = formatDayMonth(tournament.startDate);
  const canSubmit = team !== null && !team.registered && accepted;

  return (
    <>
      <PitchHeader
        title={tournament.name}
        subtitle={t("registration.subtitle", {
          region: tournament.regionName,
          organizer: tournament.organizerName,
          date: start,
        })}
        onBack={handleBack}
        badge={<Chip label={badgeLabel(tournament)} tone="lime" />}
      />
      <Screen contentStyle={styles.body}>
        {team ? (
          <>
            <Card variant="raised">
              <View style={styles.teamRow}>
                <View style={styles.crest}>
                  <Text variant="displayTable" color="ink2">
                    {initials(team.name)}
                  </Text>
                </View>
                <View style={styles.teamInfo}>
                  <Text variant="overline" color="mute" uppercase>
                    {t("registration.enrollLabel")}
                  </Text>
                  <Text variant="title">{team.name}</Text>
                  <Text variant="secondary" color="mute">
                    {t("registration.teamSummary", { format: tournament.format, region: team.region, count: team.verifiedCount })}
                  </Text>
                </View>
                <Chip label={t("registration.free")} tone="ok" />
              </View>
            </Card>
            <View style={[styles.notice, missing === 0 && styles.noticeOk]}>
              {missing > 0 ? (
                <>
                  <Text variant="title" color="warnFg">
                    {missing === 1 ? t("registration.missingOne") : t("registration.missingMany", { count: missing })}
                  </Text>
                  <Text variant="secondary" color="warnFg">
                    {t("registration.missingDetail", {
                      format: tournament.format,
                      min: tournament.minPlayers,
                      have: team.verifiedCount,
                      date: start,
                    })}
                  </Text>
                </>
              ) : (
                <Text variant="secondary" color="okFg">
                  {t("registration.ready", { count: team.verifiedCount })}
                </Text>
              )}
            </View>
          </>
        ) : (
          <Card>
            <Text color="mute">{t("registration.noTeam", { region: tournament.regionName })}</Text>
          </Card>
        )}

        <Text variant="displaySection" uppercase>
          {t("registration.sign")}
        </Text>
        <Card padding="s4" style={styles.table}>
          <Row label={t("registration.fee")}>
            <Text variant="displayTable" color="green">
              {formatMoney(0)}
            </Text>
          </Row>
          <Row label={t("registration.matchdayFee")}>
            <Text variant="displayTable">{formatMoney(tournament.matchdayFee)}</Text>
          </Row>
          <Row label={t("registration.matchdayFine")}>
            <Text variant="displayTable">{formatMoney(tournament.matchdayFine)}</Text>
          </Row>
          <Row label={t("registration.referee")}>
            <Text variant="displayTable">{formatMoney(tournament.refereeFee)}</Text>
            <Text variant="secondary" color="mute" align="right">
              {t(tournament.refereeFeePayer === "TEAMS" ? "registration.refereeTeams" : "registration.refereeOrganizer")}
            </Text>
          </Row>
          <Row label={t("registration.format")}>
            <Text variant="title" align="right">
              {t("registration.formatValue", { legs: t(tournament.legs === 2 ? "registration.twoLegs" : "registration.oneLeg") })}
            </Text>
          </Row>
          <Row label={t("registration.matchdays")} last>
            <Text variant="title" align="right">
              {t("registration.matchdaysValue", {
                count: tournament.matchdays,
                from: start,
                to: formatDayMonth(tournament.endDate),
              })}
            </Text>
          </Row>
        </Card>

        {team && !team.registered && (
          <Checkbox label={t("registration.agreement")} checked={accepted} onChange={setAccepted} />
        )}
        {team?.registered && <Text color="okFg">{t("registration.registeredNote", { team: team.name })}</Text>}
        {message !== "" && <Text color="badFg">{message}</Text>}
      </Screen>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, theme.spacing.s4) }]}>
        <Button label={t("registration.findPlayer")} variant="outline" size="lg" onPress={handleFindPlayer} />
        <Button
          label={t(team?.registered ? "registration.registered" : "registration.submit")}
          size="lg"
          loading={submitting}
          disabled={!canSubmit}
          style={styles.grow}
          onPress={handleRegister}
        />
      </View>
    </>
  );
};

export default TournamentRegistration;
