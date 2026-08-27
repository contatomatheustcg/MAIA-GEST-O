import { and, desc, eq, gte, inArray, lt, lte, ne, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  activityLogs, businessSettings, calendarEvents, commissions, customers, finishes, materials, materialConsumptions,
  orderStageEvents, priceRules, printProducts, salesGoals, serviceOrders, staffProfiles, users,
} from "../drizzle/schema";
import { getDb } from "./db";
import { assertSufficientStock, assertSupportedStage, calculateMaterialConsumption, canMoveProductionStage } from "./printLogic";
import { buildSupervisorAnalytics } from "./supervisorAnalytics";

export const APP_ROLES = ["manager", "supervisor", "seller", "print_operator", "finishing_operator", "shipping_operator"] as const;
export type AppRole = (typeof APP_ROLES)[number];
export type StaffAccess = { userId: number; appRole: AppRole; canSeeCosts: boolean; isSystemAdmin: boolean };

async function dbOrThrow() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível.");
  return db;
}

export async function getAccess(user: { id: number; role: string }): Promise<StaffAccess> {
  if (user.role === "admin") return { userId: user.id, appRole: "manager", canSeeCosts: true, isSystemAdmin: true };
  const db = await dbOrThrow();
  const profile = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, user.id)).limit(1);
  if (!profile[0]) return { userId: user.id, appRole: "seller", canSeeCosts: false, isSystemAdmin: false };
  return { userId: user.id, appRole: profile[0].appRole, canSeeCosts: Boolean(profile[0].canSeeCosts), isSystemAdmin: false };
}

export function requireRoles(access: StaffAccess, allowed: AppRole[]) {
  if (!allowed.includes(access.appRole)) throw new Error("Você não tem permissão para esta ação.");
}

async function logAction(entityType: string, entityId: number, action: string, actorId: number, beforeValue?: unknown, afterValue?: unknown) {
  const db = await dbOrThrow();
  await db.insert(activityLogs).values({ entityType, entityId, action, actorId, occurredAt: Date.now(), beforeValue: beforeValue ? JSON.stringify(beforeValue) : null, afterValue: afterValue ? JSON.stringify(afterValue) : null });
}

export async function listStaff(access?: StaffAccess) {
  const db = await dbOrThrow();
  const [people, profiles] = await Promise.all([db.select().from(users), db.select().from(staffProfiles)]);
  const profileMap = new Map(profiles.map(profile => [profile.userId, profile]));
  return people.filter(person => !access || ["manager", "supervisor"].includes(access.appRole) || person.id === access.userId).map(person => {
    const profile = profileMap.get(person.id);
    return { id: person.id, name: person.name || "Usuário sem nome", email: person.email || "", appRole: person.role === "admin" ? "manager" as AppRole : (profile?.appRole ?? "seller" as AppRole), canSeeCosts: person.role === "admin" || Boolean(profile?.canSeeCosts), active: profile?.active ?? 1 };
  });
}

export async function saveStaffProfile(access: StaffAccess, input: { userId: number; appRole: AppRole; canSeeCosts: boolean; active: boolean }) {
  requireRoles(access, ["manager"]);
  const db = await dbOrThrow();
  await db.insert(staffProfiles).values({ ...input, canSeeCosts: input.canSeeCosts ? 1 : 0, active: input.active ? 1 : 0 }).onDuplicateKeyUpdate({ set: { appRole: input.appRole, canSeeCosts: input.canSeeCosts ? 1 : 0, active: input.active ? 1 : 0 } });
  await logAction("staff_profile", input.userId, "updated", access.userId, undefined, input);
}

export async function listCustomers() { const db = await dbOrThrow(); return db.select().from(customers).where(eq(customers.active, 1)).orderBy(customers.name); }
export async function listPrintProducts() { const db = await dbOrThrow(); return db.select().from(printProducts).where(eq(printProducts.active, 1)).orderBy(printProducts.name); }
export async function listFinishes() { const db = await dbOrThrow(); return db.select().from(finishes).where(eq(finishes.active, 1)).orderBy(finishes.name); }
export async function listMaterials() { const db = await dbOrThrow(); return db.select().from(materials).orderBy(materials.name); }

export async function createCustomer(access: StaffAccess, input: { name: string; document?: string; contactName?: string; phone?: string; email?: string; notes?: string }) {
  requireRoles(access, ["manager", "supervisor", "seller"]);
  const db = await dbOrThrow();
  const result = await db.insert(customers).values({ ...input, document: input.document || null, contactName: input.contactName || null, phone: input.phone || null, email: input.email || null, notes: input.notes || null });
  const id = Number(result[0].insertId);
  await logAction("customer", id, "created", access.userId, undefined, input);
  return id;
}

export async function saveCustomerNotes(access: StaffAccess, input: { id: number; notes: string }) {
  requireRoles(access, ["manager", "supervisor", "seller"]);
  const db = await dbOrThrow();
  await db.update(customers).set({ notes: input.notes || null }).where(eq(customers.id, input.id));
  await logAction("customer", input.id, "notes_updated", access.userId, undefined, { notes: input.notes });
}

export async function savePrintProduct(access: StaffAccess, input: { id?: number; name: string; description?: string; defaultPrice: number; active?: boolean }) {
  requireRoles(access, ["manager", "supervisor"]);
  const db = await dbOrThrow();
  const values = { name: input.name, description: input.description || null, defaultPrice: String(input.defaultPrice), active: input.active === false ? 0 : 1 };
  if (input.id) { await db.update(printProducts).set(values).where(eq(printProducts.id, input.id)); await logAction("print_product", input.id, "updated", access.userId, undefined, values); return input.id; }
  const result = await db.insert(printProducts).values(values);
  const id = Number(result[0].insertId); await logAction("print_product", id, "created", access.userId, undefined, values); return id;
}

export async function saveFinish(access: StaffAccess, input: { id?: number; name: string; additionalPrice: number; active?: boolean }) {
  requireRoles(access, ["manager", "supervisor"]);
  const db = await dbOrThrow();
  const values = { name: input.name, additionalPrice: String(input.additionalPrice), active: input.active === false ? 0 : 1 };
  if (input.id) { await db.update(finishes).set(values).where(eq(finishes.id, input.id)); return input.id; }
  const result = await db.insert(finishes).values(values); return Number(result[0].insertId);
}

export async function saveMaterial(access: StaffAccess, input: { id?: number; name: string; code?: string; materialType: string; unit: string; stockQuantity: number; width?: number; length?: number; costPerSquareMeter: number; wastePercent: number; supplier?: string; minimumStock: number; active?: boolean }) {
  requireRoles(access, ["manager", "supervisor"]);
  const db = await dbOrThrow();
  const values = { name: input.name, code: input.code || null, materialType: input.materialType, unit: input.unit, stockQuantity: String(input.stockQuantity), width: input.width ? String(input.width) : null, length: input.length ? String(input.length) : null, costPerSquareMeter: String(input.costPerSquareMeter), wastePercent: String(input.wastePercent), supplier: input.supplier || null, minimumStock: String(input.minimumStock), active: input.active === false ? 0 : 1 };
  if (input.id) { await db.update(materials).set(values).where(eq(materials.id, input.id)); await logAction("material", input.id, "updated", access.userId, undefined, values); return input.id; }
  const result = await db.insert(materials).values(values); const id = Number(result[0].insertId); await logAction("material", id, "created", access.userId, undefined, values); return id;
}

type CreateOrderInput = { customerId: number; productId: number; finishId?: number; materialId?: number; quantity: number; width?: number; height?: number; dueAt: number; priority: "normal" | "high" | "urgent"; channel?: "comercial" | "atendimento"; sellerId?: number; quotedValue: number; notes?: string };

export async function createServiceOrder(access: StaffAccess, input: CreateOrderInput) {
  requireRoles(access, ["manager", "supervisor", "seller"]);
  const db = await dbOrThrow();
  const sellerId = access.appRole === "seller" ? access.userId : (input.sellerId ?? access.userId);
  const material = input.materialId ? (await db.select().from(materials).where(eq(materials.id, input.materialId)).limit(1))[0] : undefined;
  if (input.materialId && !material) throw new Error("Material não encontrado.");
  const area = Number(input.width ?? 0) * Number(input.height ?? 0) * input.quantity;
  const cost = material ? area * Number(material.costPerSquareMeter) * (1 + Number(material.wastePercent) / 100) : 0;
  const osNumber = `OS-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
  const result = await db.insert(serviceOrders).values({ osNumber, customerId: input.customerId, productId: input.productId, finishId: input.finishId || null, materialId: input.materialId || null, quantity: String(input.quantity), width: input.width ? String(input.width) : null, height: input.height ? String(input.height) : null, dueAt: input.dueAt, priority: input.priority, channel: input.channel ?? "comercial", sellerId, quotedValue: String(input.quotedValue), materialCostSnapshot: String(cost), notes: input.notes || null, createdBy: access.userId });
  const id = Number(result[0].insertId);
  await db.insert(orderStageEvents).values({ serviceOrderId: id, workflow: "production", toStage: "new", responsibleId: access.userId, occurredAt: Date.now(), durationMinutes: 0, note: "OS criada" });
  await logAction("service_order", id, "created", access.userId, undefined, { osNumber, ...input, sellerId });
  return { id, osNumber };
}

export async function listServiceOrders(access: StaffAccess, input?: { productionStatus?: string; shippingStatus?: string; search?: string }) {
  const db = await dbOrThrow();
  const operatorScope = access.appRole === "print_operator" ? inArray(serviceOrders.productionStatus, ["art", "print"]) : access.appRole === "finishing_operator" ? eq(serviceOrders.productionStatus, "finishing") : access.appRole === "shipping_operator" ? and(eq(serviceOrders.productionStatus, "completed"), ne(serviceOrders.shippingStatus, "delivered")) : undefined;
  const conditions = [input?.productionStatus ? eq(serviceOrders.productionStatus, input.productionStatus as never) : undefined, input?.shippingStatus ? eq(serviceOrders.shippingStatus, input.shippingStatus as never) : undefined, access.appRole === "seller" ? eq(serviceOrders.sellerId, access.userId) : undefined, operatorScope].filter(Boolean) as ReturnType<typeof eq>[];
  const orders = await db.select().from(serviceOrders).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(serviceOrders.updatedAt));
  const [customerRows, productRows, finishRows, materialRows, staff] = await Promise.all([listCustomers(), listPrintProducts(), listFinishes(), listMaterials(), listStaff(access)]);
  const customerMap = new Map(customerRows.map(item => [item.id, item.name])); const productMap = new Map(productRows.map(item => [item.id, item.name])); const finishMap = new Map(finishRows.map(item => [item.id, item.name])); const materialMap = new Map(materialRows.map(item => [item.id, item.name])); const staffMap = new Map(staff.map(item => [item.id, item.name]));
  return orders.filter(order => !input?.search || `${order.osNumber} ${customerMap.get(order.customerId) || ""} ${productMap.get(order.productId) || ""}`.toLowerCase().includes(input.search.toLowerCase())).map(order => ({ ...order, customerName: customerMap.get(order.customerId) || "Cliente", productName: productMap.get(order.productId) || "Produto", finishName: order.finishId ? finishMap.get(order.finishId) || "" : "", materialName: order.materialId ? materialMap.get(order.materialId) || "" : "", sellerName: staffMap.get(order.sellerId) || "Vendedor", delayed: order.dueAt < Date.now() && order.productionStatus !== "completed" }));
}

const productionStages = ["new", "art", "print", "finishing", "completed"] as const;
const shippingStages = ["waiting", "picking", "ready", "delivered"] as const;

export async function moveOrderStage(access: StaffAccess, input: { id: number; workflow: "production" | "shipping"; toStage: string; note?: string }) {
  const db = await dbOrThrow();
  const order = (await db.select().from(serviceOrders).where(eq(serviceOrders.id, input.id)).limit(1))[0];
  if (!order) throw new Error("OS não encontrada.");
  assertSupportedStage(input.workflow, input.toStage);
  const sourceStage = input.workflow === "production" ? order.productionStatus : order.shippingStatus;
  if (input.workflow === "production") {
    if (!canMoveProductionStage(access.appRole, sourceStage)) throw new Error("Você só pode movimentar OS da etapa autorizada para o seu perfil.");
    requireRoles(access, ["manager", "supervisor", "print_operator", "finishing_operator"]);
  } else {
    if (order.productionStatus !== "completed") throw new Error("A produção da OS precisa estar concluída antes de movimentar a expedição.");
    requireRoles(access, ["manager", "supervisor", "shipping_operator"]);
  }
  const lastEvent = (await db.select().from(orderStageEvents).where(and(eq(orderStageEvents.serviceOrderId, order.id), eq(orderStageEvents.workflow, input.workflow))).orderBy(desc(orderStageEvents.occurredAt)).limit(1))[0];
  const durationMinutes = lastEvent ? Math.max(0, Math.round((Date.now() - lastEvent.occurredAt) / 60_000)) : 0;
  if (input.workflow === "production") await db.update(serviceOrders).set({ productionStatus: input.toStage as typeof order.productionStatus }).where(eq(serviceOrders.id, order.id));
  else await db.update(serviceOrders).set({ shippingStatus: input.toStage as typeof order.shippingStatus, shippingResponsibleId: access.userId, deliveredAt: input.toStage === "delivered" ? Date.now() : null }).where(eq(serviceOrders.id, order.id));
  await db.insert(orderStageEvents).values({ serviceOrderId: order.id, workflow: input.workflow, fromStage: sourceStage, toStage: input.toStage, responsibleId: access.userId, occurredAt: Date.now(), durationMinutes, note: input.note || null });
  await logAction("service_order", order.id, `${input.workflow}_moved`, access.userId, { stage: sourceStage }, { stage: input.toStage });
}

export async function consumeMaterial(access: StaffAccess, input: { serviceOrderId: number; materialId: number; widthUsed: number; lengthUsed: number }) {
  requireRoles(access, ["manager", "supervisor", "print_operator"]);
  const db = await dbOrThrow();
  const material = (await db.select().from(materials).where(eq(materials.id, input.materialId)).limit(1))[0];
  if (!material) throw new Error("Material não encontrado.");
  const calculation = calculateMaterialConsumption(input.widthUsed, input.lengthUsed, Number(material.wastePercent), Number(material.costPerSquareMeter));
  const { area, quantityDebited: debit, totalCost } = calculation;
  assertSufficientStock(Number(material.stockQuantity), debit);
  await db.insert(materialConsumptions).values({ serviceOrderId: input.serviceOrderId, materialId: input.materialId, widthUsed: String(input.widthUsed), lengthUsed: String(input.lengthUsed), areaUsed: String(area), wastePercentSnapshot: material.wastePercent, quantityDebited: String(debit), costPerSquareMeterSnapshot: material.costPerSquareMeter, totalCost: String(totalCost), createdBy: access.userId });
  await db.update(materials).set({ stockQuantity: sql`${materials.stockQuantity} - ${debit}` }).where(eq(materials.id, material.id));
  await db.update(serviceOrders).set({ materialCostSnapshot: sql`${serviceOrders.materialCostSnapshot} + ${totalCost}` }).where(eq(serviceOrders.id, input.serviceOrderId));
  await logAction("material_consumption", input.serviceOrderId, "consumed", access.userId, { materialId: material.id, stock: material.stockQuantity }, { area, debit, totalCost });
  return { area, debit, totalCost };
}

export async function saveSalesGoal(access: StaffAccess, input: { sellerId: number; monthKey: string; targetValue: number }) {
  requireRoles(access, ["manager", "supervisor"]);
  const db = await dbOrThrow();
  const values = { sellerId: input.sellerId, monthKey: input.monthKey, targetValue: String(input.targetValue), createdBy: access.userId };
  await db.insert(salesGoals).values(values).onDuplicateKeyUpdate({ set: { targetValue: values.targetValue, createdBy: values.createdBy } });
  await logAction("sales_goal", input.sellerId, "updated", access.userId, undefined, input);
}

export async function listCommissions(access: StaffAccess) { requireRoles(access, ["manager", "supervisor"]); const db = await dbOrThrow(); return db.select().from(commissions).orderBy(desc(commissions.updatedAt)); }
export async function saveCommission(access: StaffAccess, input: { sellerId: number; ratePercent: number; active: boolean }) { requireRoles(access, ["manager", "supervisor"]); const db = await dbOrThrow(); const values = { sellerId: input.sellerId, ratePercent: String(input.ratePercent), active: input.active ? 1 : 0 }; await db.insert(commissions).values(values).onDuplicateKeyUpdate({ set: values }); await logAction("commission", input.sellerId, "updated", access.userId, undefined, input); }
export async function listPriceRules(access: StaffAccess) { requireRoles(access, ["manager", "supervisor"]); const db = await dbOrThrow(); return db.select().from(priceRules).orderBy(desc(priceRules.updatedAt)); }
export async function savePriceRule(access: StaffAccess, input: { name: string; productId?: number; ruleType: "fixed" | "per_square_meter" | "per_unit"; amount: number; active: boolean }) { requireRoles(access, ["manager", "supervisor"]); const db = await dbOrThrow(); const result = await db.insert(priceRules).values({ name: input.name, productId: input.productId || null, ruleType: input.ruleType, amount: String(input.amount), active: input.active ? 1 : 0 }); const id = Number(result[0].insertId); await logAction("price_rule", id, "created", access.userId, undefined, input); return id; }

export async function getPrintDashboard(access: StaffAccess) {
  const now = Date.now(); const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const orders = await listServiceOrders(access);
  const materialRows = await listMaterials();
  const scopeOrders = access.appRole === "seller" ? orders.filter(order => order.sellerId === access.userId) : orders;
  const monthOrders = scopeOrders.filter(order => order.createdAt.getTime() >= monthStart.getTime());
  const sales = monthOrders.reduce((sum, order) => sum + Number(order.quotedValue), 0);
  const inProduction = scopeOrders.filter(order => order.productionStatus !== "completed").length;
  const waitingShipping = scopeOrders.filter(order => order.productionStatus === "completed" && order.shippingStatus !== "delivered").length;
  const late = scopeOrders.filter(order => order.delayed).length;
  const lowMaterials = materialRows.filter(material => Number(material.stockQuantity) <= Number(material.minimumStock));
  const staff = await listStaff(access);
  const sellerRows = staff.filter(person => person.appRole === "seller");
  const monthKey = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, "0")}`;
  const db = await dbOrThrow();
  const goals = await db.select().from(salesGoals).where(eq(salesGoals.monthKey, monthKey));
  const goalMap = new Map(goals.map(goal => [goal.sellerId, Number(goal.targetValue)]));
  const ranking = sellerRows.map(seller => { const total = monthOrders.filter(order => order.sellerId === seller.id).reduce((sum, order) => sum + Number(order.quotedValue), 0); const target = goalMap.get(seller.id) ?? 0; return { ...seller, total, target, progress: target ? Math.min(100, total / target * 100) : 0 }; }).sort((a, b) => b.total - a.total);
  const supervisorAnalytics = buildSupervisorAnalytics(scopeOrders, ranking, new Date(now));
  const channels = ["comercial", "atendimento"] as const;
  const channelBreakdown = channels.map(channel => { const channelOrders = monthOrders.filter(order => order.channel === channel); return { channel, count: channelOrders.length, total: channelOrders.reduce((sum, order) => sum + Number(order.quotedValue), 0) }; });
  return { access, metrics: { sales, inProduction, waitingShipping, late, openOrders: scopeOrders.filter(order => order.shippingStatus !== "delivered").length }, lowMaterials: lowMaterials.map(material => ({ id: material.id, name: material.name, stock: Number(material.stockQuantity), minimum: Number(material.minimumStock) })), recentOrders: scopeOrders.slice(0, 8), ranking, channelBreakdown, ...supervisorAnalytics, productionCounts: productionStages.map(stage => ({ stage, count: scopeOrders.filter(order => order.productionStatus === stage).length })), shippingCounts: shippingStages.map(stage => ({ stage, count: scopeOrders.filter(order => order.productionStatus === "completed" && order.shippingStatus === stage).length })) };
}

export async function listActivity(access: StaffAccess) { requireRoles(access, ["manager", "supervisor"]); const db = await dbOrThrow(); return db.select().from(activityLogs).orderBy(desc(activityLogs.occurredAt)).limit(80); }
export async function getSettings(access: StaffAccess) { requireRoles(access, ["manager", "supervisor"]); const db = await dbOrThrow(); return db.select().from(businessSettings).orderBy(businessSettings.settingKey); }
export async function saveSetting(access: StaffAccess, input: { settingKey: string; settingValue: string }) { requireRoles(access, ["manager"]); const db = await dbOrThrow(); await db.insert(businessSettings).values({ ...input, updatedBy: access.userId }).onDuplicateKeyUpdate({ set: { settingValue: input.settingValue, updatedBy: access.userId } }); await logAction("setting", 0, "updated", access.userId, undefined, input); }

// Etapas contadas na carga do dia do calendário: só o que está fisicamente no
// chão de fábrica (impressão/acabamento). "Novo"/"Arte" ainda não pesam, e ao
// virar "completed" a OS sai da conta (vai para expedição).
const CALENDAR_WORKLOAD_STAGES = ["print", "finishing"] as const;
const CALENDAR_ORANGE_KEY = "calendario_limite_laranja";
const CALENDAR_RED_KEY = "calendario_limite_vermelho";
const DEFAULT_ORANGE_LIMIT = 4;
const DEFAULT_RED_LIMIT = 7;

function severityOf(color: "green" | "orange" | "red") {
  return color === "red" ? 2 : color === "orange" ? 1 : 0;
}

export async function getCalendarMonth(access: StaffAccess, monthKey: string) {
  const db = await dbOrThrow();
  const [year, month] = monthKey.split("-").map(Number);
  const startAt = new Date(year, month - 1, 1, 0, 0, 0, 0).getTime();
  const endAt = new Date(year, month, 0, 23, 59, 59, 999).getTime();
  const daysInMonth = new Date(year, month, 0).getDate();

  const [workloadOrders, events, settings, staff] = await Promise.all([
    db.select({ id: serviceOrders.id, osNumber: serviceOrders.osNumber, customerId: serviceOrders.customerId, productId: serviceOrders.productId, dueAt: serviceOrders.dueAt, priority: serviceOrders.priority })
      .from(serviceOrders)
      .where(and(gte(serviceOrders.dueAt, startAt), lte(serviceOrders.dueAt, endAt), inArray(serviceOrders.productionStatus, CALENDAR_WORKLOAD_STAGES))),
    db.select().from(calendarEvents).where(and(gte(calendarEvents.eventDate, `${monthKey}-01`), lte(calendarEvents.eventDate, `${monthKey}-31`))),
    db.select().from(businessSettings).where(inArray(businessSettings.settingKey, [CALENDAR_ORANGE_KEY, CALENDAR_RED_KEY])),
    listStaff(access),
  ]);

  const [customerRows, productRows] = await Promise.all([listCustomers(), listPrintProducts()]);
  const customerMap = new Map(customerRows.map(item => [item.id, item.name]));
  const productMap = new Map(productRows.map(item => [item.id, item.name]));
  const staffMap = new Map(staff.map(item => [item.id, item.name]));

  const settingsMap = new Map(settings.map(item => [item.settingKey, item.settingValue]));
  const orangeLimit = Number(settingsMap.get(CALENDAR_ORANGE_KEY)) || DEFAULT_ORANGE_LIMIT;
  const redLimit = Number(settingsMap.get(CALENDAR_RED_KEY)) || DEFAULT_RED_LIMIT;

  const toDateKey = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10);
  const ordersWithNames = workloadOrders.map(order => ({ ...order, customerName: customerMap.get(order.customerId) || "Cliente", productName: productMap.get(order.productId) || "Produto", dateKey: toDateKey(order.dueAt) }));

  const absentByDay = new Map<string, Set<number>>();
  for (const event of events) {
    if (event.eventType === "external_application" && event.operatorId) {
      if (!absentByDay.has(event.eventDate)) absentByDay.set(event.eventDate, new Set());
      absentByDay.get(event.eventDate)!.add(event.operatorId);
    }
  }

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const dateKey = `${monthKey}-${String(i + 1).padStart(2, "0")}`;
    const osCount = ordersWithNames.filter(order => order.dateKey === dateKey).length;
    const absentCount = absentByDay.get(dateKey)?.size ?? 0;
    const osColor = osCount >= redLimit ? "red" : osCount >= orangeLimit ? "orange" : "green";
    const absenceColor = absentCount >= 2 ? "red" : absentCount === 1 ? "orange" : "green";
    const color = severityOf(osColor) >= severityOf(absenceColor) ? osColor : absenceColor;
    return { date: dateKey, osCount, absentCount, color };
  });

  return {
    days,
    thresholds: { orange: orangeLimit, red: redLimit },
    orders: ordersWithNames.map(({ id, osNumber, customerName, productName, dueAt, priority, dateKey }) => ({ id, osNumber, customerName, productName, dueAt, priority, dateKey })),
    events: events.map(event => ({ id: event.id, eventType: event.eventType, eventDate: event.eventDate, title: event.title, notes: event.notes, teams: event.teams ? (JSON.parse(event.teams) as string[]) : [], operatorId: event.operatorId, operatorName: event.operatorId ? staffMap.get(event.operatorId) || "Operador" : undefined })),
  };
}

type CalendarEventInput = { eventType: "meeting" | "training" | "external_application"; eventDate: string; title?: string; teams?: string[]; operatorId?: number; notes?: string };

export async function saveCalendarEvent(access: StaffAccess, input: CalendarEventInput) {
  requireRoles(access, ["manager", "supervisor"]);
  const db = await dbOrThrow();
  const values = { eventType: input.eventType, eventDate: input.eventDate, title: input.title || null, teams: input.teams && input.teams.length ? JSON.stringify(input.teams) : null, operatorId: input.operatorId || null, notes: input.notes || null, createdBy: access.userId };
  const result = await db.insert(calendarEvents).values(values);
  const id = Number(result[0].insertId);
  await logAction("calendar_event", id, "created", access.userId, undefined, values);
  return id;
}

export async function deleteCalendarEvent(access: StaffAccess, id: number) {
  requireRoles(access, ["manager", "supervisor"]);
  const db = await dbOrThrow();
  await db.delete(calendarEvents).where(eq(calendarEvents.id, id));
  await logAction("calendar_event", id, "deleted", access.userId);
}
