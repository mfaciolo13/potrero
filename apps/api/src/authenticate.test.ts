import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWK } from "jose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { authenticate } from "./auth.js";
import { createTokenVerifier } from "./tokens.js";
import { displayName, type UserStore } from "./users.js";

const SUPABASE_URL = "https://abc.supabase.co";
const ISSUER = `${SUPABASE_URL}/auth/v1`;
let CURRENT_POLICIES_VERSION = "2026-11-12";
const USER_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

const { publicKey, privateKey } = await generateKeyPair("ES256");
const other = await generateKeyPair("ES256");
const jwk: JWK = { ...(await exportJWK(publicKey)), kid: "k1", alg: "ES256" };

const sign = (
  claims: Record<string, unknown> = {},
  { key = privateKey, issuer = ISSUER, audience = "authenticated", expires = "1h" } = {},
) =>
  new SignJWT({ email: "ana@example.com", ...claims })
    .setProtectedHeader({ alg: "ES256", kid: "k1" })
    .setSubject(USER_ID)
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(expires)
    .sign(key);

const rows = new Map<
  string,
  { role: "PLAYER" | null; removed: boolean; name: string; policiesVersion: string | null; regionId: string | null }
>();
const store: UserStore = {
  async upsertFromClaims(claims) {
    if (!rows.has(claims.id)) rows.set(claims.id, { role: null, removed: false, name: displayName(claims), policiesVersion: null, regionId: null });
    const row = rows.get(claims.id)!;
    return {
      id: claims.id,
      name: row.name,
      role: row.role,
      policiesVersion: row.policiesVersion,
      regionId: row.regionId,
      organizerRequestPending: false,
      removed: row.removed,
    };
  },
  async acceptPolicies(userId, version) {
    rows.get(userId)!.policiesVersion = version;
  },
  async updateName(userId, name) {
    const clean = name.trim();
    if (clean.length < 2) return { ok: false, error: "invalid_name" };
    rows.get(userId)!.name = clean;
    return { ok: true, name: clean };
  },
  async setRegion(userId, regionId) {
    if (regionId !== "valida") return { ok: false, error: "invalid_region" };
    rows.get(userId)!.regionId = regionId;
    return { ok: true };
  },
  async chooseRole(userId, role) {
    const row = rows.get(userId)!;
    if (row.role !== null) return { ok: false, error: "role_already_chosen" };
    if (role === "ORGANIZER") return { ok: false, error: "region_required" };
    row.role = role;
    return { ok: true };
  },
};

describe("authenticate", () => {
  let server: Server;
  let baseUrl = "";

  beforeAll(async () => {
    const verify = createTokenVerifier(SUPABASE_URL, createLocalJWKSet({ keys: [jwk] }));
    const app = createApp({
      authenticate: authenticate(verify, store),
      currentPoliciesVersion: async () => CURRENT_POLICIES_VERSION,
      acceptPolicies: (userId, version) => store.acceptPolicies(userId, version),
      chooseRole: (userId, role) => store.chooseRole(userId, role),
      setRegion: (userId, regionId) => store.setRegion(userId, regionId),
      updateName: (userId, name) => store.updateName(userId, name),
      createTeam: async (userId, name) =>
        name === "Los Pibes"
          ? { ok: true, team: { id: "t1", name, regionId: "valida", inviteCode: "ABCD2345" } }
          : { ok: false, error: "invalid_name" },
      listMyTeams: async () => [],
      createTournament: async (_userId, input) =>
        (input as { name?: string }).name === "Copa"
          ? {
              ok: true,
              tournament: {
                id: "to1",
                name: "Copa",
                format: "F7",
                legs: 1,
                status: "REGISTRATION",
                startDate: "2026-12-20",
                maxTeams: null,
                matchdayFee: 1,
                matchdayFine: 1,
                refereeFee: 1,
                refereeFeePayer: "TEAMS",
                teamCount: 0,
              },
            }
          : { ok: false, error: "invalid_tournament", field: "name" },
      listMyTournaments: async () => [],
      getManagedTournament: async (_userId, tournamentId) =>
        tournamentId === "mio" ? ({ id: "mio", teams: [], matchdays: [] } as never) : tournamentId === "ajeno" ? "not_organizer" : null,
      generateFixture: async (_userId, tournamentId) =>
        tournamentId === "mio"
          ? { ok: true, matchdays: 5, matches: 15, excluded: [] }
          : { ok: false, error: tournamentId === "ajeno" ? "not_organizer" : tournamentId === "hecho" ? "fixture_exists" : "tournament_not_found" },
      listOpenTournaments: async () => [
        { id: "to1", name: "Copa", format: "F7", legs: 1, startDate: "2026-12-20", maxTeams: 12, teamCount: 6, organizerName: "Marcelo" },
      ],
      getTournament: async (_userId, tournamentId) =>
        tournamentId === "to1"
          ? ({ id: "to1", name: "Copa", team: null } as never)
          : null,
      registerTeam: async (_userId, tournamentId, teamId) =>
        tournamentId !== "to1"
          ? { ok: false, error: "tournament_not_found" }
          : teamId === "ajeno"
            ? { ok: false, error: "not_captain" }
            : teamId === "otra-region"
              ? { ok: false, error: "wrong_region" }
              : { ok: true },
      listMarket: async () => [{ id: "t2", name: "Racing", memberCount: 3, requested: false }],
      requestToJoin: async (_userId, teamId) =>
        teamId === "t2" ? { ok: true } : { ok: false, error: teamId === "dup" ? "already_requested" : "team_not_found" },
      cancelJoinRequest: async (_userId, teamId) =>
        teamId === "t2" ? { ok: true } : { ok: false, error: "no_pending_request" },
      listJoinRequests: async (_userId, teamId) =>
        teamId === "mio"
          ? { ok: true, requests: [{ id: "j1", userId: "u9", name: "Lucas", createdAt: new Date("2026-11-20") }] }
          : { ok: false, error: teamId === "ajeno" ? "not_captain" : "team_not_found" },
      respondToJoinRequest: async (_userId, teamId, requestId, decision) =>
        teamId !== "mio"
          ? { ok: false, error: teamId === "ajeno" ? "not_captain" : "team_not_found" }
          : requestId === "j1" || decision === "REJECTED"
            ? { ok: true }
            : { ok: false, error: "request_not_found" },
    });
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => resolve());
    });
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const me = (token?: string) =>
    fetch(`${baseUrl}/me`, { headers: token ? { authorization: `Bearer ${token}` } : {} });

  it("rechaza una llamada sin token", async () => {
    expect((await me()).status).toBe(401);
  });

  it("rechaza un header que no es Bearer", async () => {
    const res = await fetch(`${baseUrl}/me`, { headers: { authorization: "Basic abc" } });
    expect(res.status).toBe(401);
  });

  it("rechaza un token que no es un JWT", async () => {
    expect((await me("basura")).status).toBe(401);
  });

  it("rechaza un token firmado con otra clave", async () => {
    expect((await me(await sign({}, { key: other.privateKey }))).status).toBe(401);
  });

  it("rechaza un token vencido", async () => {
    expect((await me(await sign({}, { expires: "-1m" }))).status).toBe(401);
  });

  it("rechaza un token de otro emisor", async () => {
    expect((await me(await sign({}, { issuer: "https://otro.supabase.co/auth/v1" }))).status).toBe(401);
  });

  it("rechaza un token con otra audiencia", async () => {
    expect((await me(await sign({}, { audience: "anon" }))).status).toBe(401);
  });

  it("acepta un token valido y crea el usuario sin rol", async () => {
    const res = await me(await sign());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: USER_ID, name: "ana", role: null, policiesVersion: null, policiesAccepted: false, currentPoliciesVersion: "2026-11-12", regionId: null, organizerRequestPending: false });
    expect(rows.get(USER_ID)?.name).toBe("ana");
  });

  it("devuelve el rol guardado del usuario", async () => {
    rows.get(USER_ID)!.role = "PLAYER";
    expect(await (await me(await sign())).json()).toEqual({
      id: USER_ID,
      name: "ana",
      role: "PLAYER",
      policiesVersion: null,
      policiesAccepted: false,
      currentPoliciesVersion: "2026-11-12",
      regionId: null,
      organizerRequestPending: false,
    });
  });

  const accept = (token: string, body: unknown) =>
    fetch(`${baseUrl}/me/accept-policies`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  it("exige token para aceptar las políticas", async () => {
    const res = await fetch(`${baseUrl}/me/accept-policies`, { method: "POST" });
    expect(res.status).toBe(401);
  });

  it("rechaza aceptar una versión que no es la vigente", async () => {
    const res = await accept(await sign(), { version: "2020-01-01" });
    expect(res.status).toBe(400);
    expect(rows.get(USER_ID)?.policiesVersion).toBeNull();
  });

  it("rechaza aceptar sin indicar la versión", async () => {
    expect((await accept(await sign(), {})).status).toBe(400);
  });

  it("registra la aceptación de la versión vigente", async () => {
    const res = await accept(await sign(), { version: CURRENT_POLICIES_VERSION });
    expect(res.status).toBe(200);
    expect(rows.get(USER_ID)?.policiesVersion).toBe(CURRENT_POLICIES_VERSION);
    const me = await (await fetch(`${baseUrl}/me`, { headers: { authorization: `Bearer ${await sign()}` } })).json();
    expect(me.policiesAccepted).toBe(true);
  });

  it("informa la versión vigente y deja de dar por aceptada una anterior cuando cambia", async () => {
    const token = await sign();
    const get = async () => (await fetch(`${baseUrl}/me`, { headers: { authorization: `Bearer ${token}` } })).json();
    expect((await get()).currentPoliciesVersion).toBe("2026-11-12");
    CURRENT_POLICIES_VERSION = "2026-12-01";
    const after = await get();
    expect(after.currentPoliciesVersion).toBe("2026-12-01");
    expect(after.policiesAccepted).toBe(false);
    expect((await accept(token, { version: "2026-11-12" })).status).toBe(400);
    expect((await accept(token, { version: "2026-12-01" })).status).toBe(200);
    expect(rows.get(USER_ID)?.policiesVersion).toBe("2026-12-01");
  });

  describe("POST /teams", () => {
    beforeEach(() => {
      rows.get(USER_ID)!.role = "PLAYER";
    });

    const post = (body: unknown, token?: string) =>
      fetch(`${baseUrl}/teams`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      });

    it("exige token", async () => {
      expect((await post({ name: "Los Pibes" })).status).toBe(401);
    });

    it("solo deja crear equipos a los jugadores", async () => {
      rows.get(USER_ID)!.role = null;
      expect((await post({ name: "Los Pibes" }, await sign())).status).toBe(403);
    });

    it("rechaza un pedido sin nombre válido", async () => {
      expect((await post({}, await sign())).status).toBe(400);
      expect((await post({ name: "x" }, await sign())).status).toBe(400);
    });

    it("crea el equipo y responde 201 con su código de invitación", async () => {
      const res = await post({ name: "Los Pibes" }, await sign());
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ id: "t1", name: "Los Pibes", regionId: "valida", inviteCode: "ABCD2345" });
    });

    it("lista los equipos del usuario", async () => {
      const res = await fetch(`${baseUrl}/me/teams`, { headers: { authorization: `Bearer ${await sign()}` } });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
    });
  });

  describe("postulaciones a equipos", () => {
    beforeEach(() => {
      rows.get(USER_ID)!.role = "PLAYER";
    });

    const call = async (method: string, path: string, token?: string) =>
      fetch(`${baseUrl}${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} });

    it("exigen token", async () => {
      expect((await call("GET", "/teams")).status).toBe(401);
      expect((await call("POST", "/teams/t2/join-requests")).status).toBe(401);
      expect((await call("DELETE", "/teams/t2/join-requests/mine")).status).toBe(401);
    });

    it("solo las usan los jugadores", async () => {
      rows.get(USER_ID)!.role = null;
      const token = await sign();
      expect((await call("GET", "/teams", token)).status).toBe(403);
      expect((await call("POST", "/teams/t2/join-requests", token)).status).toBe(403);
    });

    it("lista los equipos de la región", async () => {
      const res = await call("GET", "/teams", await sign());
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([{ id: "t2", name: "Racing", memberCount: 3, requested: false }]);
    });

    it("crea la postulación pendiente", async () => {
      const res = await call("POST", "/teams/t2/join-requests", await sign());
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ status: "PENDING" });
    });

    it("responde 404 si el equipo no existe y 409 si ya se postuló", async () => {
      const token = await sign();
      expect((await call("POST", "/teams/nada/join-requests", token)).status).toBe(404);
      const dup = await call("POST", "/teams/dup/join-requests", token);
      expect(dup.status).toBe(409);
      expect(await dup.json()).toEqual({ error: "already_requested" });
    });

    it("cancela la postulación y avisa si no había", async () => {
      const token = await sign();
      expect((await call("DELETE", "/teams/t2/join-requests/mine", token)).status).toBe(204);
      expect((await call("DELETE", "/teams/otro/join-requests/mine", token)).status).toBe(404);
    });
  });

  describe("respuesta a las postulaciones", () => {
    beforeEach(() => {
      rows.get(USER_ID)!.role = "PLAYER";
    });

    const call = async (method: string, path: string, token?: string) =>
      fetch(`${baseUrl}${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} });

    it("exigen token", async () => {
      expect((await call("GET", "/teams/mio/join-requests")).status).toBe(401);
      expect((await call("POST", "/teams/mio/join-requests/j1/accept")).status).toBe(401);
    });

    it("el capitán ve las postulaciones pendientes", async () => {
      const res = await call("GET", "/teams/mio/join-requests", await sign());
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([
        { id: "j1", userId: "u9", name: "Lucas", createdAt: "2026-11-20T00:00:00.000Z" },
      ]);
    });

    it("quien no es capitán recibe 403 y un equipo inexistente 404", async () => {
      const token = await sign();
      expect((await call("GET", "/teams/ajeno/join-requests", token)).status).toBe(403);
      expect((await call("POST", "/teams/ajeno/join-requests/j1/accept", token)).status).toBe(403);
      expect((await call("GET", "/teams/nada/join-requests", token)).status).toBe(404);
    });

    it("acepta y rechaza", async () => {
      const token = await sign();
      const accepted = await call("POST", "/teams/mio/join-requests/j1/accept", token);
      expect(accepted.status).toBe(200);
      expect(await accepted.json()).toEqual({ status: "ACCEPTED" });
      const rejected = await call("POST", "/teams/mio/join-requests/j2/reject", token);
      expect(await rejected.json()).toEqual({ status: "REJECTED" });
    });

    it("responde 404 si la postulación no existe", async () => {
      expect((await call("POST", "/teams/mio/join-requests/otra/accept", await sign())).status).toBe(404);
    });
  });

  describe("PATCH /me", () => {
    const patch = (body: unknown, token?: string) =>
      fetch(`${baseUrl}/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      });

    it("exige token", async () => {
      expect((await patch({ name: "Ana" })).status).toBe(401);
    });

    it("rechaza un nombre que no es texto o es demasiado corto", async () => {
      expect((await patch({}, await sign())).status).toBe(400);
      const res = await patch({ name: " a " }, await sign());
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_name" });
    });

    it("guarda el nombre sin espacios sobrantes", async () => {
      const res = await patch({ name: "  Ana Pérez " }, await sign());
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ name: "Ana Pérez" });
      expect(rows.get(USER_ID)?.name).toBe("Ana Pérez");
      rows.get(USER_ID)!.name = "ana";
    });
  });

  describe("torneos", () => {
    beforeEach(() => {
      rows.get(USER_ID)!.role = "ORGANIZER" as never;
    });

    const call = (method: string, path: string, token?: string, body?: unknown) =>
      fetch(`${baseUrl}${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });

    it("exigen token", async () => {
      expect((await call("POST", "/tournaments", undefined, { name: "Copa" })).status).toBe(401);
      expect((await call("GET", "/tournaments/mine")).status).toBe(401);
    });

    it("solo los organizadores crean y listan torneos", async () => {
      for (const role of ["PLAYER", null]) {
        rows.get(USER_ID)!.role = role as never;
        const token = await sign();
        expect((await call("POST", "/tournaments", token, { name: "Copa" })).status).toBe(403);
        expect((await call("GET", "/tournaments/mine", token)).status).toBe(403);
      }
    });

    it("crea el torneo y responde 201", async () => {
      const res = await call("POST", "/tournaments", await sign(), { name: "Copa" });
      expect(res.status).toBe(201);
      expect((await res.json()).id).toBe("to1");
    });

    it("responde 400 con el campo inválido", async () => {
      const res = await call("POST", "/tournaments", await sign(), { name: "x" });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_tournament", field: "name" });
    });

    it("lista los torneos del organizador", async () => {
      const res = await call("GET", "/tournaments/mine", await sign());
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
    });
  });

  describe("inscripción a torneos", () => {
    beforeEach(() => {
      rows.get(USER_ID)!.role = "PLAYER";
    });

    const call = (method: string, path: string, token?: string, body?: unknown) =>
      fetch(`${baseUrl}${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });

    it("exigen token", async () => {
      expect((await call("GET", "/tournaments/open")).status).toBe(401);
      expect((await call("GET", "/tournaments/to1")).status).toBe(401);
      expect((await call("POST", "/tournaments/to1/registrations", undefined, { teamId: "t1" })).status).toBe(401);
    });

    it("solo los jugadores las usan", async () => {
      rows.get(USER_ID)!.role = "ORGANIZER" as never;
      const token = await sign();
      expect((await call("GET", "/tournaments/open", token)).status).toBe(403);
      expect((await call("GET", "/tournaments/to1", token)).status).toBe(403);
      expect((await call("POST", "/tournaments/to1/registrations", token, { teamId: "t1" })).status).toBe(403);
    });

    it("lista los torneos abiertos sin confundirlos con un id", async () => {
      const res = await call("GET", "/tournaments/open", await sign());
      expect(res.status).toBe(200);
      expect((await res.json())[0].name).toBe("Copa");
    });

    it("trae el detalle y responde 404 si no existe", async () => {
      const token = await sign();
      expect((await call("GET", "/tournaments/to1", token)).status).toBe(200);
      const missing = await call("GET", "/tournaments/nada", token);
      expect(missing.status).toBe(404);
      expect(await missing.json()).toEqual({ error: "tournament_not_found" });
    });

    it("inscribe al equipo y responde 201", async () => {
      const res = await call("POST", "/tournaments/to1/registrations", await sign(), { teamId: "t1" });
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ status: "ACTIVE" });
    });

    it("pide el equipo en el cuerpo", async () => {
      const res = await call("POST", "/tournaments/to1/registrations", await sign(), {});
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_team" });
    });

    it("responde 404, 403 o 409 según el motivo", async () => {
      const token = await sign();
      expect((await call("POST", "/tournaments/nada/registrations", token, { teamId: "t1" })).status).toBe(404);
      expect((await call("POST", "/tournaments/to1/registrations", token, { teamId: "ajeno" })).status).toBe(403);
      const wrong = await call("POST", "/tournaments/to1/registrations", token, { teamId: "otra-region" });
      expect(wrong.status).toBe(409);
      expect(await wrong.json()).toEqual({ error: "wrong_region" });
    });
  });

  describe("fixture del torneo", () => {
    beforeEach(() => {
      rows.get(USER_ID)!.role = "ORGANIZER" as never;
    });

    const call = (method: string, path: string, token?: string) =>
      fetch(`${baseUrl}${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} });

    it("exigen token y rol de organizador", async () => {
      expect((await call("GET", "/tournaments/mio/manage")).status).toBe(401);
      expect((await call("POST", "/tournaments/mio/fixture")).status).toBe(401);
      rows.get(USER_ID)!.role = "PLAYER";
      const token = await sign();
      expect((await call("GET", "/tournaments/mio/manage", token)).status).toBe(403);
      expect((await call("POST", "/tournaments/mio/fixture", token)).status).toBe(403);
    });

    it("trae el torneo del organizador, o 404 y 403 si no existe o es de otro", async () => {
      const token = await sign();
      expect((await call("GET", "/tournaments/mio/manage", token)).status).toBe(200);
      expect((await call("GET", "/tournaments/nada/manage", token)).status).toBe(404);
      expect((await call("GET", "/tournaments/ajeno/manage", token)).status).toBe(403);
    });

    it("genera el fixture y responde 201", async () => {
      const res = await call("POST", "/tournaments/mio/fixture", await sign());
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ matchdays: 5, matches: 15, excluded: [] });
    });

    it("responde 404, 403 o 409 según el motivo", async () => {
      const token = await sign();
      expect((await call("POST", "/tournaments/nada/fixture", token)).status).toBe(404);
      expect((await call("POST", "/tournaments/ajeno/fixture", token)).status).toBe(403);
      const done = await call("POST", "/tournaments/hecho/fixture", token);
      expect(done.status).toBe(409);
      expect(await done.json()).toEqual({ error: "fixture_exists" });
    });
  });

  describe("PUT /me/region", () => {
    const put = (body: unknown, token?: string) =>
      fetch(`${baseUrl}/me/region`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      });

    it("exige token", async () => {
      expect((await put({ regionId: "valida" })).status).toBe(401);
    });

    it("rechaza un pedido sin región", async () => {
      expect((await put({}, await sign())).status).toBe(400);
    });

    it("rechaza una región que no está en el catálogo", async () => {
      const res = await put({ regionId: "otra" }, await sign());
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "invalid_region" });
    });

    it("guarda la región elegida", async () => {
      const token = await sign();
      expect((await put({ regionId: "valida" }, token)).status).toBe(200);
      expect(rows.get(USER_ID)?.regionId).toBe("valida");
      rows.get(USER_ID)!.regionId = null;
    });
  });

  describe("POST /me/role", () => {
    beforeEach(() => {
      rows.get(USER_ID)!.role = null;
    });

    const choose = async (body: unknown, token?: string) =>
      fetch(`${baseUrl}/me/role`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      });

    it("exige token", async () => {
      expect((await choose({ role: "PLAYER" })).status).toBe(401);
    });

    it("rechaza un rol que el cliente no puede elegir", async () => {
      const token = await sign();
      for (const role of ["ADMIN", "REFEREE", "", undefined]) {
        expect((await choose({ role }, token)).status).toBe(400);
      }
      expect(rows.get(USER_ID)?.role).toBeNull();
    });

    it("avisa si falta la región para pedir ser organizador", async () => {
      const res = await choose({ role: "ORGANIZER" }, await sign());
      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: "region_required" });
    });

    it("guarda el rol de jugador y no deja volver a elegir", async () => {
      const token = await sign();
      expect((await choose({ role: "PLAYER" }, token)).status).toBe(200);
      expect(rows.get(USER_ID)?.role).toBe("PLAYER");
      const again = await choose({ role: "PLAYER" }, token);
      expect(again.status).toBe(409);
      expect(await again.json()).toEqual({ error: "role_already_chosen" });
    });
  });

  it("rechaza con 403 a un usuario dado de baja", async () => {
    rows.get(USER_ID)!.removed = true;
    expect((await me(await sign())).status).toBe(403);
  });
});

describe("displayName", () => {
  it("prefiere el nombre del token", () => {
    expect(displayName({ id: "1", name: " Ana Perez ", email: "a@b.com" })).toBe("Ana Perez");
  });

  it("usa la parte local del mail si no hay nombre", () => {
    expect(displayName({ id: "1", email: "ana@example.com" })).toBe("ana");
  });

  it("cae a Usuario si no hay nada", () => {
    expect(displayName({ id: "1" })).toBe("Usuario");
  });
});
