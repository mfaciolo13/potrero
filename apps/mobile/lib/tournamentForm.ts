export type TournamentFormValues = {
  name: string;
  format: "F5" | "F7";
  legs: 1 | 2;
  maxTeams: string;
  startDate: string;
  matchdayFee: string;
  matchdayFine: string;
  refereeFee: string;
  refereeFeePayer: "ORGANIZER" | "TEAMS";
};

export type TournamentPayload = {
  name: string;
  format: "F5" | "F7";
  legs: 1 | 2;
  maxTeams?: number;
  startDate: string;
  matchdayFee: number;
  matchdayFine: number;
  refereeFee: number;
  refereeFeePayer: "ORGANIZER" | "TEAMS";
};

export type TournamentFormField = "name" | "maxTeams" | "startDate" | "matchdayFee" | "matchdayFine" | "refereeFee";

export type TournamentFormResult = { ok: true; payload: TournamentPayload } | { ok: false; field: TournamentFormField };

const toAmount = (text: string): number | null => {
  const digits = text.replace(/\D/g, "");
  return digits === "" ? null : Number(digits);
};

const isRealDate = (text: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
};

export const parseTournamentForm = (values: TournamentFormValues): TournamentFormResult => {
  const name = values.name.trim();
  if (name.length < 2 || name.length > 60) return { ok: false, field: "name" };

  const maxTeams = values.maxTeams.trim() === "" ? undefined : Number(values.maxTeams.trim());
  if (maxTeams !== undefined && (!Number.isInteger(maxTeams) || maxTeams < 2 || maxTeams > 64)) {
    return { ok: false, field: "maxTeams" };
  }

  const startDate = values.startDate.trim();
  if (!isRealDate(startDate)) return { ok: false, field: "startDate" };

  const matchdayFee = toAmount(values.matchdayFee);
  if (matchdayFee === null) return { ok: false, field: "matchdayFee" };
  const matchdayFine = toAmount(values.matchdayFine);
  if (matchdayFine === null) return { ok: false, field: "matchdayFine" };
  const refereeFee = toAmount(values.refereeFee);
  if (refereeFee === null) return { ok: false, field: "refereeFee" };

  return {
    ok: true,
    payload: {
      name,
      format: values.format,
      legs: values.legs,
      ...(maxTeams !== undefined && { maxTeams }),
      startDate,
      matchdayFee,
      matchdayFine,
      refereeFee,
      refereeFeePayer: values.refereeFeePayer,
    },
  };
};
