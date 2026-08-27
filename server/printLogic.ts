import type { AppRole } from "./printDb";

export function calculateMaterialConsumption(width: number, length: number, wastePercent: number, costPerSquareMeter: number) {
  const area = width * length;
  const quantityDebited = area * (1 + wastePercent / 100);
  const totalCost = quantityDebited * costPerSquareMeter;
  return { area, quantityDebited, totalCost };
}

export function canMoveProductionStage(role: AppRole, sourceStage: string) {
  if (["manager", "supervisor"].includes(role)) return true;
  if (role === "print_operator") return sourceStage === "art" || sourceStage === "print";
  if (role === "finishing_operator") return sourceStage === "finishing";
  return false;
}

export function canViewCosts(role: AppRole, explicitlyAllowed: boolean) {
  return role === "manager" || role === "supervisor" || explicitlyAllowed;
}

export function assertSupportedStage(workflow: "production" | "shipping", stage: string) {
  const allowed = workflow === "production" ? ["new", "art", "print", "finishing", "completed"] : ["waiting", "picking", "ready", "delivered"];
  if (!allowed.includes(stage)) throw new Error("Etapa inválida.");
}

export function assertSufficientStock(stockQuantity: number, quantityDebited: number) {
  if (stockQuantity < quantityDebited) throw new Error("Estoque insuficiente para registrar este consumo.");
}
