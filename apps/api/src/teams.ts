import { randomInt } from "node:crypto";
import type { PrismaClient } from "./generated/prisma/client.js";

export const TEAM_NAME_MIN = 2;
export const TEAM_NAME_MAX = 40;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const CODE_ATTEMPTS = 5;

export type CreateTeamResult =
  | { ok: true; team: { id: string; name: string; regionId: string; inviteCode: string } }
  | { ok: false; error: "invalid_name" | "region_required" };

export interface MyTeam {
  id: string;
  name: string;
  regionName: string;
  captainId: string;
  inviteCode: string;
  members: { userId: string; name: string }[];
}

export interface MarketTeam {
  id: string;
  name: string;
  memberCount: number;
  requested: boolean;
}

export type JoinRequestResult =
  | { ok: true }
  | { ok: false; error: "team_not_found" | "already_member" | "already_requested" | "conflicting_tournament" };

export type CancelJoinRequestResult = { ok: true } | { ok: false; error: "no_pending_request" };

export interface PendingJoinRequest {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
}

export type ListJoinRequestsResult =
  | { ok: true; requests: PendingJoinRequest[] }
  | { ok: false; error: "team_not_found" | "not_captain" };

export type RespondJoinRequestResult =
  | { ok: true }
  | { ok: false; error: "team_not_found" | "not_captain" | "request_not_found" };

export type JoinRequestDecision = "ACCEPTED" | "REJECTED";

export interface TeamPreview {
  id: string;
  name: string;
  regionName: string;
  memberCount: number;
}

export interface TeamStore {
  createTeam(userId: string, name: string): Promise<CreateTeamResult>;
  listMyTeams(userId: string): Promise<MyTeam[]>;
  findByInviteCode(code: string): Promise<TeamPreview | null>;
  listMarket(userId: string): Promise<MarketTeam[]>;
  requestToJoin(userId: string, teamId: string): Promise<JoinRequestResult>;
  cancelJoinRequest(userId: string, teamId: string): Promise<CancelJoinRequestResult>;
  listJoinRequests(userId: string, teamId: string): Promise<ListJoinRequestsResult>;
  respondToJoinRequest(
    userId: string,
    teamId: string,
    requestId: string,
    decision: JoinRequestDecision,
  ): Promise<RespondJoinRequestResult>;
}

export const generateInviteCode = () =>
  Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

async function captainCheck(prisma: Pick<PrismaClient, "team">, userId: string, teamId: string) {
  const team = await prisma.team.findUnique({ where: { id: teamId }, select: { captainId: true } });
  if (!team) return "team_not_found" as const;
  return team.captainId === userId ? null : ("not_captain" as const);
}

export function createTeamStore(prisma: Pick<PrismaClient, "user" | "team" | "teamMember" | "joinRequest" | "registeredPlayer" | "$transaction">): TeamStore {
  return {
    async createTeam(userId, rawName) {
      const name = rawName.trim();
      if (name.length < TEAM_NAME_MIN || name.length > TEAM_NAME_MAX) return { ok: false, error: "invalid_name" };

      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { regionId: true } });
      if (!user.regionId) return { ok: false, error: "region_required" };

      for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
        try {
          const team = await prisma.team.create({
            data: {
              name,
              regionId: user.regionId,
              captainId: userId,
              inviteCode: generateInviteCode(),
              members: { create: { userId } },
            },
            select: { id: true, name: true, regionId: true, inviteCode: true },
          });
          return { ok: true, team };
        } catch (error) {
          if (!isUniqueViolation(error)) throw error;
        }
      }
      throw new Error("No se pudo generar un código de invitación único");
    },

    async findByInviteCode(code) {
      const team = await prisma.team.findUnique({
        where: { inviteCode: code.trim().toUpperCase() },
        select: {
          id: true,
          name: true,
          region: { select: { name: true } },
          members: { where: { leftAt: null }, select: { id: true } },
        },
      });
      if (!team) return null;
      return { id: team.id, name: team.name, regionName: team.region.name, memberCount: team.members.length };
    },

    async listMyTeams(userId) {
      const teams = await prisma.team.findMany({
        where: { members: { some: { userId, leftAt: null } } },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          captainId: true,
          inviteCode: true,
          region: { select: { name: true } },
          members: {
            where: { leftAt: null },
            orderBy: { joinedAt: "asc" },
            select: { user: { select: { id: true, name: true } } },
          },
        },
      });
      return teams.map((team) => ({
        id: team.id,
        name: team.name,
        regionName: team.region.name,
        captainId: team.captainId,
        inviteCode: team.inviteCode,
        members: team.members.map((m) => ({ userId: m.user.id, name: m.user.name })),
      }));
    },

    async listMarket(userId) {
      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { regionId: true } });
      if (!user.regionId) return [];

      const teams = await prisma.team.findMany({
        where: { regionId: user.regionId, NOT: { members: { some: { userId, leftAt: null } } } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          members: { where: { leftAt: null }, select: { id: true } },
          joinRequests: { where: { userId, status: "PENDING" }, select: { id: true }, take: 1 },
        },
      });
      return teams.map((team) => ({
        id: team.id,
        name: team.name,
        memberCount: team.members.length,
        requested: team.joinRequests.length > 0,
      }));
    },

    async requestToJoin(userId, teamId) {
      const team = await prisma.team.findUnique({
        where: { id: teamId },
        select: {
          members: { where: { userId, leftAt: null }, select: { id: true }, take: 1 },
          joinRequests: { where: { userId, status: "PENDING" }, select: { id: true }, take: 1 },
        },
      });
      if (!team) return { ok: false, error: "team_not_found" };
      if (team.members.length > 0) return { ok: false, error: "already_member" };
      if (team.joinRequests.length > 0) return { ok: false, error: "already_requested" };

      const conflict = await prisma.registeredPlayer.findFirst({
        where: { userId, tournament: { registrations: { some: { teamId, status: "ACTIVE" } } } },
        select: { id: true },
      });
      if (conflict) return { ok: false, error: "conflicting_tournament" };

      try {
        await prisma.joinRequest.create({ data: { teamId, userId } });
      } catch (error) {
        if (isUniqueViolation(error)) return { ok: false, error: "already_requested" };
        throw error;
      }
      return { ok: true };
    },

    async cancelJoinRequest(userId, teamId) {
      const { count } = await prisma.joinRequest.updateMany({
        where: { teamId, userId, status: "PENDING" },
        data: { status: "CANCELLED" },
      });
      return count > 0 ? { ok: true } : { ok: false, error: "no_pending_request" };
    },

    async listJoinRequests(userId, teamId) {
      const denied = await captainCheck(prisma, userId, teamId);
      if (denied) return { ok: false, error: denied };

      const rows = await prisma.joinRequest.findMany({
        where: { teamId, status: "PENDING" },
        orderBy: { createdAt: "asc" },
        select: { id: true, createdAt: true, user: { select: { id: true, name: true } } },
      });
      return {
        ok: true,
        requests: rows.map((row) => ({ id: row.id, userId: row.user.id, name: row.user.name, createdAt: row.createdAt })),
      };
    },

    async respondToJoinRequest(userId, teamId, requestId, decision) {
      const denied = await captainCheck(prisma, userId, teamId);
      if (denied) return { ok: false, error: denied };

      return prisma.$transaction(async (tx) => {
        const request = await tx.joinRequest.findFirst({
          where: { id: requestId, teamId, status: "PENDING" },
          select: { userId: true },
        });
        if (!request) return { ok: false, error: "request_not_found" } as const;

        await tx.joinRequest.update({
          where: { id: requestId },
          data: { status: decision, respondedById: userId, respondedAt: new Date() },
        });

        if (decision === "ACCEPTED") {
          const member = await tx.teamMember.findFirst({ where: { teamId, userId: request.userId, leftAt: null } });
          if (!member) await tx.teamMember.create({ data: { teamId, userId: request.userId } });
        }
        return { ok: true } as const;
      });
    },
  };
}
