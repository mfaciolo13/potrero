import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";
import { useProfile } from "./profile";
import type { Region } from "./useRegionSelection";

export const useCreateTeam = () => {
  const router = useRouter();
  const { profile } = useProfile();
  const [name, setName] = useState("");
  const [regionName, setRegionName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!profile?.regionId) return;
    let cancelled = false;
    apiFetch("/regions")
      .then(async (response) => {
        if (!response.ok) return;
        const regions = (await response.json()) as Region[];
        const own = regions.find((region) => region.id === profile.regionId);
        if (!cancelled && own) setRegionName(own.name);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [profile?.regionId]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const response = await apiFetch("/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (response.status === 400) {
        setError(t("createTeam.errors.invalidName"));
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      router.replace("/team");
    } catch {
      setError(t("createTeam.errors.saveFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return { name, setName, regionName, submitting, error, handleSubmit };
};
