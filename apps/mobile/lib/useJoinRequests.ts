import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";

export type JoinRequest = { id: string; userId: string; name: string; createdAt: string };

export const useJoinRequests = (teamId: string | undefined, isCaptain: boolean, onChange: () => void) => {
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!teamId || !isCaptain) return;
    try {
      const response = await apiFetch(`/teams/${teamId}/join-requests`);
      if (!response.ok) throw new Error(String(response.status));
      setRequests((await response.json()) as JoinRequest[]);
    } catch {
      setRequests([]);
    }
  }, [teamId, isCaptain]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const respond = async (requestId: string, action: "accept" | "reject") => {
    setBusyId(requestId);
    setError("");
    try {
      const response = await apiFetch(`/teams/${teamId}/join-requests/${requestId}/${action}`, { method: "POST" });
      if (!response.ok && response.status !== 404) throw new Error(String(response.status));
      await load();
      onChange();
    } catch {
      setError(t("team.respondFailed"));
    } finally {
      setBusyId(null);
    }
  };

  const handleAccept = (requestId: string) => respond(requestId, "accept");
  const handleReject = (requestId: string) => respond(requestId, "reject");

  return { requests, busyId, error, handleAccept, handleReject };
};
