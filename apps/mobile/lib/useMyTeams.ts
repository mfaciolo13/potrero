import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { apiFetch } from "./api";

export type MyTeam = {
  id: string;
  name: string;
  regionName: string;
  captainId: string;
  inviteCode: string;
  members: { userId: string; name: string }[];
};

export const useMyTeams = () => {
  const [teams, setTeams] = useState<MyTeam[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch("/me/teams");
      if (!response.ok) throw new Error(String(response.status));
      setTeams((await response.json()) as MyTeam[]);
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

  return { teams, error, reload: load };
};
