import { describe, expect, it } from "vitest";

import { formatShortDate, fromIsoDate, toIsoDate } from "./dates";

describe("fromIsoDate", () => {
  it("convierte una fecha válida", () => {
    const date = fromIsoDate("2026-12-20");
    expect(date && [date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 11, 20]);
  });

  it("rechaza fechas con otro formato o que no existen", () => {
    expect(fromIsoDate("20/12/2026")).toBeNull();
    expect(fromIsoDate("2026-02-30")).toBeNull();
    expect(fromIsoDate("")).toBeNull();
  });
});

describe("toIsoDate", () => {
  it("usa el día local y agrega los ceros", () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("es la inversa de fromIsoDate", () => {
    expect(toIsoDate(fromIsoDate("2026-12-20")!)).toBe("2026-12-20");
  });
});

describe("formatShortDate", () => {
  it("muestra el día de la semana y la fecha, como en el diseño", () => {
    expect(formatShortDate("2026-11-19")).toBe("Jue 19/11");
    expect(formatShortDate("2026-12-20")).toBe("Dom 20/12");
  });

  it("devuelve vacío si la fecha no es válida", () => {
    expect(formatShortDate("")).toBe("");
  });
});
