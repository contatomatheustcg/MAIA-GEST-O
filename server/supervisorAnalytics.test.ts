import { describe, expect, it } from "vitest";
import { buildSupervisorAnalytics } from "./supervisorAnalytics";

describe("análises do Supervisor", () => {
  const now = new Date("2026-08-11T15:00:00");
  const ranking = [{ id: 3, name: "Ana", total: 900, target: 1000, progress: 90 }, { id: 4, name: "Bruno", total: 200, target: 500, progress: 40 }];
  const orders = [
    { sellerId: 3, quotedValue: "600", createdAt: new Date("2026-08-10T11:00:00"), shippingStatus: "waiting", delayed: true },
    { sellerId: 3, quotedValue: "300", createdAt: new Date("2026-08-11T11:00:00"), shippingStatus: "delivered", delayed: false },
    { sellerId: 4, quotedValue: "200", createdAt: new Date("2026-08-11T12:00:00"), shippingStatus: "ready", delayed: false },
  ];

  it("resume vendas, ticket, OS abertas e atrasos de cada vendedor", () => {
    const { sellerSummaries } = buildSupervisorAnalytics(orders, ranking, now);
    expect(sellerSummaries[0]).toMatchObject({ id: 3, target: 1000, progress: 90, orders: 2, averageTicket: 450, openOrders: 1, lateOrders: 1 });
    expect(sellerSummaries[1]).toMatchObject({ id: 4, target: 500, progress: 40, orders: 1, averageTicket: 200, openOrders: 1, lateOrders: 0 });
  });

  it("mantém o atingimento de meta disponível para os KPIs da supervisão", () => {
    const achieved = [{ id: 9, name: "Carla", total: 1300, target: 1000, progress: 100 }];
    const { sellerSummaries } = buildSupervisorAnalytics([], achieved, now);
    expect(sellerSummaries.filter(item => item.target > 0 && item.progress >= 100)).toHaveLength(1);
  });

  it("classifica automaticamente metas atrasadas como atenção ou críticas conforme o ritmo do mês", () => {
    const midMonth = new Date("2026-08-20T12:00:00");
    const sellers = [{ id: 5, name: "Em risco", total: 200, target: 1000, progress: 20 }, { id: 6, name: "Atenção", total: 500, target: 1000, progress: 50 }];
    const { sellerSummaries, riskSummary } = buildSupervisorAnalytics([], sellers, midMonth);
    expect(sellerSummaries[0]).toMatchObject({ goalRisk: "critical" });
    expect(sellerSummaries[1]).toMatchObject({ goalRisk: "attention" });
    expect(riskSummary).toEqual({ critical: 1, attention: 1 });
  });

  it("concentra vendas e quantidade nos dias corretos da tendência semanal", () => {
    const { salesTrend } = buildSupervisorAnalytics(orders, ranking, now);
    expect(salesTrend.at(-2)).toMatchObject({ sales: 600, orders: 1 });
    expect(salesTrend.at(-1)).toMatchObject({ sales: 500, orders: 2 });
  });
});
