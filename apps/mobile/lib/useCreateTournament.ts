import { useRouter } from "expo-router";
import { useState } from "react";

import { t } from "@/i18n";

import { apiFetch } from "./api";
import { parseTournamentForm, type TournamentFormField, type TournamentFormValues } from "./tournamentForm";

const INITIAL: TournamentFormValues = {
  name: "",
  format: "F5",
  legs: 1,
  maxTeams: "",
  startDate: "",
  matchdayFee: "",
  matchdayFine: "",
  refereeFee: "",
  refereeFeePayer: "ORGANIZER",
};

export const useCreateTournament = () => {
  const router = useRouter();
  const [values, setValues] = useState(INITIAL);
  const [fieldError, setFieldError] = useState<TournamentFormField | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const setValue = <K extends keyof TournamentFormValues>(key: K, value: TournamentFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldError(null);
  };

  const handleSubmit = async () => {
    const result = parseTournamentForm(values);
    if (!result.ok) {
      setFieldError(result.field);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await apiFetch("/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.payload),
      });
      if (!response.ok) throw new Error(String(response.status));
      router.replace("/tournaments");
    } catch {
      setError(t("createTournament.errors.saveFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValue, fieldError, submitting, error, handleSubmit };
};
