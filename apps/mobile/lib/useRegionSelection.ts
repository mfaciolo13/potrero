import { useCallback, useEffect, useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";
import { useProfile } from "./profile";

export type Region = { id: string; name: string };

export const useRegionSelection = () => {
  const { refresh } = useProfile();
  const [regions, setRegions] = useState<Region[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiFetch("/regions")
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const list = (await response.json()) as Region[];
        if (!cancelled) setRegions(list);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const handleRetry = useCallback(() => {
    setLoadFailed(false);
    setAttempt((n) => n + 1);
  }, []);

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
