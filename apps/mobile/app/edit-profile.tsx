import { useRouter } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { RegionOption } from "@/components";
import { t } from "@/i18n";
import { useEditProfile } from "@/lib/useEditProfile";
import { makeStyles } from "@/theme";
import { Button, Field, PitchHeader, Screen, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
}));

const EditProfile = () => {
  const styles = useStyles();
  const router = useRouter();
  const form = useEditProfile();

  const handleBack = () => {
    router.back();
  };

  return (
    <>
      <PitchHeader title={t("editProfile.title")} subtitle={t("editProfile.subtitle")} />
      <Screen contentStyle={styles.body}>
        <Field
          label={t("editProfile.nameLabel")}
          value={form.name}
          onChangeText={form.setName}
          maxLength={60}
          autoCapitalize="words"
          error={form.error !== "" ? form.error : undefined}
        />
        <Text variant="label" color="mute">
          {t("editProfile.regionLabel")}
        </Text>
        {form.regions === null && !form.loadFailed && <ActivityIndicator />}
        {form.loadFailed && <Button label={t("region.errors.retry")} variant="outline" onPress={form.retry} />}
        {form.regions !== null && (
          <View style={styles.body}>
            {form.regions.map((region) => (
              <RegionOption
                key={region.id}
                name={region.name}
                selected={form.regionId === region.id}
                onSelect={() => form.setRegionId(region.id)}
              />
            ))}
          </View>
        )}
        <Text variant="secondary" color="mute">
          {t("editProfile.regionHint")}
        </Text>
        <Button
          label={t("editProfile.save")}
          disabled={!form.changed || form.name.trim().length < 2}
          loading={form.submitting}
          fullWidth
          onPress={form.handleSubmit}
        />
        <Button label={t("editProfile.cancel")} variant="ghost" fullWidth onPress={handleBack} />
      </Screen>
    </>
  );
};

export default EditProfile;
