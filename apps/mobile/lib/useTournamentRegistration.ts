import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { t, type TranslationKey } from "@/i18n";

import { apiFetch } from "./api";

export type TournamentDetail = {
  id: string;
  name: string;
  format: "F5" | "F7";
  legs: number;
  startDate: string;
  endDate: string;
  maxTeams: number | null;
  teamCount: number;
  matchdayFee: number;
  matchdayFine: number;
  refereeFee: number;
  refereeFeePayer: "ORGANIZER" | "TEAMS";
  regionName: string;
  organizerName: string;
  matchdays: number;
  minPlayers: number;
  team: { id: string; name: string; region: string; memberCount: number; verifiedCount: number; registered: boolean } | null;
};

export type RegistrationStatus = "loading" | "ready" | "notFound" | "failed";

const ERROR_MESSAGES: Record<string, TranslationKey> = {
  registration_closed: "registration.errors.closed",
  tournament_full: "registration.errors.full",
  already_registered: "registration.errors.alreadyRegistered",
  wrong_region: "registration.errors.wrongRegion",
  not_captain: "registration.errors.notCaptain",
};

export const useTournamentRegistration = (id: string | undefined) => {
  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [status, setStatus] = useState<RegistrationStatus>("loading");
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!id) {
      setStatus("notFound");
      return;
    }
    try {
      const response = await apiFetch(`/tournaments/${id}`);
      if (response.status === 404) {
        setStatus("notFound");
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      setTournament((await response.json()) as TournamentDetail);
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

  const handleRegister = async () => {
    if (!tournament?.team) return;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await apiFetch(`/tournaments/${tournament.id}/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: tournament.team.id }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        const key = body.error ? ERROR_MESSAGES[body.error] : undefined;
        setMessage(t(key ?? "registration.errors.failed"));
        if (key) await load();
        return;
      }
      await load();
    } catch {
      setMessage(t("registration.errors.failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return { tournament, status, accepted, setAccepted, submitting, message, handleRegister };
};
