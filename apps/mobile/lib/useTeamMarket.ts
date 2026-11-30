import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";

export type MarketTeam = { id: string; name: string; memberCount: number; requested: boolean };

export const useTeamMarket = () => {
  const [teams, setTeams] = useState<MarketTeam[] | null>(null);
  const [error, setError] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await apiFetch("/teams");
      if (!response.ok) throw new Error(String(response.status));
      setTeams((await response.json()) as MarketTeam[]);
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

  const change = async (teamId: string, method: "POST" | "DELETE") => {
    setBusyId(teamId);
    setMessage("");
    try {
      const path = method === "POST" ? `/teams/${teamId}/join-requests` : `/teams/${teamId}/join-requests/mine`;
      const response = await apiFetch(path, { method });
      if (!response.ok && response.status !== 409 && response.status !== 404) throw new Error(String(response.status));
      await load();
    } catch {
      setMessage(t("team.applyFailed"));
    } finally {
      setBusyId(null);
    }
  };

  const handleApply = (teamId: string) => change(teamId, "POST");
  const handleCancel = (teamId: string) => change(teamId, "DELETE");

  return { teams, error, reload: load, busyId, message, handleApply, handleCancel };
};
