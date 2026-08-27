import { describe, expect, it } from "vitest";
import { assertSufficientStock, assertSupportedStage, calculateMaterialConsumption, canMoveProductionStage, canViewCosts } from "./printLogic";

describe("cálculo de material", () => {
  it("calcula área, desperdício, baixa e custo por m²", () => {
    const result = calculateMaterialConsumption(1.22, 3.5, 10, 12);
    expect(result.area).toBeCloseTo(4.27, 6);
    expect(result.quantityDebited).toBeCloseTo(4.697, 6);
    expect(result.totalCost).toBeCloseTo(56.364, 6);
  });
});

describe("permissões de produção", () => {
  it("limita impressão e acabamento às suas próprias etapas", () => {
    expect(canMoveProductionStage("print_operator", "art")).toBe(true);
    expect(canMoveProductionStage("print_operator", "print")).toBe(true);
    expect(canMoveProductionStage("print_operator", "finishing")).toBe(false);
    expect(canMoveProductionStage("finishing_operator", "finishing")).toBe(true);
    expect(canMoveProductionStage("seller", "new")).toBe(false);
  });

  it("mantém custos invisíveis ao vendedor sem autorização", () => {
    expect(canViewCosts("seller", false)).toBe(false);
    expect(canViewCosts("seller", true)).toBe(true);
    expect(canViewCosts("manager", false)).toBe(true);
  });

  it("rejeita etapas fora de cada workflow", () => {
    expect(() => assertSupportedStage("production", "delivered")).toThrow("Etapa inválida");
    expect(() => assertSupportedStage("shipping", "print")).toThrow("Etapa inválida");
    expect(() => assertSupportedStage("production", "finishing")).not.toThrow();
  });

  it("rejeita consumo acima do saldo disponível", () => {
    expect(() => assertSufficientStock(3, 3.01)).toThrow("Estoque insuficiente");
    expect(() => assertSufficientStock(3.01, 3)).not.toThrow();
  });
});
