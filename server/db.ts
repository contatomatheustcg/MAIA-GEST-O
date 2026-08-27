import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  monthlyGoals,
  products,
  productionEntries,
  salesEntries,
  users,
} from "../drizzle/schema";
import { buildTimeline, calculateProgress, sumQuantity, sumRevenue } from "./analytics";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível.");
  return db;
}

export function shouldSyncUserRole(user: Pick<InsertUser, "openId" | "role">) {
  return user.role !== undefined || user.openId === ENV.ownerOpenId;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await requireDb();
  const values: InsertUser = { openId: user.openId, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: values.lastSignedIn };
  (["name", "email", "loginMethod"] as const).forEach(field => {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  });
  values.role = user.role ?? (user.openId === ENV.ownerOpenId ? "admin" : "user");
  if (shouldSyncUserRole(user)) updateSet.role = values.role;
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listProducts(userId: number, includeInactive = true) {
  const db = await requireDb();
  const condition = includeInactive
    ? eq(products.userId, userId)
    : and(eq(products.userId, userId), eq(products.active, 1));
  return db.select().from(products).where(condition).orderBy(asc(products.name));
}

async function requireOwnedProduct(userId: number, id: number) {
  const db = await requireDb();
  const result = await db.select({ id: products.id, active: products.active }).from(products).where(and(eq(products.id, id), eq(products.userId, userId))).limit(1);
  if (!result[0]) throw new Error("Produto não encontrado ou sem permissão de acesso.");
  return result[0];
}

async function requireOwnedProductionEntry(userId: number, id: number) {
  const db = await requireDb();
  const result = await db.select({ id: productionEntries.id }).from(productionEntries).where(and(eq(productionEntries.id, id), eq(productionEntries.userId, userId))).limit(1);
  if (!result[0]) throw new Error("Lançamento de produção não encontrado.");
}

async function requireOwnedSaleEntry(userId: number, id: number) {
  const db = await requireDb();
  const result = await db.select({ id: salesEntries.id }).from(salesEntries).where(and(eq(salesEntries.id, id), eq(salesEntries.userId, userId))).limit(1);
  if (!result[0]) throw new Error("Lançamento de venda não encontrado.");
}

export async function createProduct(userId: number, input: { name: string; sku?: string; unit: string }) {
  const db = await requireDb();
  const result = await db.insert(products).values({ userId, name: input.name, sku: input.sku || null, unit: input.unit });
  return result[0].insertId;
}

export async function updateProduct(userId: number, id: number, input: { name: string; sku?: string; unit: string; active: boolean }) {
  const db = await requireDb();
  await requireOwnedProduct(userId, id);
  await db.update(products).set({ name: input.name, sku: input.sku || null, unit: input.unit, active: input.active ? 1 : 0 }).where(and(eq(products.id, id), eq(products.userId, userId)));
}

export async function deleteProduct(userId: number, id: number) {
  const db = await requireDb();
  await requireOwnedProduct(userId, id);
  const [productionCount, salesCount] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(productionEntries).where(and(eq(productionEntries.userId, userId), eq(productionEntries.productId, id))),
    db.select({ count: sql<number>`count(*)` }).from(salesEntries).where(and(eq(salesEntries.userId, userId), eq(salesEntries.productId, id))),
  ]);
  if (Number(productionCount[0]?.count ?? 0) + Number(salesCount[0]?.count ?? 0) > 0) {
    throw new Error("Este produto possui lançamentos. Desative-o em vez de excluí-lo.");
  }
  await db.delete(products).where(and(eq(products.id, id), eq(products.userId, userId)));
}

type EntryInput = { productId: number; quantity: number; occurredAt: number; notes?: string };

export async function createProductionEntry(userId: number, input: EntryInput) {
  const db = await requireDb();
  const product = await requireOwnedProduct(userId, input.productId);
  if (!product.active) throw new Error("Ative o produto antes de adicionar um lançamento.");
  await db.insert(productionEntries).values({ ...input, userId, quantity: String(input.quantity), notes: input.notes || null });
}

export async function updateProductionEntry(userId: number, id: number, input: EntryInput) {
  const db = await requireDb();
  await requireOwnedProductionEntry(userId, id);
  await requireOwnedProduct(userId, input.productId);
  await db.update(productionEntries).set({ ...input, quantity: String(input.quantity), notes: input.notes || null }).where(and(eq(productionEntries.id, id), eq(productionEntries.userId, userId)));
}

export async function deleteProductionEntry(userId: number, id: number) {
  const db = await requireDb();
  await requireOwnedProductionEntry(userId, id);
  await db.delete(productionEntries).where(and(eq(productionEntries.id, id), eq(productionEntries.userId, userId)));
}

type SaleInput = EntryInput & { totalValue: number };

export async function createSaleEntry(userId: number, input: SaleInput) {
  const db = await requireDb();
  const product = await requireOwnedProduct(userId, input.productId);
  if (!product.active) throw new Error("Ative o produto antes de adicionar um lançamento.");
  await db.insert(salesEntries).values({ ...input, userId, quantity: String(input.quantity), totalValue: String(input.totalValue), notes: input.notes || null });
}

export async function updateSaleEntry(userId: number, id: number, input: SaleInput) {
  const db = await requireDb();
  await requireOwnedSaleEntry(userId, id);
  await requireOwnedProduct(userId, input.productId);
  await db.update(salesEntries).set({ ...input, quantity: String(input.quantity), totalValue: String(input.totalValue), notes: input.notes || null }).where(and(eq(salesEntries.id, id), eq(salesEntries.userId, userId)));
}

export async function deleteSaleEntry(userId: number, id: number) {
  const db = await requireDb();
  await requireOwnedSaleEntry(userId, id);
  await db.delete(salesEntries).where(and(eq(salesEntries.id, id), eq(salesEntries.userId, userId)));
}

export async function listHistory(userId: number, range?: { startAt?: number; endAt?: number }) {
  const db = await requireDb();
  const buildCondition = (column: typeof productionEntries.occurredAt | typeof salesEntries.occurredAt) =>
    and(
      column === productionEntries.occurredAt ? eq(productionEntries.userId, userId) : eq(salesEntries.userId, userId),
      range?.startAt ? gte(column, range.startAt) : undefined,
      range?.endAt ? lte(column, range.endAt) : undefined,
    );
  const [production, sales] = await Promise.all([
    db.select({ id: productionEntries.id, productId: products.id, productName: products.name, quantity: productionEntries.quantity, totalValue: sql<string>`'0'`, occurredAt: productionEntries.occurredAt, notes: productionEntries.notes })
      .from(productionEntries).innerJoin(products, eq(productionEntries.productId, products.id)).where(buildCondition(productionEntries.occurredAt)),
    db.select({ id: salesEntries.id, productId: products.id, productName: products.name, quantity: salesEntries.quantity, totalValue: salesEntries.totalValue, occurredAt: salesEntries.occurredAt, notes: salesEntries.notes })
      .from(salesEntries).innerJoin(products, eq(salesEntries.productId, products.id)).where(buildCondition(salesEntries.occurredAt)),
  ]);
  return [
    ...production.map(item => ({ ...item, kind: "production" as const })),
    ...sales.map(item => ({ ...item, kind: "sale" as const })),
  ].sort((a, b) => b.occurredAt - a.occurredAt);
}

export async function upsertMonthlyGoal(userId: number, input: { monthKey: string; productionTarget: number; salesTarget: number; revenueTarget: number }) {
  const db = await requireDb();
  const values = { userId, monthKey: input.monthKey, productionTarget: String(input.productionTarget), salesTarget: String(input.salesTarget), revenueTarget: String(input.revenueTarget) };
  await db.insert(monthlyGoals).values(values).onDuplicateKeyUpdate({ set: values });
}

export async function getMonthlyGoal(userId: number, monthKey: string) {
  const db = await requireDb();
  const result = await db.select().from(monthlyGoals).where(and(eq(monthlyGoals.userId, userId), eq(monthlyGoals.monthKey, monthKey))).limit(1);
  return result[0];
}

export async function getDashboard(userId: number, input: { startAt: number; endAt: number; goalMonth: string }) {
  const db = await requireDb();
  const rangeCondition = (column: typeof productionEntries.occurredAt | typeof salesEntries.occurredAt) =>
    and(
      column === productionEntries.occurredAt ? eq(productionEntries.userId, userId) : eq(salesEntries.userId, userId),
      gte(column, input.startAt),
      lte(column, input.endAt),
    );
  const goalStart = Date.parse(`${input.goalMonth}-01T00:00:00.000Z`);
  const goalEnd = Date.parse(`${input.goalMonth}-01T00:00:00.000Z`);
  const goalEndDate = new Date(goalEnd);
  goalEndDate.setUTCMonth(goalEndDate.getUTCMonth() + 1);
  goalEndDate.setUTCDate(0);
  goalEndDate.setUTCHours(23, 59, 59, 999);

  const [production, sales, allProducts, goalProduction, goalSales, goal] = await Promise.all([
    db.select({ quantity: productionEntries.quantity, occurredAt: productionEntries.occurredAt, productId: productionEntries.productId }).from(productionEntries).where(rangeCondition(productionEntries.occurredAt)),
    db.select({ quantity: salesEntries.quantity, totalValue: salesEntries.totalValue, occurredAt: salesEntries.occurredAt, productId: salesEntries.productId }).from(salesEntries).where(rangeCondition(salesEntries.occurredAt)),
    listProducts(userId, true),
    db.select({ quantity: productionEntries.quantity, occurredAt: productionEntries.occurredAt }).from(productionEntries).where(and(eq(productionEntries.userId, userId), gte(productionEntries.occurredAt, goalStart), lte(productionEntries.occurredAt, goalEndDate.getTime()))),
    db.select({ quantity: salesEntries.quantity, totalValue: salesEntries.totalValue, occurredAt: salesEntries.occurredAt }).from(salesEntries).where(and(eq(salesEntries.userId, userId), gte(salesEntries.occurredAt, goalStart), lte(salesEntries.occurredAt, goalEndDate.getTime()))),
    getMonthlyGoal(userId, input.goalMonth),
  ]);

  const productMap = new Map(allProducts.map(product => [product.id, product.name]));
  const productTotals = new Map<string, { production: number; sales: number; revenue: number }>();
  production.forEach(item => {
    const name = productMap.get(item.productId) ?? "Produto removido";
    const current = productTotals.get(name) ?? { production: 0, sales: 0, revenue: 0 };
    current.production += Number(item.quantity);
    productTotals.set(name, current);
  });
  sales.forEach(item => {
    const name = productMap.get(item.productId) ?? "Produto removido";
    const current = productTotals.get(name) ?? { production: 0, sales: 0, revenue: 0 };
    current.sales += Number(item.quantity);
    current.revenue += Number(item.totalValue);
    productTotals.set(name, current);
  });
  const goalActuals = { production: sumQuantity(goalProduction), sales: sumQuantity(goalSales), revenue: sumRevenue(goalSales) };
  const targets = { production: goal?.productionTarget ?? "0", sales: goal?.salesTarget ?? "0", revenue: goal?.revenueTarget ?? "0" };

  return {
    totals: { production: sumQuantity(production), sales: sumQuantity(sales), revenue: sumRevenue(sales) },
    timeline: buildTimeline(production, sales, input.startAt, input.endAt),
    products: Array.from(productTotals.entries()).map(([name, values]) => ({ name, ...values })).sort((a, b) => b.revenue - a.revenue),
    goals: { monthKey: input.goalMonth, targets, actuals: goalActuals, progress: { production: calculateProgress(goalActuals.production, targets.production), sales: calculateProgress(goalActuals.sales, targets.sales), revenue: calculateProgress(goalActuals.revenue, targets.revenue) } },
  };
}
