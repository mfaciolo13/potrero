import type { PrismaClient } from "../generated/prisma/client.js";

type Db = Pick<PrismaClient, "region">;

export const INITIAL_REGIONS = ["Zona Norte", "Zona Sur", "Zona Este", "Zona Oeste"];

export async function seedRegions(prisma: Db, names = INITIAL_REGIONS) {
  for (const name of names) {
    await prisma.region.upsert({ where: { name }, create: { name }, update: {} });
  }
  return names.length;
}
