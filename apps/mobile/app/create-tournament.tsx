import { useRouter } from "expo-router";
import { useMemo } from "react";
import { View } from "react-native";

import { t } from "@/i18n";
import { useCreateTournament } from "@/lib/useCreateTournament";
import { makeStyles } from "@/theme";
import { Button, Card, DateField, Field, PitchHeader, Screen, Segmented, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
  row: { flexDirection: "row", gap: theme.spacing.s3 },
  half: { flex: 1 },
}));

const CreateTournament = () => {
  const styles = useStyles();
  const router = useRouter();
  const form = useCreateTournament();
  const { values, setValue, fieldError } = form;
  const today = useMemo(() => new Date(), []);

  const handleBack = () => {
    router.back();
  };

  const errorFor = (field: NonNullable<typeof fieldError>) =>
    fieldError === field ? t(`createTournament.errors.${field}`) : undefined;

  return (
    <>
      <PitchHeader title={t("createTournament.title")} subtitle={t("createTournament.subtitle")} onBack={handleBack} />
      <Screen contentStyle={styles.body}>
        <Field
          label={t("createTournament.name")}
          value={values.name}
          onChangeText={(value) => setValue("name", value)}
          maxLength={60}
          autoCapitalize="words"
          error={errorFor("name")}
        />
        <Segmented
          label={t("createTournament.format")}
          options={[
            { value: "F5", label: "F5" },
            { value: "F7", label: "F7" },
          ]}
          value={values.format}
          onChange={(value) => setValue("format", value)}
        />
        <Segmented
          label={t("createTournament.legs")}
          options={[
            { value: 1, label: t("createTournament.oneLeg") },
            { value: 2, label: t("createTournament.twoLegs") },
          ]}
          value={values.legs}
          onChange={(value) => setValue("legs", value)}
        />
        <View style={styles.row}>
          <Field
            style={styles.half}
            label={t("createTournament.maxTeams")}
            value={values.maxTeams}
            onChangeText={(value) => setValue("maxTeams", value)}
            keyboardType="number-pad"
            maxLength={2}
            error={errorFor("maxTeams")}
          />
          <DateField
            style={styles.half}
            label={t("createTournament.startDate")}
            value={values.startDate}
            onChange={(value) => setValue("startDate", value)}
            minimumDate={today}
            error={errorFor("startDate")}
          />
        </View>
        <Card>
          <View style={styles.body}>
            <Text variant="displaySection">{t("createTournament.payments")}</Text>
            <View style={styles.row}>
              <Field
                style={styles.half}
                label={t("createTournament.matchdayFee")}
                value={values.matchdayFee}
                onChangeText={(value) => setValue("matchdayFee", value)}
                keyboardType="number-pad"
                prefix="$"
                error={errorFor("matchdayFee")}
              />
              <Field
                style={styles.half}
                label={t("createTournament.matchdayFine")}
                value={values.matchdayFine}
                onChangeText={(value) => setValue("matchdayFine", value)}
                keyboardType="number-pad"
                prefix="$"
                error={errorFor("matchdayFine")}
              />
            </View>
            <Field
              label={t("createTournament.refereeFee")}
              value={values.refereeFee}
              onChangeText={(value) => setValue("refereeFee", value)}
              keyboardType="number-pad"
              prefix="$"
              error={errorFor("refereeFee")}
            />
            <Segmented
              label={t("createTournament.refereeFeePayer")}
              options={[
                { value: "ORGANIZER", label: t("createTournament.payerOrganizer") },
                { value: "TEAMS", label: t("createTournament.payerTeams") },
              ]}
              value={values.refereeFeePayer}
              onChange={(value) => setValue("refereeFeePayer", value)}
            />
            <Text variant="secondary" color="mute">
              {t("createTournament.rules")}
            </Text>
          </View>
        </Card>
        {form.error !== "" && <Text color="badFg">{form.error}</Text>}
        <Button label={t("createTournament.submit")} loading={form.submitting} fullWidth onPress={form.handleSubmit} />
      </Screen>
    </>
  );
};

export default CreateTournament;
