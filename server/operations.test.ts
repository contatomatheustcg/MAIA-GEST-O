import { describe, expect, it, vi, beforeEach } from "vitest";
import * as dbModule from "./db";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createCtx(): TrpcContext {
  const user: AuthenticatedUser = { id: 1, openId: "test-user", email: "test@example.com", name: "Test User", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };
  return { user, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: { clearCookie: () => {} } as TrpcContext["res"] };
}

describe("catalog.list", () => {
  it("retorna os produtos do usuário autenticado", async () => {
    const mockProducts = [{ id: 1, userId: 1, name: "Produto A", sku: null, unit: "unidades", active: 1, createdAt: new Date(), updatedAt: new Date() }];
    vi.spyOn(dbModule, "listProducts").mockResolvedValueOnce(mockProducts);
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.catalog.list();
    expect(result).toEqual(mockProducts);
  });

  it("cria um produto e retorna o id inserido", async () => {
    vi.spyOn(dbModule, "createProduct").mockResolvedValueOnce(42);
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.catalog.create({ name: "Produto B", unit: "kg" });
    expect(result).toBe(42);
  });

  it("rejeita produto com nome muito curto", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.catalog.create({ name: "A", unit: "kg" })).rejects.toThrow();
  });
});

describe("goals.save", () => {
  it("salva a meta mensal e retorna undefined", async () => {
    vi.spyOn(dbModule, "upsertMonthlyGoal").mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(createCtx());
    const result = await caller.goals.save({ monthKey: "2026-08", productionTarget: 100, salesTarget: 80, revenueTarget: 5000 });
    expect(result).toBeUndefined();
  });

  it("rejeita monthKey com formato inválido", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.goals.save({ monthKey: "agosto-2026", productionTarget: 100, salesTarget: 80, revenueTarget: 5000 })).rejects.toThrow();
  });
});

describe("operations.createProduction", () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it("cria um lançamento de produção com dados válidos", async () => {
    vi.spyOn(dbModule, "createProductionEntry").mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.operations.createProduction({ productId: 1, quantity: 10, occurredAt: Date.now() })).resolves.toBeUndefined();
  });

  it("rejeita quantidade negativa", async () => {
    const caller = appRouter.createCaller(createCtx());
    await expect(caller.operations.createProduction({ productId: 1, quantity: -5, occurredAt: Date.now() })).rejects.toThrow();
  });
});
