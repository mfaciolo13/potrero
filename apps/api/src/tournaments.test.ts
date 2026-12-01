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

const UUID_T = "11111111-1111-4111-8111-111111111111";
const UUID_TEAM = "22222222-2222-4222-8222-222222222222";

describe("registerTeam", () => {
  const buildRegistration = (
    overrides: {
      tournament?: Partial<{ regionId: string; status: string; maxTeams: number | null; count: number }> | null;
      team?: { captainId: string; regionId: string } | null;
      existing?: boolean;
      createError?: unknown;
    } = {},
  ) => {
    const t = overrides.tournament === null ? null : { regionId: "reg1", status: "REGISTRATION", maxTeams: 12, count: 3, ...overrides.tournament };
    const create = vi.fn(async () => {
      if (overrides.createError) throw overrides.createError;
      return {};
    });
    const prisma = {
      tournament: {
        findFirst: async () => (t ? { regionId: t.regionId, status: t.status, maxTeams: t.maxTeams, _count: { registrations: t.count } } : null),
      },
      team: { findUnique: async () => (overrides.team === undefined ? { captainId: "cap", regionId: "reg1" } : overrides.team) },
      registration: { findUnique: async () => (overrides.existing ? { id: "r1" } : null), create },
    };
    return { store: createTournamentStore(prisma as never), create };
  };

  it("inscribe gratis al equipo de su capitán en un torneo de su región", async () => {
    const { store, create } = buildRegistration();
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: true });
    expect(create).toHaveBeenCalledWith({ data: { tournamentId: UUID_T, teamId: UUID_TEAM } });
  });

  it("no inscribe un equipo de otra región (RN-16)", async () => {
    const { store, create } = buildRegistration({ team: { captainId: "cap", regionId: "cosquin" } });
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: false, error: "wrong_region" });
    expect(create).not.toHaveBeenCalled();
  });

  it("solo inscribe el capitán", async () => {
    const { store, create } = buildRegistration({ team: { captainId: "otro", regionId: "reg1" } });
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: false, error: "not_captain" });
    expect(create).not.toHaveBeenCalled();
  });

  it("rechaza si la inscripción ya cerró", async () => {
    const { store } = buildRegistration({ tournament: { status: "IN_PROGRESS" } });
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: false, error: "registration_closed" });
  });

  it("rechaza si el equipo ya está inscripto", async () => {
    const { store } = buildRegistration({ existing: true });
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: false, error: "already_registered" });
  });

  it("trata una carrera por la clave única como equipo ya inscripto", async () => {
    const { store } = buildRegistration({ createError: Object.assign(new Error("unique"), { code: "P2002" }) });
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: false, error: "already_registered" });
  });

  it("rechaza si el cupo está completo", async () => {
    const { store } = buildRegistration({ tournament: { maxTeams: 12, count: 12 } });
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: false, error: "tournament_full" });
  });

  it("sin cupo definido no hay tope", async () => {
    const { store } = buildRegistration({ tournament: { maxTeams: null, count: 500 } });
    expect(await store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({ ok: true });
  });

  it("distingue torneo y equipo inexistentes, y los ids mal formados", async () => {
    expect(await buildRegistration({ tournament: null }).store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({
      ok: false,
      error: "tournament_not_found",
    });
    expect(await buildRegistration({ team: null }).store.registerTeam("cap", UUID_T, UUID_TEAM)).toEqual({
      ok: false,
      error: "team_not_found",
    });
    expect(await buildRegistration().store.registerTeam("cap", "no-es-uuid", UUID_TEAM)).toEqual({
      ok: false,
      error: "tournament_not_found",
    });
  });
});

describe("getDetail", () => {
  const detailRow = {
    ...row,
    maxTeams: 12,
    legs: 2,
    startDate: new Date("2026-11-23T00:00:00Z"),
    regionId: "reg1",
    region: { name: "Córdoba" },
    organizer: { name: "Marcelo Ríos" },
    _count: { registrations: 6 },
  };

  const buildDetail = (team: unknown) => {
    const prisma = {
      tournament: { findFirst: async () => detailRow },
      team: { findFirst: async () => team },
    };
    return createTournamentStore(prisma as never);
  };

  it("calcula las fechas con el cupo y suma sus semanas", async () => {
    const detail = await buildDetail(null).getDetail("cap", UUID_T);
    expect(detail).toMatchObject({ matchdays: 22, endDate: "2027-04-19", minPlayers: 7, regionName: "Córdoba", organizerName: "Marcelo Ríos", team: null });
  });

  it("cuenta solo los jugadores verificados del equipo", async () => {
    const members = [1, 2, 3, 4, 5, 6].map((n) => ({ user: { identityVerifiedAt: n <= 5 ? new Date() : null } }));
    const detail = await buildDetail({
      id: "t1",
      name: "Los Pibes",
      region: { name: "Córdoba" },
      members,
      registrations: [],
    }).getDetail("cap", UUID_T);
    expect(detail?.team).toEqual({ id: "t1", name: "Los Pibes", region: "Córdoba", memberCount: 6, verifiedCount: 5, registered: false });
  });

  it("marca al equipo como inscripto si ya tiene una inscripción activa", async () => {
    const detail = await buildDetail({
      id: "t1",
      name: "Los Pibes",
      region: { name: "Córdoba" },
      members: [],
      registrations: [{ id: "r1" }],
    }).getDetail("cap", UUID_T);
    expect(detail?.team?.registered).toBe(true);
  });

  it("devuelve null con un id mal formado", async () => {
    expect(await buildDetail(null).getDetail("cap", "no-es-uuid")).toBeNull();
  });
});

describe("listOpen", () => {
  it("lista los torneos abiertos de la región del jugador, sin los dados de baja", async () => {
    const findMany = vi.fn<(args: { where: object }) => Promise<unknown[]>>(async () => [{ ...row, organizer: { name: "Marcelo" } }]);
    const prisma = { user: { findUniqueOrThrow: async () => ({ regionId: "reg1" }) }, tournament: { findMany } };
    const result = await createTournamentStore(prisma as never).listOpen("u1");
    expect(findMany.mock.calls[0]![0].where).toEqual({ regionId: "reg1", status: "REGISTRATION", removedAt: null });
    expect(result[0]).toMatchObject({ id: "t1", organizerName: "Marcelo", teamCount: 0 });
  });

  it("sin región no hay torneos que mostrar", async () => {
    const prisma = { user: { findUniqueOrThrow: async () => ({ regionId: null }) }, tournament: {} };
    expect(await createTournamentStore(prisma as never).listOpen("u1")).toEqual([]);
  });
});
