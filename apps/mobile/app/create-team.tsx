import { useRouter } from "expo-router";

import { t } from "@/i18n";
import { useCreateTeam } from "@/lib/useCreateTeam";
import { makeStyles } from "@/theme";
import { Button, Card, Chip, Field, PitchHeader, Screen, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
}));

const CreateTeam = () => {
  const styles = useStyles();
  const router = useRouter();
  const { name, setName, regionName, submitting, error, handleSubmit } = useCreateTeam();

  const handleBack = () => {
    router.back();
  };

  return (
    <>
      <PitchHeader title={t("createTeam.title")} subtitle={t("createTeam.subtitle")} />
      <Screen contentStyle={styles.body}>
        <Chip label={t("createTeam.badge")} tone="lime" />
        <Field
          label={t("createTeam.nameLabel")}
          value={name}
          onChangeText={setName}
          maxLength={40}
          autoCapitalize="words"
          error={error !== "" ? error : undefined}
        />
        <Field label={t("createTeam.regionLabel")} value={regionName} editable={false} hint={t("createTeam.regionHint")} />
        <Card variant="default">
          <Text color="mute">{t("createTeam.captainNote")}</Text>
        </Card>
        <Button label={t("createTeam.submit")} loading={submitting} disabled={name.trim().length < 2} fullWidth onPress={handleSubmit} />
        <Button label={t("createTeam.back")} variant="ghost" fullWidth onPress={handleBack} />
      </Screen>
    </>
  );
};

export default CreateTeam;
