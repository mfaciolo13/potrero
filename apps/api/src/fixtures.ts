import { buildFixture, MIN_PLAYERS, startOfWeek, type Registration } from "@potrero/domain";
import type { PrismaClient } from "./generated/prisma/client.js";
import { select, toSummary, type TournamentSummary } from "./tournaments.js";

export interface ManagedTeam {
  registrationId: string;
  teamId: string;
  name: string;
  memberCount: number;
  verifiedCount: number;
  ready: boolean;
}

export interface ManagedMatchday {
  number: number;
  weekStart: string;
  matches: { id: string; home: string; away: string }[];
}

export interface ManagedTournament extends TournamentSummary {
  regionName: string;
  minPlayers: number;
  teams: ManagedTeam[];
  matchdays: ManagedMatchday[];
}

export type GenerateFixtureResult =
  | { ok: true; matchdays: number; matches: number; excluded: string[] }
  | { ok: false; error: "tournament_not_found" | "not_organizer" | "fixture_exists" | "not_enough_teams" };

export interface FixtureStore {
  getManaged(userId: string, tournamentId: string): Promise<ManagedTournament | "not_organizer" | null>;
  generate(userId: string, tournamentId: string): Promise<GenerateFixtureResult>;
}

type Prisma = Pick<PrismaClient, "tournament" | "registration" | "matchday" | "match" | "$transaction">;

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

const teamSelect = {
  id: true,
  teamId: true,
  team: {
    select: {
      name: true,
      members: { where: { leftAt: null }, select: { user: { select: { identityVerifiedAt: true } } } },
    },
  },
} as const;

type TeamRow = {
  id: string;
  teamId: string;
  team: { name: string; members: { user: { identityVerifiedAt: Date | null } }[] };
};

const verifiedOf = (row: TeamRow) => row.team.members.filter((m) => m.user.identityVerifiedAt !== null).length;

export function createFixtureStore(prisma: Prisma): FixtureStore {
  return {
    async getManaged(userId, tournamentId) {
      const row = await prisma.tournament.findFirst({
        where: { id: tournamentId, removedAt: null },
        select: { ...select, organizerId: true, region: { select: { name: true } } },
      });
      if (!row) return null;
      if (row.organizerId !== userId) return "not_organizer";

      const [registrations, matchdays] = await Promise.all([
        prisma.registration.findMany({
          where: { tournamentId, status: "ACTIVE" },
          orderBy: { createdAt: "asc" },
          select: teamSelect,
        }),
        prisma.matchday.findMany({
          where: { tournamentId },
          orderBy: { number: "asc" },
          select: {
            number: true,
            weekStart: true,
            matches: {
              orderBy: { createdAt: "asc" },
              select: {
                id: true,
                home: { select: { team: { select: { name: true } } } },
                away: { select: { team: { select: { name: true } } } },
              },
            },
          },
        }),
      ]);

      const minPlayers = MIN_PLAYERS[row.format];
      return {
        ...toSummary(row),
        regionName: row.region.name,
        minPlayers,
        teams: registrations.map((r) => {
          const verifiedCount = verifiedOf(r);
          return {
            registrationId: r.id,
            teamId: r.teamId,
            name: r.team.name,
            memberCount: r.team.members.length,
            verifiedCount,
            ready: verifiedCount >= minPlayers,
          };
        }),
        matchdays: matchdays.map((d) => ({
          number: d.number,
          weekStart: isoDate(d.weekStart),
          matches: d.matches.map((m) => ({ id: m.id, home: m.home.team.name, away: m.away.team.name })),
        })),
      };
    },

    async generate(userId, tournamentId) {
      const tournament = await prisma.tournament.findFirst({
        where: { id: tournamentId, removedAt: null },
        select: { organizerId: true, status: true, format: true, legs: true, startDate: true },
      });
      if (!tournament) return { ok: false, error: "tournament_not_found" };
      if (tournament.organizerId !== userId) return { ok: false, error: "not_organizer" };
      if (tournament.status !== "REGISTRATION") return { ok: false, error: "fixture_exists" };

      const rows = await prisma.registration.findMany({
        where: { tournamentId, status: "ACTIVE" },
        orderBy: { createdAt: "asc" },
        select: teamSelect,
      });
      const registrations: Registration[] = rows.map((r) => ({
        teamId: r.teamId,
        status: "ACTIVE",
        verifiedPlayers: verifiedOf(r),
        charges: [],
      }));

      const fixture = buildFixture({
        registrations,
        format: tournament.format,
        legs: tournament.legs === 2 ? 2 : 1,
        startDate: startOfWeek(isoDate(tournament.startDate)),
      });
      if (registrations.length - fixture.excludedTeamIds.length < 2) return { ok: false, error: "not_enough_teams" };

      const registrationByTeam = new Map(rows.map((r) => [r.teamId, r.id]));
      const nameByTeam = new Map(rows.map((r) => [r.teamId, r.team.name]));

      const created = await prisma.$transaction(async (tx) => {
        const claimed = await tx.tournament.updateMany({
          where: { id: tournamentId, status: "REGISTRATION" },
          data: { status: "IN_PROGRESS" },
        });
        if (claimed.count === 0) return false;

        for (const day of fixture.matchdays) {
          const matchday = await tx.matchday.create({
            data: { tournamentId, number: day.number, weekStart: new Date(`${day.weekStart}T00:00:00Z`) },
            select: { id: true },
          });
          await tx.match.createMany({
            data: day.pairings.map((p) => ({
              tournamentId,
              matchdayId: matchday.id,
              homeId: registrationByTeam.get(p.homeId)!,
              awayId: registrationByTeam.get(p.awayId)!,
            })),
          });
        }
        return true;
      });
      if (!created) return { ok: false, error: "fixture_exists" };

      return {
        ok: true,
        matchdays: fixture.matchdays.length,
        matches: fixture.matchdays.reduce((total, d) => total + d.pairings.length, 0),
        excluded: fixture.excludedTeamIds.map((id) => nameByTeam.get(id) ?? id),
      };
    },
  };
}
