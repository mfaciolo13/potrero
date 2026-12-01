import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { apiFetch } from "./api";

export type MyTournament = {
  id: string;
  name: string;
  format: "F5" | "F7";
  legs: number;
  status: string;
  startDate: string;
  maxTeams: number | null;
  teamCount: number;
};

export const useMyTournaments = () => {
  const [tournaments, setTournaments] = useState<MyTournament[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch("/tournaments/mine");
      if (!response.ok) throw new Error(String(response.status));
      setTournaments((await response.json()) as MyTournament[]);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { tournaments, error, reload: load };
};
