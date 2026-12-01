import { useProfile } from "./profile";
import { useRegions } from "./useRegions";

export const useRegionName = () => {
  const { profile } = useProfile();
  const { regions } = useRegions();
  return regions?.find((region) => region.id === profile?.regionId)?.name ?? "";
};
