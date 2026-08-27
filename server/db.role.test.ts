import { describe, expect, it } from "vitest";
import { shouldSyncUserRole } from "./db";

describe("sincronização de cargos no login", () => {
  it("preserva um cargo já configurado quando o login não informa um novo papel", () => {
    expect(shouldSyncUserRole({ openId: "usuario-com-perfil-operacional", role: undefined })).toBe(false);
  });

  it("aceita uma alteração explícita de cargo recebida pela autenticação", () => {
    expect(shouldSyncUserRole({ openId: "usuario-com-perfil-operacional", role: "admin" })).toBe(true);
  });
});
