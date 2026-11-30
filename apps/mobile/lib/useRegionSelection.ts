import { useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";
import { useProfile } from "./profile";
import { useRegions } from "./useRegions";

export const useRegionSelection = () => {
  const { refresh } = useProfile();
  const { regions, loadFailed, retry: handleRetry } = useRegions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (selectedId === null) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await apiFetch("/me/region", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regionId: selectedId }),
      });
      if (!response.ok) throw new Error(String(response.status));
      await refresh();
    } catch {
      setError(t("region.errors.saveFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return { regions, loadFailed, handleRetry, selectedId, setSelectedId, submitting, error, handleSubmit };
};
