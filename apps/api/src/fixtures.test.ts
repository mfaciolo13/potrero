import { describe, expect, it, vi } from "vitest";
import { createFixtureStore } from "./fixtures.js";

const verified = (count: number, total = count) =>
  Array.from({ length: total }, (_, i) => ({ user: { identityVerifiedAt: i < count ? new Date() : null } }));

const registration = (n: number, verifiedCount: number) => ({
  id: `r${n}`,
  teamId: `t${n}`,
  team: { name: `Equipo ${n}`, members: verified(verifiedCount, 6) },
});

type Matchday = { data: { number: number; weekStart: Date } };
type Matches = { data: { homeId: string; awayId: string; matchdayId: string }[] };

const build = (
  overrides: {
    tournament?: Partial<{ organizerId: string; status: string; format: string; legs: number; startDate: Date }> | null;
    registrations?: ReturnType<typeof registration>[];
    claimed?: number;
  } = {},
) => {
  const tournament =
    overrides.tournament === null
      ? null
      : {
          organizerId: "org",
          status: "REGISTRATION",
          format: "F5",
          legs: 1,
          startDate: new Date("2026-12-14T00:00:00Z"),
          ...overrides.tournament,
        };
  const registrations = overrides.registrations ?? [1, 2, 3, 4, 5, 6].map((n) => registration(n, 5));
  const matchdayCreate = vi.fn<(args: Matchday) => Promise<{ id: string }>>(async ({ data }) => ({ id: `d${data.number}` }));
  const matchCreateMany = vi.fn<(args: Matches) => Promise<object>>(async () => ({}));
  const updateMany = vi.fn(async () => ({ count: overrides.claimed ?? 1 }));
  const tx = { tournament: { updateMany }, matchday: { create: matchdayCreate }, match: { createMany: matchCreateMany } };
  const prisma = {
    tournament: { findFirst: async () => tournament },
    registration: { findMany: async () => registrations },
    $transaction: async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx),
  };
  return { store: createFixtureStore(prisma as never), matchdayCreate, matchCreateMany, updateMany };
};

describe("generate", () => {
  it("con 6 equipos con plantel mínimo arma 15 partidos en 5 fechas, una por semana", async () => {
    const { store, matchdayCreate, matchCreateMany } = build();
    const result = await store.generate("org", "t1");
    expect(result).toEqual({ ok: true, matchdays: 5, matches: 15, excluded: [] });
    const weeks = matchdayCreate.mock.calls.map(([args]) => args.data.weekStart.toISOString().slice(0, 10));
    expect(weeks).toEqual(["2026-12-14", "2026-12-21", "2026-12-28", "2027-01-04", "2027-01-11"]);
    const total = matchCreateMany.mock.calls.reduce((sum, [args]) => sum + args.data.length, 0);
    expect(total).toBe(15);
  });

  it("deja afuera al equipo con menos verificados que el mínimo", async () => {
    const regs = [1, 2, 3, 4, 5].map((n) => registration(n, 5));
    regs.push(registration(6, 4));
    const { store, matchCreateMany } = build({ registrations: regs });
    const result = await store.generate("org", "t1");
    expect(result).toEqual({ ok: true, matchdays: 5, matches: 10, excluded: ["Equipo 6"] });
    const used = new Set(matchCreateMany.mock.calls.flatMap(([args]) => args.data.flatMap((m) => [m.homeId, m.awayId])));
    expect(used.has("r6")).toBe(false);
  });

  it("con cantidad impar de equipos, uno queda libre cada fecha", async () => {
    const regs = [1, 2, 3, 4, 5].map((n) => registration(n, 5));
    const { store } = build({ registrations: regs });
    expect(await store.generate("org", "t1")).toMatchObject({ matchdays: 5, matches: 10 });
  });

  it("a dos vueltas duplica las fechas", async () => {
    const { store } = build({ tournament: { legs: 2 } });
    expect(await store.generate("org", "t1")).toMatchObject({ matchdays: 10, matches: 30 });
  });

  it("si la primera fecha no cae lunes, arranca el lunes de esa semana", async () => {
    const { store, matchdayCreate } = build({ tournament: { startDate: new Date("2026-12-17T00:00:00Z") } });
    await store.generate("org", "t1");
    expect(matchdayCreate.mock.calls[0]![0].data.weekStart.toISOString().slice(0, 10)).toBe("2026-12-14");
  });

  it("cierra la inscripción al generar", async () => {
    const { store, updateMany } = build();
    await store.generate("org", "t1");
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "t1", status: "REGISTRATION" },
      data: { status: "IN_PROGRESS" },
    });
  });

  it("no genera con menos de dos equipos listos", async () => {
    const regs = [registration(1, 5), registration(2, 3), registration(3, 2)];
    const { store, matchdayCreate } = build({ registrations: regs });
    expect(await store.generate("org", "t1")).toEqual({ ok: false, error: "not_enough_teams" });
    expect(matchdayCreate).not.toHaveBeenCalled();
  });

  it("solo genera el organizador del torneo", async () => {
    const { store, matchdayCreate } = build();
    expect(await store.generate("otro", "t1")).toEqual({ ok: false, error: "not_organizer" });
    expect(matchdayCreate).not.toHaveBeenCalled();
  });

  it("no genera dos veces", async () => {
    expect(await build({ tournament: { status: "IN_PROGRESS" } }).store.generate("org", "t1")).toEqual({
      ok: false,
      error: "fixture_exists",
    });
    expect(await build({ claimed: 0 }).store.generate("org", "t1")).toEqual({ ok: false, error: "fixture_exists" });
  });

  it("avisa si el torneo no existe", async () => {
    expect(await build({ tournament: null }).store.generate("org", "t1")).toEqual({
      ok: false,
      error: "tournament_not_found",
    });
  });
});

describe("getManaged", () => {
  const detailRow = {
    id: "t1",
    name: "Copa",
    format: "F5" as const,
    legs: 1,
    status: "REGISTRATION",
    startDate: new Date("2026-12-14T00:00:00Z"),
    maxTeams: null,
    matchdayFee: { toString: () => "1000" },
    matchdayFine: { toString: () => "500" },
    refereeFee: { toString: () => "800" },
    refereeFeePayer: "TEAMS" as const,
    _count: { registrations: 2 },
    organizerId: "org",
    region: { name: "Córdoba" },
  };

  const buildManaged = () => {
    const prisma = {
      tournament: { findFirst: async () => detailRow },
      registration: { findMany: async () => [registration(1, 5), registration(2, 3)] },
      matchday: {
        findMany: async () => [
          {
            number: 1,
            weekStart: new Date("2026-12-14T00:00:00Z"),
            matches: [{ id: "m1", home: { team: { name: "Equipo 1" } }, away: { team: { name: "Equipo 2" } } }],
          },
        ],
      },
    };
    return createFixtureStore(prisma as never);
  };

  it("marca qué equipos tienen el plantel mínimo y devuelve el fixture", async () => {
    const result = await buildManaged().getManaged("org", "t1");
    expect(result).toMatchObject({
      regionName: "Córdoba",
      minPlayers: 5,
      teams: [
        { name: "Equipo 1", verifiedCount: 5, ready: true },
        { name: "Equipo 2", verifiedCount: 3, ready: false },
      ],
      matchdays: [{ number: 1, weekStart: "2026-12-14", matches: [{ id: "m1", home: "Equipo 1", away: "Equipo 2" }] }],
    });
  });

  it("no se lo muestra a otro organizador", async () => {
    expect(await buildManaged().getManaged("otro", "t1")).toBe("not_organizer");
  });
});
