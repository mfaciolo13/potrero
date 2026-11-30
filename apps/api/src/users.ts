import type { AuthUser } from "./auth.js";
import type { PrismaClient } from "./generated/prisma/client.js";
import type { TokenClaims } from "./tokens.js";

export type ChosenRole = "PLAYER" | "ORGANIZER";

export type ChooseRoleResult = { ok: true } | { ok: false; error: "role_already_chosen" | "region_required" };

export type SetRegionResult = { ok: true } | { ok: false; error: "invalid_region" };

export const NAME_MIN = 2;
export const NAME_MAX = 60;

export type UpdateNameResult = { ok: true; name: string } | { ok: false; error: "invalid_name" };

export interface UserStore {
  upsertFromClaims(claims: TokenClaims): Promise<AuthUser & { removed: boolean }>;
  acceptPolicies(userId: string, version: string, at?: Date): Promise<void>;
  chooseRole(userId: string, role: ChosenRole): Promise<ChooseRoleResult>;
  setRegion(userId: string, regionId: string): Promise<SetRegionResult>;
  updateName(userId: string, name: string): Promise<UpdateNameResult>;
}

export function displayName(claims: TokenClaims) {
  return claims.name?.trim() || claims.email?.split("@")[0] || "Usuario";
}

export function createUserStore(prisma: Pick<PrismaClient, "user" | "organizerRequest" | "region">): UserStore {
  return {
    async upsertFromClaims(claims) {
      const user = await prisma.user.upsert({
        where: { id: claims.id },
        create: { id: claims.id, name: displayName(claims) },
        update: {},
        select: {
          id: true,
          name: true,
          role: true,
          regionId: true,
          policiesVersion: true,
          removedAt: true,
          organizerRequests: { where: { status: "PENDING" }, select: { id: true }, take: 1 },
        },
      });
      return {
        id: user.id,
        name: user.name,
        role: user.role,
        policiesVersion: user.policiesVersion,
        regionId: user.regionId,
        organizerRequestPending: user.organizerRequests.length > 0,
        removed: user.removedAt !== null,
      };
    },
    async acceptPolicies(userId, version, at = new Date()) {
      await prisma.user.update({
        where: { id: userId },
        data: { policiesVersion: version, policiesAcceptedAt: at },
      });
    },
    async chooseRole(userId, role) {
      if (role === "PLAYER") {
        const { count } = await prisma.user.updateMany({ where: { id: userId, role: null }, data: { role: "PLAYER" } });
        return count === 1 ? { ok: true } : { ok: false, error: "role_already_chosen" };
      }

      const user = await prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { role: true, regionId: true },
      });
      if (user.role !== null) return { ok: false, error: "role_already_chosen" };
      if (!user.regionId) return { ok: false, error: "region_required" };

      const pending = await prisma.organizerRequest.findFirst({ where: { userId, status: "PENDING" }, select: { id: true } });
      if (!pending) {
        await prisma.organizerRequest.create({ data: { userId, regionId: user.regionId, description: "" } });
      }
      return { ok: true };
    },
    async setRegion(userId, regionId) {
      const region = await prisma.region.findFirst({ where: { id: regionId, active: true }, select: { id: true } });
      if (!region) return { ok: false, error: "invalid_region" };
      await prisma.user.update({ where: { id: userId }, data: { regionId } });
      return { ok: true };
    },
    async updateName(userId, rawName) {
      const name = rawName.trim();
      if (name.length < NAME_MIN || name.length > NAME_MAX) return { ok: false, error: "invalid_name" };
      await prisma.user.update({ where: { id: userId }, data: { name } });
      return { ok: true, name };
    },
  };
}
