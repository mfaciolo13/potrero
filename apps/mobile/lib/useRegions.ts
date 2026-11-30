import { useCallback, useEffect, useState } from "react";

import { apiFetch } from "./api";

export type Region = { id: string; name: string };

export const useRegions = () => {
  const [regions, setRegions] = useState<Region[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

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

  const retry = useCallback(() => {
    setLoadFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { regions, loadFailed, retry };
};
