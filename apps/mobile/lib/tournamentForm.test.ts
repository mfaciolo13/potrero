import { describe, expect, it } from "vitest";

import { parseTournamentForm, type TournamentFormValues } from "./tournamentForm";

const valid: TournamentFormValues = {
  name: "  Copa Clausura F7 ",
  format: "F7",
  legs: 1,
  maxTeams: "16",
  startDate: "2026-12-20",
  matchdayFee: "22.000",
  matchdayFine: "5000",
  refereeFee: "$ 8.000",
  refereeFeePayer: "TEAMS",
};

describe("parseTournamentForm", () => {
  it("arma el pedido con el nombre recortado y los importes como números", () => {
    expect(parseTournamentForm(valid)).toEqual({
      ok: true,
      payload: {
        name: "Copa Clausura F7",
        format: "F7",
        legs: 1,
        maxTeams: 16,
        startDate: "2026-12-20",
        matchdayFee: 22000,
        matchdayFine: 5000,
        refereeFee: 8000,
        refereeFeePayer: "TEAMS",
      },
    });
  });

  it("el cupo es opcional", () => {
    const result = parseTournamentForm({ ...valid, maxTeams: " " });
    expect(result.ok && "maxTeams" in result.payload).toBe(false);
  });

  it.each([
    ["name", { name: " a " }],
    ["maxTeams", { maxTeams: "1" }],
    ["maxTeams", { maxTeams: "diez" }],
    ["maxTeams", { maxTeams: "65" }],
    ["startDate", { startDate: "20/12/2026" }],
    ["startDate", { startDate: "2026-02-30" }],
    ["matchdayFee", { matchdayFee: "" }],
    ["matchdayFine", { matchdayFine: "abc" }],
    ["refereeFee", { refereeFee: "" }],
  ])("marca %s como inválido", (field, patch) => {
    expect(parseTournamentForm({ ...valid, ...patch })).toEqual({ ok: false, field });
  });

  it("acepta una multa de cero", () => {
    expect(parseTournamentForm({ ...valid, matchdayFine: "0" }).ok).toBe(true);
  });
});
