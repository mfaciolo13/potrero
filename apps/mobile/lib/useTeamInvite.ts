import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";
import { useAuth } from "./auth";
import { useProfile } from "./profile";
import { isPlayer } from "./roles";

export type TeamPreview = { id: string; name: string; regionName: string; memberCount: number };

type Status = "loading" | "notFound" | "failed" | "ready";

export const useTeamInvite = (code: string) => {
  const router = useRouter();
  const { session } = useAuth();
  const { profile } = useProfile();
  const [team, setTeam] = useState<TeamPreview | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/teams/by-code/${encodeURIComponent(code)}`)
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 404) return setStatus("notFound");
        if (!response.ok) return setStatus("failed");
        setTeam((await response.json()) as TeamPreview);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const handleApply = async () => {
    if (!session) {
      router.push("/login");
      return;
    }
    if (!team) return;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await apiFetch(`/teams/${team.id}/join-requests`, { method: "POST" });
      if (response.ok) setMessage(t("invite.sent"));
      else if (response.status === 409) setMessage(t("invite.alreadyDone"));
      else setMessage(t("invite.failed"));
    } catch {
      setMessage(t("invite.failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return {
    team,
    status,
    signedIn: session !== null,
    canApply: session === null || isPlayer(profile?.role),
    submitting,
    message,
    handleApply,
  };
};
