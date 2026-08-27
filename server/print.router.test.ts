import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const mocks = vi.hoisted(() => ({
  getAccess: vi.fn(), listStaff: vi.fn(), saveStaffProfile: vi.fn(), createServiceOrder: vi.fn(), moveOrderStage: vi.fn(), consumeMaterial: vi.fn(),
}));

vi.mock("./printDb", () => ({
  APP_ROLES: ["manager", "supervisor", "seller", "print_operator", "finishing_operator", "shipping_operator"],
  getAccess: mocks.getAccess, listStaff: mocks.listStaff, saveStaffProfile: mocks.saveStaffProfile, createServiceOrder: mocks.createServiceOrder, moveOrderStage: mocks.moveOrderStage, consumeMaterial: mocks.consumeMaterial,
  getPrintDashboard: vi.fn(), listCustomers: vi.fn(), createCustomer: vi.fn(), listPrintProducts: vi.fn(), listFinishes: vi.fn(), savePrintProduct: vi.fn(), saveFinish: vi.fn(), listMaterials: vi.fn(), saveMaterial: vi.fn(), listServiceOrders: vi.fn(), saveSalesGoal: vi.fn(), listActivity: vi.fn(), getSettings: vi.fn(), saveSetting: vi.fn(),
}));

import { appRouter } from "./routers";

function ctx(): TrpcContext {
  return { user: { id: 7, openId: "printer-test", name: "Teste", email: "test@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: { clearCookie: () => {} } as TrpcContext["res"] };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getAccess.mockResolvedValue({ userId: 7, appRole: "seller", canSeeCosts: false, isSystemAdmin: false });
  mocks.listStaff.mockResolvedValue([]);
});

describe("print router", () => {
  it("injeta o perfil operacional autenticado", async () => {
    const caller = appRouter.createCaller(ctx());
    await expect(caller.print.me()).resolves.toMatchObject({ appRole: "seller", userId: 7 });
  });

  it("encaminha a alteração de cargo de outro usuário quando o solicitante é Gestor", async () => {
    mocks.getAccess.mockResolvedValueOnce({ userId: 7, appRole: "manager", canSeeCosts: true, isSystemAdmin: false });
    mocks.saveStaffProfile.mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(ctx());
    await expect(caller.print.staff.save({ userId: 1350004, appRole: "supervisor", canSeeCosts: true, active: true })).resolves.toBeUndefined();
    expect(mocks.saveStaffProfile).toHaveBeenCalledWith(expect.objectContaining({ appRole: "manager", userId: 7 }), { userId: 1350004, appRole: "supervisor", canSeeCosts: true, active: true });
  });

  it("encaminha a criação de uma OS válida ao procedimento", async () => {
    mocks.createServiceOrder.mockResolvedValue({ id: 12, osNumber: "OS-2026-ABC123" });
    const caller = appRouter.createCaller(ctx());
    const result = await caller.print.orders.create({ customerId: 1, productId: 2, quantity: 10, dueAt: Date.now(), priority: "normal", quotedValue: 500 });
    expect(result).toEqual({ id: 12, osNumber: "OS-2026-ABC123" });
    expect(mocks.createServiceOrder).toHaveBeenCalledWith(expect.objectContaining({ appRole: "seller" }), expect.objectContaining({ customerId: 1, productId: 2 }));
  });

  it("bloqueia dados inválidos na criação da OS", async () => {
    const caller = appRouter.createCaller(ctx());
    await expect(caller.print.orders.create({ customerId: 1, productId: 2, quantity: -1, dueAt: Date.now(), priority: "normal", quotedValue: 500 })).rejects.toThrow();
  });

  it("encaminha movimentação de etapa com o perfil atual", async () => {
    mocks.moveOrderStage.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(ctx());
    await expect(caller.print.orders.move({ id: 12, workflow: "production", toStage: "print" })).resolves.toBeUndefined();
    expect(mocks.moveOrderStage).toHaveBeenCalledWith(expect.objectContaining({ userId: 7 }), expect.objectContaining({ id: 12, toStage: "print" }));
  });

  it("propaga a recusa de uma movimentação sem permissão ou etapa válida", async () => {
    mocks.moveOrderStage.mockRejectedValueOnce(new Error("Etapa inválida."));
    const caller = appRouter.createCaller(ctx());
    await expect(caller.print.orders.move({ id: 12, workflow: "production", toStage: "fora-do-fluxo" })).rejects.toThrow("Etapa inválida.");
  });

  it("encaminha o consumo de material para a OS selecionada", async () => {
    mocks.consumeMaterial.mockResolvedValue({ area: 4.27, debit: 4.7, totalCost: 56.36 });
    const caller = appRouter.createCaller(ctx());
    await expect(caller.print.orders.consumeMaterial({ serviceOrderId: 12, materialId: 4, widthUsed: 1.22, lengthUsed: 3.5 })).resolves.toEqual({ area: 4.27, debit: 4.7, totalCost: 56.36 });
  });

  it("propaga insuficiência de estoque no consumo de material", async () => {
    mocks.consumeMaterial.mockRejectedValueOnce(new Error("Estoque insuficiente para registrar este consumo."));
    const caller = appRouter.createCaller(ctx());
    await expect(caller.print.orders.consumeMaterial({ serviceOrderId: 12, materialId: 4, widthUsed: 9, lengthUsed: 9 })).rejects.toThrow("Estoque insuficiente");
  });
});
