import { describe, expect, it } from "vitest";
import { requireRoles, type StaffAccess } from "./printDb";

const seller: StaffAccess = { userId: 4, appRole: "seller", canSeeCosts: false, isSystemAdmin: false };
const manager: StaffAccess = { userId: 1, appRole: "manager", canSeeCosts: true, isSystemAdmin: true };

describe("regras de acesso da gráfica", () => {
  it("nega acesso a configurações administrativas para vendedor", () => {
    expect(() => requireRoles(seller, ["manager", "supervisor"])).toThrow("não tem permissão");
  });

  it("permite gestão de configurações para gestor", () => {
    expect(() => requireRoles(manager, ["manager", "supervisor"])).not.toThrow();
  });
});
