export type SupervisorOrder = { sellerId: number; quotedValue: string | number; createdAt: Date; shippingStatus: string; delayed: boolean };
export type SellerRanking = { id: number; name: string; total: number; target: number; progress: number; [key: string]: unknown };

export type GoalRisk = "on_track" | "attention" | "critical" | "no_target";

export function getGoalRisk(seller: Pick<SellerRanking, "total" | "target" | "progress">, now = new Date()) {
  if (seller.target <= 0) return { level: "no_target" as GoalRisk, expectedProgress: 0, gap: 0, projectedValue: 0 };
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysElapsed = Math.max(1, now.getDate());
  const expectedProgress = Math.min(100, daysElapsed / daysInMonth * 100);
  const gap = seller.progress - expectedProgress;
  const level: GoalRisk = gap < -28 ? "critical" : gap < -12 ? "attention" : "on_track";
  return { level, expectedProgress, gap, projectedValue: seller.total / daysElapsed * daysInMonth };
}

export function buildSupervisorAnalytics(orders: SupervisorOrder[], ranking: SellerRanking[], now = new Date()) {
  const sellerSummaries = ranking.map(seller => {
    const sellerOrders = orders.filter(order => order.sellerId === seller.id);
    const open = sellerOrders.filter(order => order.shippingStatus !== "delivered");
    const risk = getGoalRisk(seller, now);
    return { ...seller, orders: sellerOrders.length, averageTicket: sellerOrders.length ? seller.total / sellerOrders.length : 0, openOrders: open.length, lateOrders: open.filter(order => order.delayed).length, goalRisk: risk.level, expectedProgress: risk.expectedProgress, goalGap: risk.gap, projectedValue: risk.projectedValue };
  });
  const salesTrend = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(now); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - offset));
    const next = new Date(date); next.setDate(next.getDate() + 1);
    const dayOrders = orders.filter(order => order.createdAt.getTime() >= date.getTime() && order.createdAt.getTime() < next.getTime());
    return { label: new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(date).replace(".", ""), sales: dayOrders.reduce((sum, order) => sum + Number(order.quotedValue), 0), orders: dayOrders.length };
  });
  const riskSummary = { critical: sellerSummaries.filter(seller => seller.goalRisk === "critical").length, attention: sellerSummaries.filter(seller => seller.goalRisk === "attention").length };
  return { sellerSummaries, salesTrend, riskSummary };
}
