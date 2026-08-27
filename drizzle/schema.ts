import { bigint, decimal, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const staffProfiles = mysqlTable("staffProfiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  appRole: mysqlEnum("appRole", ["manager", "supervisor", "seller", "print_operator", "finishing_operator", "shipping_operator"]).default("seller").notNull(),
  canSeeCosts: int("canSeeCosts").default(0).notNull(),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("staff_profile_user_unique").on(table.userId)]);

export const customers = mysqlTable("customers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  document: varchar("document", { length: 40 }),
  contactName: varchar("contactName", { length: 140 }),
  phone: varchar("phone", { length: 40 }),
  email: varchar("email", { length: 320 }),
  notes: varchar("notes", { length: 500 }),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const printProducts = mysqlTable("printProducts", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  description: varchar("description", { length: 500 }),
  defaultPrice: decimal("defaultPrice", { precision: 14, scale: 2 }).default("0").notNull(),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const finishes = mysqlTable("finishes", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  additionalPrice: decimal("additionalPrice", { precision: 14, scale: 2 }).default("0").notNull(),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const priceRules = mysqlTable("priceRules", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  productId: int("productId"),
  ruleType: mysqlEnum("ruleType", ["fixed", "per_square_meter", "per_unit"]).default("fixed").notNull(),
  amount: decimal("amount", { precision: 14, scale: 2 }).notNull(),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const materials = mysqlTable("materials", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  code: varchar("code", { length: 80 }),
  materialType: varchar("materialType", { length: 80 }).notNull(),
  unit: varchar("unit", { length: 24 }).default("m²").notNull(),
  stockQuantity: decimal("stockQuantity", { precision: 14, scale: 3 }).default("0").notNull(),
  width: decimal("width", { precision: 10, scale: 3 }),
  length: decimal("length", { precision: 10, scale: 3 }),
  costPerSquareMeter: decimal("costPerSquareMeter", { precision: 14, scale: 4 }).default("0").notNull(),
  wastePercent: decimal("wastePercent", { precision: 7, scale: 3 }).default("0").notNull(),
  supplier: varchar("supplier", { length: 180 }),
  minimumStock: decimal("minimumStock", { precision: 14, scale: 3 }).default("0").notNull(),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const serviceOrders = mysqlTable("serviceOrders", {
  id: int("id").autoincrement().primaryKey(),
  osNumber: varchar("osNumber", { length: 32 }).notNull().unique(),
  customerId: int("customerId").notNull(),
  productId: int("productId").notNull(),
  finishId: int("finishId"),
  materialId: int("materialId"),
  quantity: decimal("quantity", { precision: 14, scale: 2 }).notNull(),
  width: decimal("width", { precision: 10, scale: 3 }),
  height: decimal("height", { precision: 10, scale: 3 }),
  dueAt: bigint("dueAt", { mode: "number" }).notNull(),
  priority: mysqlEnum("priority", ["normal", "high", "urgent"]).default("normal").notNull(),
  channel: mysqlEnum("channel", ["comercial", "atendimento"]).default("comercial").notNull(),
  sellerId: int("sellerId").notNull(),
  quotedValue: decimal("quotedValue", { precision: 14, scale: 2 }).notNull(),
  materialCostSnapshot: decimal("materialCostSnapshot", { precision: 14, scale: 2 }).default("0").notNull(),
  productionStatus: mysqlEnum("productionStatus", ["new", "art", "print", "finishing", "completed"]).default("new").notNull(),
  shippingStatus: mysqlEnum("shippingStatus", ["waiting", "picking", "ready", "delivered"]).default("waiting").notNull(),
  notes: varchar("notes", { length: 1000 }),
  shippingResponsibleId: int("shippingResponsibleId"),
  deliveredAt: bigint("deliveredAt", { mode: "number" }),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const orderStageEvents = mysqlTable("orderStageEvents", {
  id: int("id").autoincrement().primaryKey(),
  serviceOrderId: int("serviceOrderId").notNull(),
  workflow: mysqlEnum("workflow", ["production", "shipping"]).notNull(),
  fromStage: varchar("fromStage", { length: 48 }),
  toStage: varchar("toStage", { length: 48 }).notNull(),
  responsibleId: int("responsibleId").notNull(),
  occurredAt: bigint("occurredAt", { mode: "number" }).notNull(),
  durationMinutes: int("durationMinutes").default(0).notNull(),
  note: varchar("note", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const materialConsumptions = mysqlTable("materialConsumptions", {
  id: int("id").autoincrement().primaryKey(),
  serviceOrderId: int("serviceOrderId").notNull(),
  materialId: int("materialId").notNull(),
  widthUsed: decimal("widthUsed", { precision: 10, scale: 3 }).notNull(),
  lengthUsed: decimal("lengthUsed", { precision: 10, scale: 3 }).notNull(),
  areaUsed: decimal("areaUsed", { precision: 14, scale: 4 }).notNull(),
  wastePercentSnapshot: decimal("wastePercentSnapshot", { precision: 7, scale: 3 }).notNull(),
  quantityDebited: decimal("quantityDebited", { precision: 14, scale: 4 }).notNull(),
  costPerSquareMeterSnapshot: decimal("costPerSquareMeterSnapshot", { precision: 14, scale: 4 }).notNull(),
  totalCost: decimal("totalCost", { precision: 14, scale: 2 }).notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const salesGoals = mysqlTable("salesGoals", {
  id: int("id").autoincrement().primaryKey(),
  sellerId: int("sellerId").notNull(),
  monthKey: varchar("monthKey", { length: 7 }).notNull(),
  targetValue: decimal("targetValue", { precision: 14, scale: 2 }).default("0").notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("sales_goals_seller_month_unique").on(table.sellerId, table.monthKey)]);

export const commissions = mysqlTable("commissions", {
  id: int("id").autoincrement().primaryKey(),
  sellerId: int("sellerId").notNull(),
  ratePercent: decimal("ratePercent", { precision: 7, scale: 3 }).default("0").notNull(),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("commission_seller_unique").on(table.sellerId)]);

export const businessSettings = mysqlTable("businessSettings", {
  id: int("id").autoincrement().primaryKey(),
  settingKey: varchar("settingKey", { length: 120 }).notNull().unique(),
  settingValue: text("settingValue").notNull(),
  updatedBy: int("updatedBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const activityLogs = mysqlTable("activityLogs", {
  id: int("id").autoincrement().primaryKey(),
  entityType: varchar("entityType", { length: 80 }).notNull(),
  entityId: int("entityId").notNull(),
  action: varchar("action", { length: 120 }).notNull(),
  beforeValue: text("beforeValue"),
  afterValue: text("afterValue"),
  actorId: int("actorId").notNull(),
  occurredAt: bigint("occurredAt", { mode: "number" }).notNull(),
});

export const calendarEvents = mysqlTable("calendarEvents", {
  id: int("id").autoincrement().primaryKey(),
  eventType: mysqlEnum("eventType", ["meeting", "training", "external_application"]).notNull(),
  eventDate: varchar("eventDate", { length: 10 }).notNull(),
  title: varchar("title", { length: 160 }),
  teams: text("teams"),
  operatorId: int("operatorId"),
  notes: varchar("notes", { length: 500 }),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// Tabelas legadas preservadas para impedir perda de dados durante a migração do painel anterior.
// Elas permanecem disponíveis até que uma migração explícita de dados seja planejada e aprovada.
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  sku: varchar("sku", { length: 80 }),
  unit: varchar("unit", { length: 24 }).default("unidades").notNull(),
  active: int("active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const productionEntries = mysqlTable("productionEntries", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  quantity: decimal("quantity", { precision: 14, scale: 2 }).notNull(),
  occurredAt: bigint("occurredAt", { mode: "number" }).notNull(),
  notes: varchar("notes", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const salesEntries = mysqlTable("salesEntries", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  quantity: decimal("quantity", { precision: 14, scale: 2 }).notNull(),
  totalValue: decimal("totalValue", { precision: 14, scale: 2 }).notNull(),
  occurredAt: bigint("occurredAt", { mode: "number" }).notNull(),
  notes: varchar("notes", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const monthlyGoals = mysqlTable("monthlyGoals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  monthKey: varchar("monthKey", { length: 7 }).notNull(),
  productionTarget: decimal("productionTarget", { precision: 14, scale: 2 }).default("0").notNull(),
  salesTarget: decimal("salesTarget", { precision: 14, scale: 2 }).default("0").notNull(),
  revenueTarget: decimal("revenueTarget", { precision: 14, scale: 2 }).default("0").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("monthly_goals_user_month_unique").on(table.userId, table.monthKey)]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type StaffProfile = typeof staffProfiles.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type PrintProduct = typeof printProducts.$inferSelect;
export type Material = typeof materials.$inferSelect;
export type ServiceOrder = typeof serviceOrders.$inferSelect;
