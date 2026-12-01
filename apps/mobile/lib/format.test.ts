import { describe, expect, it } from "vitest";

import { formatDayMonth, formatMoney } from "./format";

describe("formatMoney", () => {
  it("separa los miles con punto, como se escribe en Argentina", () => {
    expect(formatMoney(0)).toBe("$0");
    expect(formatMoney(900)).toBe("$900");
    expect(formatMoney(22000)).toBe("$22.000");
    expect(formatMoney(1250000)).toBe("$1.250.000");
  });

  it("redondea los centavos", () => {
    expect(formatMoney(5000.4)).toBe("$5.000");
  });
});

describe("formatDayMonth", () => {
  it("muestra día y mes sin ceros a la izquierda", () => {
    expect(formatDayMonth("2026-11-23")).toBe("23/11");
    expect(formatDayMonth("2027-04-06")).toBe("6/4");
  });
});
