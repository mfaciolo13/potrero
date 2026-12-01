import { addDays, matchdayCount, MIN_PLAYERS } from "@potrero/domain";
import { z } from "zod";
import type { PrismaClient } from "./generated/prisma/client.js";

const money = z.number().min(0).max(99_999_999).multipleOf(0.01);

export const tournamentInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  format: z.enum(["F5", "F7"]),
  legs: z.union([z.literal(1), z.literal(2)]),
  maxTeams: z.number().int().min(2).max(64).optional(),
  startDate: z.iso.date(),
  matchdayFee: money,
  matchdayFine: money,
  refereeFee: money,
  refereeFeePayer: z.enum(["ORGANIZER", "TEAMS"]),
});

export type TournamentInput = z.infer<typeof tournamentInputSchema>;

export interface TournamentSummary {
  id: string;
  name: string;
  format: "F5" | "F7";
  legs: number;
  status: string;
  startDate: string;
  maxTeams: number | null;
  matchdayFee: number;
  matchdayFine: number;
  refereeFee: number;
  refereeFeePayer: "ORGANIZER" | "TEAMS";
  teamCount: number;
}

export type CreateTournamentResult =
  | { ok: true; tournament: TournamentSummary }
  | { ok: false; error: "invalid_tournament"; field: string }
  | { ok: false; error: "region_required" };

export interface OpenTournament {
  id: string;
  name: string;
  format: "F5" | "F7";
  legs: number;
  startDate: string;
  maxTeams: number | null;
  teamCount: number;
  organizerName: string;
}

export interface TournamentDetail extends TournamentSummary {
  regionName: string;
  organizerName: string;
  matchdays: number;
  endDate: string;
  minPlayers: number;
  team: { id: string; name: string; region: string; memberCount: number; verifiedCount: number; registered: boolean } | null;
}

export type RegisterTeamResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "tournament_not_found"
        | "team_not_found"
        | "not_captain"
        | "wrong_region"
        | "registration_closed"
        | "already_registered"
        | "tournament_full";
    };

export interface TournamentStore {
  createTournament(userId: string, input: unknown): Promise<CreateTournamentResult>;
  listMine(userId: string): Promise<TournamentSummary[]>;
  listOpen(userId: string): Promise<OpenTournament[]>;
  getDetail(userId: string, tournamentId: string): Promise<TournamentDetail | null>;
  registerTeam(userId: string, tournamentId: string, teamId: string): Promise<RegisterTeamResult>;
}

export const select = {
  id: true,
  name: true,
  format: true,
  legs: true,
  status: true,
  startDate: true,
  maxTeams: true,
  matchdayFee: true,
  matchdayFine: true,
  refereeFee: true,
  refereeFeePayer: true,
  _count: { select: { registrations: { where: { status: "ACTIVE" as const } } } },
} as const;

type Row = {
  id: string;
  name: string;
  format: "F5" | "F7";
  legs: number;
  status: string;
  startDate: Date;
  maxTeams: number | null;
  matchdayFee: { toString(): string };
  matchdayFine: { toString(): string };
  refereeFee: { toString(): string };
  refereeFeePayer: "ORGANIZER" | "TEAMS";
  _count: { registrations: number };
};

export const toSummary = (row: Row): TournamentSummary => ({
  id: row.id,
  name: row.name,
  format: row.format,
  legs: row.legs,
  status: row.status,
  startDate: row.startDate.toISOString().slice(0, 10),
  maxTeams: row.maxTeams,
  matchdayFee: Number(row.matchdayFee.toString()),
  matchdayFine: Number(row.matchdayFine.toString()),
  refereeFee: Number(row.refereeFee.toString()),
  refereeFeePayer: row.refereeFeePayer,
  teamCount: row._count.registrations,
});

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

const isUuid = (value: string) => z.uuid().safeParse(value).success;

export function createTournamentStore(
  prisma: Pick<PrismaClient, "user" | "tournament" | "team" | "registration">,
): TournamentStore {
  return {
    async createTournament(userId, rawInput) {
      const parsed = tournamentInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, error: "invalid_tournament", field: String(parsed.error.issues[0]?.path[0] ?? "") };
      }

      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { regionId: true } });
      if (!user.regionId) return { ok: false, error: "region_required" };

      const input = parsed.data;
      const row = await prisma.tournament.create({
        data: {
          name: input.name,
          regionId: user.regionId,
          organizerId: userId,
          format: input.format,
          legs: input.legs,
          maxTeams: input.maxTeams ?? null,
          startDate: new Date(`${input.startDate}T00:00:00Z`),
          matchdayFee: input.matchdayFee,
          matchdayFine: input.matchdayFine,
          refereeFee: input.refereeFee,
          refereeFeePayer: input.refereeFeePayer,
        },
        select,
      });
      return { ok: true, tournament: toSummary(row) };
    },

    async listMine(userId) {
      const rows = await prisma.tournament.findMany({
        where: { organizerId: userId, removedAt: null },
        orderBy: { createdAt: "desc" },
        select,
      });
      return rows.map(toSummary);
    },

    async listOpen(userId) {
      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { regionId: true } });
      if (!user.regionId) return [];

      const rows = await prisma.tournament.findMany({
        where: { regionId: user.regionId, status: "REGISTRATION", removedAt: null },
        orderBy: { startDate: "asc" },
        select: { ...select, organizer: { select: { name: true } } },
      });
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        format: row.format,
        legs: row.legs,
        startDate: row.startDate.toISOString().slice(0, 10),
        maxTeams: row.maxTeams,
        teamCount: row._count.registrations,
        organizerName: row.organizer.name,
      }));
    },

    async getDetail(userId, tournamentId) {
      if (!isUuid(tournamentId)) return null;
      const row = await prisma.tournament.findFirst({
        where: { id: tournamentId, removedAt: null },
        select: {
          ...select,
          regionId: true,
          region: { select: { name: true } },
          organizer: { select: { name: true } },
        },
      });
      if (!row) return null;

      const team = await prisma.team.findFirst({
        where: { captainId: userId, regionId: row.regionId },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          region: { select: { name: true } },
          members: { where: { leftAt: null }, select: { user: { select: { identityVerifiedAt: true } } } },
          registrations: { where: { tournamentId, status: "ACTIVE" }, select: { id: true }, take: 1 },
        },
      });

      const summary = toSummary(row);
      const startDate = summary.startDate;
      const matchdays = matchdayCount(Math.max(row.maxTeams ?? summary.teamCount, 2), row.legs === 2 ? 2 : 1);
      return {
        ...summary,
        regionName: row.region.name,
        organizerName: row.organizer.name,
        matchdays,
        endDate: addDays(startDate, Math.max(matchdays - 1, 0) * 7),
        minPlayers: MIN_PLAYERS[row.format],
        team: team && {
          id: team.id,
          name: team.name,
          region: team.region.name,
          memberCount: team.members.length,
          verifiedCount: team.members.filter((m) => m.user.identityVerifiedAt !== null).length,
          registered: team.registrations.length > 0,
        },
      };
    },

    async registerTeam(userId, tournamentId, teamId) {
      if (!isUuid(tournamentId)) return { ok: false, error: "tournament_not_found" };
      if (!isUuid(teamId)) return { ok: false, error: "team_not_found" };

      const tournament = await prisma.tournament.findFirst({
        where: { id: tournamentId, removedAt: null },
        select: { regionId: true, status: true, maxTeams: true, _count: select._count },
      });
      if (!tournament) return { ok: false, error: "tournament_not_found" };

      const team = await prisma.team.findUnique({ where: { id: teamId }, select: { captainId: true, regionId: true } });
      if (!team) return { ok: false, error: "team_not_found" };
      if (team.captainId !== userId) return { ok: false, error: "not_captain" };
      if (team.regionId !== tournament.regionId) return { ok: false, error: "wrong_region" };
      if (tournament.status !== "REGISTRATION") return { ok: false, error: "registration_closed" };

      const existing = await prisma.registration.findUnique({
        where: { tournamentId_teamId: { tournamentId, teamId } },
        select: { id: true },
      });
      if (existing) return { ok: false, error: "already_registered" };
      if (tournament.maxTeams !== null && tournament._count.registrations >= tournament.maxTeams) {
        return { ok: false, error: "tournament_full" };
      }

      try {
        await prisma.registration.create({ data: { tournamentId, teamId } });
      } catch (error) {
        if (isUniqueViolation(error)) return { ok: false, error: "already_registered" };
        throw error;
      }
      return { ok: true };
    },
  };
}
