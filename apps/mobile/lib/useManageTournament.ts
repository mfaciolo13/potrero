import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";

export type ManagedTeam = {
  registrationId: string;
  teamId: string;
  name: string;
  memberCount: number;
  verifiedCount: number;
  ready: boolean;
};

export type ManagedMatchday = {
  number: number;
  weekStart: string;
  matches: { id: string; home: string; away: string }[];
};

export type ManagedTournament = {
  id: string;
  name: string;
  format: "F5" | "F7";
  legs: number;
  status: string;
  startDate: string;
  maxTeams: number | null;
  teamCount: number;
  regionName: string;
  minPlayers: number;
  teams: ManagedTeam[];
  matchdays: ManagedMatchday[];
};

export type ManageStatus = "loading" | "ready" | "notFound" | "failed";

export const useManageTournament = (id: string | undefined) => {
  const [tournament, setTournament] = useState<ManagedTournament | null>(null);
  const [status, setStatus] = useState<ManageStatus>("loading");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!id) {
      setStatus("notFound");
      return;
    }
    try {
      const response = await apiFetch(`/tournaments/${id}/manage`);
      if (response.status === 404 || response.status === 403) {
        setStatus("notFound");
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      setTournament((await response.json()) as ManagedTournament);
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleGenerate = async () => {
    if (!tournament) return;
    setGenerating(true);
    setError("");
    setNotice("");
    try {
      const response = await apiFetch(`/tournaments/${tournament.id}/fixture`, { method: "POST" });
      if (response.ok) {
        const body = (await response.json()) as { excluded: string[] };
        if (body.excluded.length > 0) setNotice(t("organize.excluded", { names: body.excluded.join(", ") }));
        await load();
        return;
      }
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (body.error === "fixture_exists") {
        setError(t("organize.errors.exists"));
        await load();
      } else if (body.error === "not_enough_teams") {
        setError(t("organize.errors.notEnough"));
      } else {
        setError(t("organize.errors.failed"));
      }
    } catch {
      setError(t("organize.errors.failed"));
    } finally {
      setGenerating(false);
    }
  };

  return { tournament, status, generating, error, notice, handleGenerate };
};
