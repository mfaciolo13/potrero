import { describe, expect, it } from "vitest";

import { isPlayer } from "./roles";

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
