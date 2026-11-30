import { describe, expect, it, vi } from "vitest";
import { createTeamStore, generateInviteCode } from "./teams.js";

const build = (regionId: string | null, createImpl?: () => Promise<unknown>) => {
  const create = vi.fn(
    createImpl ?? (async ({ data }: { data: { name: string; regionId: string; inviteCode: string } }) => ({ id: "t1", ...data })),
  );
  const prisma = {
    user: { findUniqueOrThrow: async () => ({ regionId }) },
    team: { create, findMany: async () => [] },
  };
  return { store: createTeamStore(prisma as never), create };
};

describe("createTeam", () => {
  it("crea el equipo en la región del usuario, con el usuario de capitán y de primer integrante", async () => {
    const { store, create } = build("reg1");
    const result = await store.createTeam("u1", "  Los Pibes ");
    expect(result.ok).toBe(true);
    const data = create.mock.calls[0]![0]!.data;
    expect(data).toMatchObject({ name: "Los Pibes", regionId: "reg1", captainId: "u1", members: { create: { userId: "u1" } } });
    expect(data.inviteCode).toMatch(/^[A-Z2-9]{8}$/);
  });

  it("rechaza un nombre demasiado corto o largo", async () => {
    const { store, create } = build("reg1");
    expect(await store.createTeam("u1", " a ")).toEqual({ ok: false, error: "invalid_name" });
    expect(await store.createTeam("u1", "x".repeat(41))).toEqual({ ok: false, error: "invalid_name" });
    expect(create).not.toHaveBeenCalled();
  });

  it("pide declarar la región primero", async () => {
    const { store, create } = build(null);
    expect(await store.createTeam("u1", "Los Pibes")).toEqual({ ok: false, error: "region_required" });
    expect(create).not.toHaveBeenCalled();
  });

  it("reintenta con otro código si el primero ya existe", async () => {
    let calls = 0;
    const { store, create } = build("reg1", async () => {
      calls += 1;
      if (calls === 1) throw Object.assign(new Error("unique"), { code: "P2002" });
      return { id: "t1", name: "Los Pibes", regionId: "reg1", inviteCode: "X" };
    });
    expect((await store.createTeam("u1", "Los Pibes")).ok).toBe(true);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("no oculta otros errores de la base", async () => {
    const { store } = build("reg1", async () => {
      throw new Error("sin base");
    });
    await expect(store.createTeam("u1", "Los Pibes")).rejects.toThrow("sin base");
  });
});

describe("generateInviteCode", () => {
  it("genera códigos legibles de 8 caracteres", () => {
    for (let i = 0; i < 50; i++) expect(generateInviteCode()).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{8}$/);
  });
});

describe("listMyTeams", () => {
  it("devuelve los equipos con su región y plantel", async () => {
    const prisma = {
      user: {},
      team: {
        findMany: async () => [
          {
            id: "t1",
            name: "Los Pibes",
            captainId: "u1",
            inviteCode: "ABCD2345",
            region: { name: "Zona Norte" },
            members: [{ user: { id: "u1", name: "Mayco" } }],
          },
        ],
      },
    };
    expect(await createTeamStore(prisma as never).listMyTeams("u1")).toEqual([
      {
        id: "t1",
        name: "Los Pibes",
        regionName: "Zona Norte",
        captainId: "u1",
        inviteCode: "ABCD2345",
        members: [{ userId: "u1", name: "Mayco" }],
      },
    ]);
  });
});

type Fake = {
  team?: { members: object[]; joinRequests: object[] } | null;
  conflict?: boolean;
  createError?: unknown;
  cancelCount?: number;
};

const buildJoin = ({ team = { members: [], joinRequests: [] }, conflict = false, createError, cancelCount = 1 }: Fake = {}) => {
  const create = vi.fn(async () => {
    if (createError) throw createError;
    return {};
  });
  const updateMany = vi.fn(async () => ({ count: cancelCount }));
  const prisma = {
    user: {},
    team: { findUnique: async () => team },
    registeredPlayer: { findFirst: vi.fn(async () => (conflict ? { id: "rp1" } : null)) },
    joinRequest: { create, updateMany },
  };
  return { store: createTeamStore(prisma as never), create, updateMany, findConflict: prisma.registeredPlayer.findFirst };
};

describe("requestToJoin", () => {
  it("deja la postulación pendiente", async () => {
    const { store, create } = buildJoin();
    expect(await store.requestToJoin("u1", "t1")).toEqual({ ok: true });
    expect(create).toHaveBeenCalledWith({ data: { teamId: "t1", userId: "u1" } });
  });

  it("rechaza un equipo que no existe", async () => {
    const { store, create } = buildJoin({ team: null });
    expect(await store.requestToJoin("u1", "t1")).toEqual({ ok: false, error: "team_not_found" });
    expect(create).not.toHaveBeenCalled();
  });

  it("rechaza si ya integra el equipo", async () => {
    const { store, create } = buildJoin({ team: { members: [{ id: "m1" }], joinRequests: [] } });
    expect(await store.requestToJoin("u1", "t1")).toEqual({ ok: false, error: "already_member" });
    expect(create).not.toHaveBeenCalled();
  });

  it("rechaza si ya tiene una postulación pendiente", async () => {
    const { store, create } = buildJoin({ team: { members: [], joinRequests: [{ id: "j1" }] } });
    expect(await store.requestToJoin("u1", "t1")).toEqual({ ok: false, error: "already_requested" });
    expect(create).not.toHaveBeenCalled();
  });

  it("rechaza si ya juega con otro equipo en un torneo en el que está inscripto este equipo", async () => {
    const { store, create } = buildJoin({ conflict: true });
    expect(await store.requestToJoin("u1", "t1")).toEqual({ ok: false, error: "conflicting_tournament" });
    expect(create).not.toHaveBeenCalled();
  });

  it("trata la violación del índice de pendientes como postulación repetida", async () => {
    const { store } = buildJoin({ createError: Object.assign(new Error("unique"), { code: "P2002" }) });
    expect(await store.requestToJoin("u1", "t1")).toEqual({ ok: false, error: "already_requested" });
  });
});

describe("cancelJoinRequest", () => {
  it("cancela la postulación pendiente", async () => {
    const { store, updateMany } = buildJoin();
    expect(await store.cancelJoinRequest("u1", "t1")).toEqual({ ok: true });
    expect(updateMany).toHaveBeenCalledWith({
      where: { teamId: "t1", userId: "u1", status: "PENDING" },
      data: { status: "CANCELLED" },
    });
  });

  it("avisa si no había una pendiente", async () => {
    const { store } = buildJoin({ cancelCount: 0 });
    expect(await store.cancelJoinRequest("u1", "t1")).toEqual({ ok: false, error: "no_pending_request" });
  });
});

describe("listMarket", () => {
  const marketDb = (regionId: string | null) => {
    const findMany = vi.fn<(args: { where: object }) => Promise<object[]>>(async () => [
      { id: "t1", name: "Los Pibes", members: [{ id: "m1" }, { id: "m2" }], joinRequests: [] },
      { id: "t2", name: "Racing", members: [{ id: "m3" }], joinRequests: [{ id: "j1" }] },
    ]);
    const prisma = { user: { findUniqueOrThrow: async () => ({ regionId }) }, team: { findMany } };
    return { store: createTeamStore(prisma as never), findMany };
  };

  it("lista los equipos de su región con la cantidad de integrantes y si ya se postuló", async () => {
    const { store, findMany } = marketDb("reg1");
    expect(await store.listMarket("u1")).toEqual([
      { id: "t1", name: "Los Pibes", memberCount: 2, requested: false },
      { id: "t2", name: "Racing", memberCount: 1, requested: true },
    ]);
    expect(findMany.mock.calls[0]![0].where).toMatchObject({ regionId: "reg1" });
  });

  it("no lista nada si todavía no declaró la región", async () => {
    const { store, findMany } = marketDb(null);
    expect(await store.listMarket("u1")).toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
  });
});

const captainDb = (opts: { captainId?: string | null; request?: { userId: string } | null; alreadyMember?: boolean } = {}) => {
  const { captainId = "cap", request = { userId: "u9" }, alreadyMember = false } = opts;
  const requestUpdate = vi.fn(async () => ({}));
  const memberCreate = vi.fn(async () => ({}));
  const tx = {
    joinRequest: { findFirst: async () => request, update: requestUpdate },
    teamMember: { findFirst: async () => (alreadyMember ? { id: "m1" } : null), create: memberCreate },
  };
  const prisma = {
    team: { findUnique: async () => (captainId === null ? null : { captainId }) },
    joinRequest: {
      findMany: async () => [{ id: "j1", createdAt: new Date("2026-11-20"), user: { id: "u9", name: "Lucas" } }],
    },
    $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
  };
  return { store: createTeamStore(prisma as never), requestUpdate, memberCreate };
};

describe("listJoinRequests", () => {
  it("le muestra las pendientes al capitán", async () => {
    const { store } = captainDb();
    expect(await store.listJoinRequests("cap", "t1")).toEqual({
      ok: true,
      requests: [{ id: "j1", userId: "u9", name: "Lucas", createdAt: new Date("2026-11-20") }],
    });
  });

  it("no se las muestra a quien no es capitán", async () => {
    const { store } = captainDb();
    expect(await store.listJoinRequests("otro", "t1")).toEqual({ ok: false, error: "not_captain" });
  });

  it("avisa si el equipo no existe", async () => {
    const { store } = captainDb({ captainId: null });
    expect(await store.listJoinRequests("cap", "t1")).toEqual({ ok: false, error: "team_not_found" });
  });
});

describe("respondToJoinRequest", () => {
  it("al aceptar, marca la postulación y suma al jugador al plantel", async () => {
    const { store, requestUpdate, memberCreate } = captainDb();
    expect(await store.respondToJoinRequest("cap", "t1", "j1", "ACCEPTED")).toEqual({ ok: true });
    expect(requestUpdate).toHaveBeenCalledWith({
      where: { id: "j1" },
      data: expect.objectContaining({ status: "ACCEPTED", respondedById: "cap" }),
    });
    expect(memberCreate).toHaveBeenCalledWith({ data: { teamId: "t1", userId: "u9" } });
  });

  it("al rechazar, no suma al jugador", async () => {
    const { store, requestUpdate, memberCreate } = captainDb();
    expect(await store.respondToJoinRequest("cap", "t1", "j1", "REJECTED")).toEqual({ ok: true });
    expect(requestUpdate).toHaveBeenCalledWith({
      where: { id: "j1" },
      data: expect.objectContaining({ status: "REJECTED" }),
    });
    expect(memberCreate).not.toHaveBeenCalled();
  });

  it("no duplica al jugador si ya estaba en el plantel", async () => {
    const { store, memberCreate } = captainDb({ alreadyMember: true });
    await store.respondToJoinRequest("cap", "t1", "j1", "ACCEPTED");
    expect(memberCreate).not.toHaveBeenCalled();
  });

  it("solo responde el capitán", async () => {
    const { store, requestUpdate } = captainDb();
    expect(await store.respondToJoinRequest("otro", "t1", "j1", "ACCEPTED")).toEqual({ ok: false, error: "not_captain" });
    expect(requestUpdate).not.toHaveBeenCalled();
  });

  it("avisa si la postulación no existe o ya fue respondida", async () => {
    const { store, requestUpdate } = captainDb({ request: null });
    expect(await store.respondToJoinRequest("cap", "t1", "j1", "ACCEPTED")).toEqual({
      ok: false,
      error: "request_not_found",
    });
    expect(requestUpdate).not.toHaveBeenCalled();
  });
});

describe("findByInviteCode", () => {
  const dbFor = (team: object | null) => {
    const findUnique = vi.fn<(args: { where: { inviteCode: string } }) => Promise<object | null>>(async () => team);
    return { store: createTeamStore({ team: { findUnique } } as never), findUnique };
  };

  it("busca sin importar mayúsculas ni espacios y devuelve los datos públicos del equipo", async () => {
    const { store, findUnique } = dbFor({
      id: "t1",
      name: "Los Pibes",
      region: { name: "Zona Norte" },
      members: [{ id: "m1" }, { id: "m2" }],
    });
    expect(await store.findByInviteCode(" abcd2345 ")).toEqual({
      id: "t1",
      name: "Los Pibes",
      regionName: "Zona Norte",
      memberCount: 2,
    });
    expect(findUnique.mock.calls[0]![0].where).toEqual({ inviteCode: "ABCD2345" });
  });

  it("devuelve null si el código no existe", async () => {
    const { store } = dbFor(null);
    expect(await store.findByInviteCode("NOEXISTE")).toBeNull();
  });
});
