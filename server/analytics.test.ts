import { describe, expect, it } from "vitest";
import { buildTimeline, calculateProgress, sumQuantity, sumRevenue } from "./analytics";

describe("analytics", () => {
  it("soma quantidades e receita de lançamentos", () => {
    const sales = [{ quantity: "12.5", totalValue: "130.40", occurredAt: 1 }, { quantity: 7.5, totalValue: 69.6, occurredAt: 2 }];
    expect(sumQuantity(sales)).toBe(20);
    expect(sumRevenue(sales)).toBe(200);
  });

  it("mantém todos os dias do período no gráfico comparativo", () => {
    const startAt = Date.parse("2026-08-01T00:00:00Z");
    const endAt = Date.parse("2026-08-03T23:59:59Z");
    const timeline = buildTimeline([{ quantity: 15, occurredAt: startAt }], [{ quantity: 8, occurredAt: Date.parse("2026-08-03T12:00:00Z") }], startAt, endAt);
    expect(timeline).toEqual([
      expect.objectContaining({ date: "2026-08-01", production: 15, sales: 0 }),
      expect.objectContaining({ date: "2026-08-02", production: 0, sales: 0 }),
      expect.objectContaining({ date: "2026-08-03", production: 0, sales: 8 }),
    ]);
  });

  it("limita o indicador de meta a 100%", () => {
    expect(calculateProgress(120, 100)).toBe(100);
    expect(calculateProgress(10, 0)).toBe(0);
  });
});
