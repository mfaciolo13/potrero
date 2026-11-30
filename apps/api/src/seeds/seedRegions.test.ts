import { describe, expect, it } from "vitest";
import { seedRegions } from "./seedRegions.js";

const fakeDb = () => {
  const regions = new Set<string>();
  const db = {
    region: {
      upsert: async ({ where, create }: { where: { name: string }; create: { name: string } }) => {
        if (!regions.has(where.name)) regions.add(create.name);
      },
    },
  };
  return { regions, db: db as never };
};

describe("seedRegions", () => {
  it("crea las regiones iniciales", async () => {
    const { db, regions } = fakeDb();
    await seedRegions(db, ["A", "B"]);
    expect([...regions]).toEqual(["A", "B"]);
  });

  it("se puede correr más de una vez sin duplicar", async () => {
    const { db, regions } = fakeDb();
    await seedRegions(db, ["A", "B"]);
    await seedRegions(db, ["A", "B"]);
    expect(regions.size).toBe(2);
  });
});
