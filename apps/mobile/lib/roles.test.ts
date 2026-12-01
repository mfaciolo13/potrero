import { describe, expect, it } from "vitest";

import { isOrganizer, isPlayer } from "./roles";

describe("isPlayer", () => {
  it("es verdadero solo para el rol de jugador", () => {
    expect(isPlayer("PLAYER")).toBe(true);
  });

  it("es falso para el resto de los roles y para quien todavía no tiene uno", () => {
    for (const role of ["ORGANIZER", "REFEREE", "ADMIN", null, undefined]) {
      expect(isPlayer(role)).toBe(false);
    }
  });
});

describe("isOrganizer", () => {
  it("es verdadero solo para el rol de organizador", () => {
    expect(isOrganizer("ORGANIZER")).toBe(true);
    for (const role of ["PLAYER", "REFEREE", "ADMIN", null, undefined]) {
      expect(isOrganizer(role)).toBe(false);
    }
  });
});
