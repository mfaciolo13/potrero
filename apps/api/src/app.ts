import { hasAcceptedPolicies } from "@potrero/domain";
import cors from "cors";
import express, { type RequestHandler } from "express";
import { requireRole } from "./auth.js";
import type { GenerateFixtureResult, ManagedTournament } from "./fixtures.js";
import type {
  CreateTournamentResult,
  OpenTournament,
  RegisterTeamResult,
  TournamentDetail,
  TournamentSummary,
} from "./tournaments.js";
import type {
  CancelJoinRequestResult,
  CreateTeamResult,
  JoinRequestDecision,
  JoinRequestResult,
  ListJoinRequestsResult,
  MarketTeam,
  MyTeam,
  TeamPreview,
  RespondJoinRequestResult,
} from "./teams.js";
import type { ChooseRoleResult, ChosenRole, SetRegionResult, UpdateNameResult } from "./users.js";
import type { CurrentPoliciesVersion, GetCurrentPolicies } from "./policies.js";

export interface RegionItem {
  id: string;
  name: string;
}

export interface AppDeps {
  /** Valida el token y carga req.user. Si no se pasa, /me no existe. */
  authenticate?: RequestHandler;
  /** Lee la versión vigente de las políticas. Si no se pasa, /me y /me/accept-policies no existen. */
  currentPoliciesVersion?: CurrentPoliciesVersion;
  /** Lista las regiones activas del catálogo. Si no se pasa, /regions no existe. */
  listRegions?: () => Promise<RegionItem[]>;
  /** Lee la versión vigente de las políticas con su texto. Si no se pasa, /policies/current no existe. */
  currentPolicies?: GetCurrentPolicies;
  /** Crea un equipo con el usuario como capitán. Si no se pasa, POST /teams no existe. */
  createTeam?: (userId: string, name: string) => Promise<CreateTeamResult>;
  /** Lista los equipos del usuario. Si no se pasa, GET /me/teams no existe. */
  listMyTeams?: (userId: string) => Promise<MyTeam[]>;
  /** Lista los equipos de la región del usuario a los que puede postularse. Si no se pasa, GET /teams no existe. */
  listMarket?: (userId: string) => Promise<MarketTeam[]>;
  /** Postula al usuario a un equipo. Si no se pasa, POST /teams/:id/join-requests no existe. */
  requestToJoin?: (userId: string, teamId: string) => Promise<JoinRequestResult>;
  /** Cancela la postulación pendiente del usuario. Si no se pasa, DELETE /teams/:id/join-requests/mine no existe. */
  cancelJoinRequest?: (userId: string, teamId: string) => Promise<CancelJoinRequestResult>;
  /** Lista las postulaciones pendientes de un equipo, solo para su capitán. */
  listJoinRequests?: (userId: string, teamId: string) => Promise<ListJoinRequestsResult>;
  /** Acepta o rechaza una postulación, solo para el capitán del equipo. */
  respondToJoinRequest?: (
    userId: string,
    teamId: string,
    requestId: string,
    decision: JoinRequestDecision,
  ) => Promise<RespondJoinRequestResult>;
  /** Cambia el nombre del usuario. Si no se pasa, PATCH /me no existe. */
  updateName?: (userId: string, name: string) => Promise<UpdateNameResult>;
  /** Busca un equipo por su código de invitación, sin pedir sesión. Si no se pasa, /teams/by-code/:code no existe. */
  findTeamByCode?: (code: string) => Promise<TeamPreview | null>;
  /** Crea un torneo del organizador en su región. Si no se pasa, POST /tournaments no existe. */
  createTournament?: (userId: string, input: unknown) => Promise<CreateTournamentResult>;
  /** Lista los torneos del organizador. Si no se pasa, GET /tournaments/mine no existe. */
  listMyTournaments?: (userId: string) => Promise<TournamentSummary[]>;
  /** Lista los torneos con inscripción abierta en la región del usuario. Si no se pasa, GET /tournaments/open no existe. */
  listOpenTournaments?: (userId: string) => Promise<OpenTournament[]>;
  /** Trae un torneo con el equipo que el usuario capitanea en su región. Si no se pasa, GET /tournaments/:id no existe. */
  getTournament?: (userId: string, tournamentId: string) => Promise<TournamentDetail | null>;
  /** Inscribe un equipo en un torneo, solo para su capitán. Si no se pasa, POST /tournaments/:id/registrations no existe. */
  registerTeam?: (userId: string, tournamentId: string, teamId: string) => Promise<RegisterTeamResult>;
  /** Trae un torneo del organizador con equipos y fixture. Si no se pasa, GET /tournaments/:id/manage no existe. */
  getManagedTournament?: (userId: string, tournamentId: string) => Promise<ManagedTournament | "not_organizer" | null>;
  /** Genera el fixture de liga del torneo. Si no se pasa, POST /tournaments/:id/fixture no existe. */
  generateFixture?: (userId: string, tournamentId: string) => Promise<GenerateFixtureResult>;
  /** Guarda la región del usuario. Si no se pasa, /me/region no existe. */
  setRegion?: (userId: string, regionId: string) => Promise<SetRegionResult>;
  /** Guarda el rol que elige el usuario. Si no se pasa, /me/role no existe. */
  chooseRole?: (userId: string, role: ChosenRole) => Promise<ChooseRoleResult>;
  /** Guarda que el usuario aceptó las políticas. Si no se pasa, /me/accept-policies no existe. */
  acceptPolicies?: (userId: string, version: string) => Promise<void>;
  /** Origenes web que pueden llamar a la API. Vacio: no se permite ningun origen. */
  corsOrigins?: string[];
  /** Verifica que la base de datos responde. Si no se pasa, /health/db no existe. */
  pingDb?: () => Promise<void>;
}

export function createApp({
  pingDb,
  authenticate,
  currentPoliciesVersion,
  currentPolicies,
  listRegions,
  findTeamByCode,
  acceptPolicies,
  chooseRole,
  setRegion,
  updateName,
  createTournament,
  listMyTournaments,
  listOpenTournaments,
  getTournament,
  registerTeam,
  getManagedTournament,
  generateFixture,
  createTeam,
  listMyTeams,
  listMarket,
  requestToJoin,
  cancelJoinRequest,
  listJoinRequests,
  respondToJoinRequest,
  corsOrigins = [],
}: AppDeps = {}) {
  const app = express();

  app.use(cors({ origin: corsOrigins, allowedHeaders: ["Authorization", "Content-Type"] }));
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  if (pingDb) {
    app.get("/health/db", async (_req, res) => {
      try {
        await pingDb();
        res.status(200).json({ status: "ok", db: "ok" });
      } catch {
        res.status(503).json({ status: "error", db: "unreachable" });
      }
    });
  }

  if (listRegions) {
    app.get("/regions", async (_req, res, next) => {
      try {
        res.status(200).json(await listRegions());
      } catch (error) {
        next(error);
      }
    });
  }

  if (findTeamByCode) {
    app.get("/teams/by-code/:code", async (req, res, next) => {
      try {
        const team = await findTeamByCode(String(req.params.code));
        if (!team) {
          res.status(404).json({ error: "team_not_found" });
          return;
        }
        res.status(200).json(team);
      } catch (error) {
        next(error);
      }
    });
  }

  if (currentPolicies) {
    app.get("/policies/current", async (_req, res, next) => {
      try {
        res.status(200).json(await currentPolicies());
      } catch (error) {
        next(error);
      }
    });
  }

  if (authenticate && currentPoliciesVersion) {
    app.get("/me", authenticate, async (req, res, next) => {
      try {
        const user = req.user!;
        const current = await currentPoliciesVersion();
        res.status(200).json({
          ...user,
          policiesAccepted: hasAcceptedPolicies(user.policiesVersion, current),
          currentPoliciesVersion: current,
        });
      } catch (error) {
        next(error);
      }
    });

    if (listMyTeams) {
      app.get("/me/teams", authenticate, async (req, res, next) => {
        try {
          res.status(200).json(await listMyTeams(req.user!.id));
        } catch (error) {
          next(error);
        }
      });
    }

    if (createTeam) {
      app.post("/teams", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        const name = req.body?.name;
        if (typeof name !== "string") {
          res.status(400).json({ error: "invalid_name" });
          return;
        }
        try {
          const result = await createTeam(req.user!.id, name);
          if (!result.ok) {
            res.status(result.error === "invalid_name" ? 400 : 409).json({ error: result.error });
            return;
          }
          res.status(201).json(result.team);
        } catch (error) {
          next(error);
        }
      });
    }

    if (listMarket) {
      app.get("/teams", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        try {
          res.status(200).json(await listMarket(req.user!.id));
        } catch (error) {
          next(error);
        }
      });
    }

    if (requestToJoin) {
      app.post("/teams/:teamId/join-requests", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        try {
          const result = await requestToJoin(req.user!.id, String(req.params.teamId));
          if (!result.ok) {
            res.status(result.error === "team_not_found" ? 404 : 409).json({ error: result.error });
            return;
          }
          res.status(201).json({ status: "PENDING" });
        } catch (error) {
          next(error);
        }
      });
    }

    if (cancelJoinRequest) {
      app.delete("/teams/:teamId/join-requests/mine", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        try {
          const result = await cancelJoinRequest(req.user!.id, String(req.params.teamId));
          if (!result.ok) {
            res.status(404).json({ error: result.error });
            return;
          }
          res.status(204).end();
        } catch (error) {
          next(error);
        }
      });
    }

    if (listJoinRequests) {
      app.get("/teams/:teamId/join-requests", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        try {
          const result = await listJoinRequests(req.user!.id, String(req.params.teamId));
          if (!result.ok) {
            res.status(result.error === "not_captain" ? 403 : 404).json({ error: result.error });
            return;
          }
          res.status(200).json(result.requests);
        } catch (error) {
          next(error);
        }
      });
    }

    if (respondToJoinRequest) {
      const decisions = { accept: "ACCEPTED", reject: "REJECTED" } as const;
      for (const [action, decision] of Object.entries(decisions)) {
        app.post(
          `/teams/:teamId/join-requests/:requestId/${action}`,
          authenticate,
          requireRole("PLAYER"),
          async (req, res, next) => {
            try {
              const result = await respondToJoinRequest(
                req.user!.id,
                String(req.params.teamId),
                String(req.params.requestId),
                decision,
              );
              if (!result.ok) {
                res.status(result.error === "not_captain" ? 403 : 404).json({ error: result.error });
                return;
              }
              res.status(200).json({ status: decision });
            } catch (error) {
              next(error);
            }
          },
        );
      }
    }

    if (listMyTournaments) {
      app.get("/tournaments/mine", authenticate, requireRole("ORGANIZER"), async (req, res, next) => {
        try {
          res.status(200).json(await listMyTournaments(req.user!.id));
        } catch (error) {
          next(error);
        }
      });
    }

    if (listOpenTournaments) {
      app.get("/tournaments/open", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        try {
          res.status(200).json(await listOpenTournaments(req.user!.id));
        } catch (error) {
          next(error);
        }
      });
    }

    if (getTournament) {
      app.get("/tournaments/:tournamentId", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        try {
          const tournament = await getTournament(req.user!.id, String(req.params.tournamentId));
          if (!tournament) {
            res.status(404).json({ error: "tournament_not_found" });
            return;
          }
          res.status(200).json(tournament);
        } catch (error) {
          next(error);
        }
      });
    }

    if (registerTeam) {
      app.post("/tournaments/:tournamentId/registrations", authenticate, requireRole("PLAYER"), async (req, res, next) => {
        const teamId = req.body?.teamId;
        if (typeof teamId !== "string") {
          res.status(400).json({ error: "invalid_team" });
          return;
        }
        try {
          const result = await registerTeam(req.user!.id, String(req.params.tournamentId), teamId);
          if (!result.ok) {
            const status =
              result.error === "tournament_not_found" || result.error === "team_not_found"
                ? 404
                : result.error === "not_captain"
                  ? 403
                  : 409;
            res.status(status).json({ error: result.error });
            return;
          }
          res.status(201).json({ status: "ACTIVE" });
        } catch (error) {
          next(error);
        }
      });
    }

    if (getManagedTournament) {
      app.get("/tournaments/:tournamentId/manage", authenticate, requireRole("ORGANIZER"), async (req, res, next) => {
        try {
          const tournament = await getManagedTournament(req.user!.id, String(req.params.tournamentId));
          if (tournament === null) {
            res.status(404).json({ error: "tournament_not_found" });
            return;
          }
          if (tournament === "not_organizer") {
            res.status(403).json({ error: "not_organizer" });
            return;
          }
          res.status(200).json(tournament);
        } catch (error) {
          next(error);
        }
      });
    }

    if (generateFixture) {
      app.post("/tournaments/:tournamentId/fixture", authenticate, requireRole("ORGANIZER"), async (req, res, next) => {
        try {
          const result = await generateFixture(req.user!.id, String(req.params.tournamentId));
          if (!result.ok) {
            const status = result.error === "tournament_not_found" ? 404 : result.error === "not_organizer" ? 403 : 409;
            res.status(status).json({ error: result.error });
            return;
          }
          res.status(201).json({ matchdays: result.matchdays, matches: result.matches, excluded: result.excluded });
        } catch (error) {
          next(error);
        }
      });
    }

    if (createTournament) {
      app.post("/tournaments", authenticate, requireRole("ORGANIZER"), async (req, res, next) => {
        try {
          const result = await createTournament(req.user!.id, req.body);
          if (!result.ok) {
            const body = result.error === "invalid_tournament" ? { error: result.error, field: result.field } : { error: result.error };
            res.status(result.error === "invalid_tournament" ? 400 : 409).json(body);
            return;
          }
          res.status(201).json(result.tournament);
        } catch (error) {
          next(error);
        }
      });
    }

    if (updateName) {
      app.patch("/me", authenticate, async (req, res, next) => {
        const name = req.body?.name;
        if (typeof name !== "string") {
          res.status(400).json({ error: "invalid_name" });
          return;
        }
        try {
          const result = await updateName(req.user!.id, name);
          if (!result.ok) {
            res.status(400).json({ error: result.error });
            return;
          }
          res.status(200).json({ name: result.name });
        } catch (error) {
          next(error);
        }
      });
    }

    if (setRegion) {
      app.put("/me/region", authenticate, async (req, res, next) => {
        const regionId = req.body?.regionId;
        if (typeof regionId !== "string" || regionId === "") {
          res.status(400).json({ error: "invalid_region" });
          return;
        }
        try {
          const result = await setRegion(req.user!.id, regionId);
          if (!result.ok) {
            res.status(400).json({ error: result.error });
            return;
          }
          res.status(200).json({ regionId });
        } catch (error) {
          next(error);
        }
      });
    }

    if (chooseRole) {
      app.post("/me/role", authenticate, async (req, res, next) => {
        const role = req.body?.role;
        if (role !== "PLAYER" && role !== "ORGANIZER") {
          res.status(400).json({ error: "invalid_role" });
          return;
        }
        try {
          const result = await chooseRole(req.user!.id, role);
          if (!result.ok) {
            res.status(409).json({ error: result.error });
            return;
          }
          res.status(200).json({ role });
        } catch (error) {
          next(error);
        }
      });
    }

    if (acceptPolicies) {
      app.post("/me/accept-policies", authenticate, async (req, res, next) => {
        try {
          const current = await currentPoliciesVersion();
          if (req.body?.version !== current) {
            res.status(400).json({ error: "outdated_policies_version", current });
            return;
          }
          await acceptPolicies(req.user!.id, current);
          res.status(200).json({ policiesVersion: current, policiesAccepted: true });
        } catch (error) {
          next(error);
        }
      });
    }
  }

  return app;
}
