import { useRouter } from "expo-router";
import { useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";
import { useProfile } from "./profile";
import { useRegions } from "./useRegions";

export const useEditProfile = () => {
  const router = useRouter();
  const { profile, refresh } = useProfile();
  const { regions, loadFailed, retry } = useRegions();
  const [name, setName] = useState(profile?.name ?? "");
  const [regionId, setRegionId] = useState(profile?.regionId ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const changed = name.trim() !== profile?.name || regionId !== profile?.regionId;

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      if (name.trim() !== profile?.name) {
        const response = await apiFetch("/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        if (response.status === 400) {
          setError(t("editProfile.errors.invalidName"));
          return;
        }
        if (!response.ok) throw new Error(String(response.status));
      }
      if (regionId !== null && regionId !== profile?.regionId) {
        const response = await apiFetch("/me/region", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ regionId }),
        });
        if (!response.ok) throw new Error(String(response.status));
      }
      await refresh();
      router.back();
    } catch {
      setError(t("editProfile.errors.saveFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return { name, setName, regions, loadFailed, retry, regionId, setRegionId, changed, submitting, error, handleSubmit };
};
