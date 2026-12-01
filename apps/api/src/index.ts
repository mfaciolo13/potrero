import { createApp } from "./app.js";
import { authenticate } from "./auth.js";
import { prisma } from "./db.js";
import { env } from "./env.js";
import { createCurrentPolicies, createCurrentPoliciesVersion } from "./policies.js";
import { createFixtureStore } from "./fixtures.js";
import { createTeamStore } from "./teams.js";
import { createTournamentStore } from "./tournaments.js";
import { createTokenVerifier } from "./tokens.js";
import { createUserStore } from "./users.js";

const users = createUserStore(prisma);
const teams = createTeamStore(prisma);
const tournaments = createTournamentStore(prisma);
const fixtures = createFixtureStore(prisma);

const app = createApp({
  pingDb: async () => {
    await prisma.$queryRaw`SELECT 1`;
  },
  corsOrigins: env.CORS_ORIGINS,
  currentPoliciesVersion: createCurrentPoliciesVersion(prisma),
  currentPolicies: createCurrentPolicies(prisma),
  findTeamByCode: (code) => teams.findByInviteCode(code),
  listRegions: () => prisma.region.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  authenticate: authenticate(createTokenVerifier(env.SUPABASE_URL), users),
  acceptPolicies: (userId, version) => users.acceptPolicies(userId, version),
  chooseRole: (userId, role) => users.chooseRole(userId, role),
  setRegion: (userId, regionId) => users.setRegion(userId, regionId),
  updateName: (userId, name) => users.updateName(userId, name),
  createTournament: (userId, input) => tournaments.createTournament(userId, input),
  listMyTournaments: (userId) => tournaments.listMine(userId),
  getManagedTournament: (userId, tournamentId) => fixtures.getManaged(userId, tournamentId),
  generateFixture: (userId, tournamentId) => fixtures.generate(userId, tournamentId),
  listOpenTournaments: (userId) => tournaments.listOpen(userId),
  getTournament: (userId, tournamentId) => tournaments.getDetail(userId, tournamentId),
  registerTeam: (userId, tournamentId, teamId) => tournaments.registerTeam(userId, tournamentId, teamId),
  createTeam: (userId, name) => teams.createTeam(userId, name),
  listMyTeams: (userId) => teams.listMyTeams(userId),
  listMarket: (userId) => teams.listMarket(userId),
  requestToJoin: (userId, teamId) => teams.requestToJoin(userId, teamId),
  cancelJoinRequest: (userId, teamId) => teams.cancelJoinRequest(userId, teamId),
  listJoinRequests: (userId, teamId) => teams.listJoinRequests(userId, teamId),
  respondToJoinRequest: (userId, teamId, requestId, decision) =>
    teams.respondToJoinRequest(userId, teamId, requestId, decision),
});

app.listen(env.PORT, () => {
  console.log(`API escuchando en http://localhost:${env.PORT}`);
});
