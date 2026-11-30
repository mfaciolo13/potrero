import { ActivityIndicator, View } from "react-native";

import { RegionOption, SignOutButton } from "@/components";
import { t } from "@/i18n";
import { useRegionSelection } from "@/lib/useRegionSelection";
import { makeStyles } from "@/theme";
import { Button, PitchHeader, Screen, Text } from "@/ui";

const useStyles = makeStyles((theme) => ({
  body: { gap: theme.spacing.s4 },
}));

const ChooseRegion = () => {
  const styles = useStyles();
  const { regions, loadFailed, handleRetry, selectedId, setSelectedId, submitting, error, handleSubmit } =
    useRegionSelection();

  return (
    <>
      <PitchHeader title={t("region.title")} subtitle={t("region.subtitle")} />
      <Screen contentStyle={styles.body}>
        <Text variant="label" color="mute">
          {t("region.label")}
        </Text>
        {regions === null && !loadFailed && <ActivityIndicator />}
        {loadFailed && (
          <>
            <Text color="badFg">{t("region.errors.loadFailed")}</Text>
            <Button label={t("region.errors.retry")} variant="outline" onPress={handleRetry} />
          </>
        )}
        {regions !== null && (
          <View style={styles.body}>
            {regions.map((region) => (
              <RegionOption
                key={region.id}
                name={region.name}
                selected={selectedId === region.id}
                onSelect={() => setSelectedId(region.id)}
              />
            ))}
          </View>
        )}
        <Text variant="secondary" color="mute">
          {t("region.hint")}
        </Text>
        {error !== "" && <Text color="badFg">{error}</Text>}
        <Button
          label={t("region.continue")}
          disabled={selectedId === null}
          loading={submitting}
          fullWidth
          onPress={handleSubmit}
        />
        <SignOutButton />
      </Screen>
    </>
  );
};

export default ChooseRegion;
