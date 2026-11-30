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

export interface TeamStore {
  createTeam(userId: string, name: string): Promise<CreateTeamResult>;
  listMyTeams(userId: string): Promise<MyTeam[]>;
}

export const generateInviteCode = () =>
  Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

export function createTeamStore(prisma: Pick<PrismaClient, "user" | "team">): TeamStore {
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
  };
}
