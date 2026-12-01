import { describe, expect, it, vi } from "vitest";
import { createTournamentStore, tournamentInputSchema } from "./tournaments.js";

const valid = {
  name: "Copa Clausura F7",
  format: "F7",
  legs: 1,
  maxTeams: 16,
  startDate: "2026-12-20",
  matchdayFee: 22000,
  matchdayFine: 5000,
  refereeFee: 8000,
  refereeFeePayer: "TEAMS",
};

const row = {
  id: "t1",
  name: "Copa Clausura F7",
  format: "F7" as const,
  legs: 1,
  status: "REGISTRATION",
  startDate: new Date("2026-12-20T00:00:00Z"),
  maxTeams: 16,
  matchdayFee: { toString: () => "22000" },
  matchdayFine: { toString: () => "5000" },
  refereeFee: { toString: () => "8000" },
  refereeFeePayer: "TEAMS" as const,
  _count: { registrations: 0 },
};

const build = (regionId: string | null) => {
  const create = vi.fn<(args: { data: Record<string, unknown> }) => Promise<typeof row>>(async () => row);
  const findMany = vi.fn<(args: { where: object }) => Promise<(typeof row)[]>>(async () => [row]);
  const prisma = { user: { findUniqueOrThrow: async () => ({ regionId }) }, tournament: { create, findMany } };
  return { store: createTournamentStore(prisma as never), create, findMany };
};

describe("tournamentInputSchema", () => {
  it("acepta un torneo completo", () => {
    expect(tournamentInputSchema.safeParse(valid).success).toBe(true);
  });

  it("el cupo es opcional", () => {
    expect(tournamentInputSchema.safeParse({ ...valid, maxTeams: undefined }).success).toBe(true);
  });

  it.each([
    ["name", { name: "a" }],
    ["format", { format: "F11" }],
    ["legs", { legs: 3 }],
    ["maxTeams", { maxTeams: 1 }],
    ["startDate", { startDate: "20/12/2026" }],
    ["matchdayFee", { matchdayFee: -1 }],
    ["matchdayFine", { matchdayFine: 10.123 }],
    ["refereeFee", { refereeFee: "ocho" }],
    ["refereeFeePayer", { refereeFeePayer: "NADIE" }],
  ])("rechaza un %s inválido", (field, patch) => {
    const result = tournamentInputSchema.safeParse({ ...valid, ...patch });
    expect(result.success).toBe(false);
    if (!result.success) expect(String(result.error.issues[0]?.path[0])).toBe(field);
  });
});

describe("createTournament", () => {
  it("crea el torneo en la región del organizador, con su id y abierto a inscripción", async () => {
    const { store, create } = build("reg1");
    const result = await store.createTournament("org1", valid);
    expect(result.ok).toBe(true);
    const data = create.mock.calls[0]![0].data;
    expect(data).toMatchObject({
      name: "Copa Clausura F7",
      regionId: "reg1",
      organizerId: "org1",
      format: "F7",
      legs: 1,
      refereeFeePayer: "TEAMS",
    });
    expect(data.startDate).toEqual(new Date("2026-12-20T00:00:00Z"));
    expect(data).not.toHaveProperty("status");
  });

  it("devuelve los importes como números", async () => {
    const { store } = build("reg1");
    const result = await store.createTournament("org1", valid);
    expect(result).toMatchObject({
      ok: true,
      tournament: { matchdayFee: 22000, matchdayFine: 5000, refereeFee: 8000, startDate: "2026-12-20", teamCount: 0 },
    });
  });

  it("rechaza datos inválidos indicando el campo y sin crear nada", async () => {
    const { store, create } = build("reg1");
    expect(await store.createTournament("org1", { ...valid, legs: 5 })).toEqual({
      ok: false,
      error: "invalid_tournament",
      field: "legs",
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("pide declarar la región primero", async () => {
    const { store, create } = build(null);
    expect(await store.createTournament("org1", valid)).toEqual({ ok: false, error: "region_required" });
    expect(create).not.toHaveBeenCalled();
  });
});

describe("listMine", () => {
  it("lista solo los torneos del organizador que no fueron dados de baja", async () => {
    const { store, findMany } = build("reg1");
    expect(await store.listMine("org1")).toHaveLength(1);
    expect(findMany.mock.calls[0]![0].where).toEqual({ organizerId: "org1", removedAt: null });
  });
});
