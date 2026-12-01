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

export interface TournamentStore {
  createTournament(userId: string, input: unknown): Promise<CreateTournamentResult>;
  listMine(userId: string): Promise<TournamentSummary[]>;
}

const select = {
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
  _count: { select: { registrations: true } },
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

const toSummary = (row: Row): TournamentSummary => ({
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

export function createTournamentStore(prisma: Pick<PrismaClient, "user" | "tournament">): TournamentStore {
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
  };
}
