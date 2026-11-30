import { describe, expect, it } from "vitest";

import { shareMessage, teamLink, whatsappUrl } from "./teamLink";

describe("teamLink", () => {
  it("arma el link con el código del equipo", () => {
    expect(teamLink("ABCD2345", "https://potrero.expo.app")).toBe("https://potrero.expo.app/join/ABCD2345");
  });

  it("no duplica la barra final de la dirección base", () => {
    expect(teamLink("ABCD2345", "https://potrero.expo.app/")).toBe("https://potrero.expo.app/join/ABCD2345");
  });
});

describe("shareMessage", () => {
  it("nombra el equipo e incluye el link", () => {
    expect(shareMessage("Los Pibes", "https://x.app/join/A")).toBe("Sumate a Los Pibes en Potrero: https://x.app/join/A");
  });
});

describe("whatsappUrl", () => {
  it("codifica el mensaje para la URL de WhatsApp", () => {
    expect(whatsappUrl("Sumate a Los Pibes: https://x.app/join/A")).toBe(
      "https://wa.me/?text=Sumate%20a%20Los%20Pibes%3A%20https%3A%2F%2Fx.app%2Fjoin%2FA",
    );
  });
});
