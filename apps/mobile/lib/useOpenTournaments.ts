import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { apiFetch } from "./api";

export type OpenTournament = {
  id: string;
  name: string;
  format: "F5" | "F7";
  legs: number;
  startDate: string;
  maxTeams: number | null;
  teamCount: number;
  organizerName: string;
};

export const useOpenTournaments = (enabled: boolean) => {
  const [tournaments, setTournaments] = useState<OpenTournament[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch("/tournaments/open");
      if (!response.ok) throw new Error(String(response.status));
      setTournaments((await response.json()) as OpenTournament[]);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (enabled) load();
    }, [enabled, load]),
  );

  return { tournaments, error, reload: load };
};
