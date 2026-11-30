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
