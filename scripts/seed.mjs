// Popula o banco com um usuário de demonstração e dados de exemplo.
// Uso: node scripts/seed.mjs
import "dotenv/config";
import mysql from "mysql2/promise";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL não encontrado. Confira se o arquivo .env existe na raiz do projeto.");
  process.exit(1);
}

const ownerOpenId = process.env.OWNER_OPEN_ID || "preview-owner";
const conn = await mysql.createConnection(connectionString);
const now = Date.now();
const day = 86_400_000;

async function insert(table, rows) {
  for (const row of rows) {
    const keys = Object.keys(row);
    const values = Object.values(row);
    const sql = `INSERT INTO \`${table}\` (${keys.map(k => `\`${k}\``).join(",")}) VALUES (${keys.map(() => "?").join(",")})`;
    const [res] = await conn.execute(sql, values);
    row.id = res.insertId;
  }
  return rows;
}

const [existing] = await conn.execute("SELECT id FROM users WHERE openId = ?", [ownerOpenId]);
if (existing.length > 0) {
  console.log(`Usuário "${ownerOpenId}" já existe — banco já parece estar populado. Nada a fazer.`);
  await conn.end();
  process.exit(0);
}

// Usuário dono (gestor) — o mesmo openId usado por scripts/gen-dev-token.mjs
const [ownerRes] = await conn.execute(
  "INSERT INTO users (openId, name, email, loginMethod, role, lastSignedIn) VALUES (?,?,?,?,?,NOW())",
  [ownerOpenId, "Usuário Demo", "demo@grafica.com", "email", "admin"]
);
const ownerId = ownerRes.insertId;
await conn.execute("INSERT INTO staffProfiles (userId, appRole, canSeeCosts, active) VALUES (?,?,?,?)", [ownerId, "manager", 1, 1]);

// Vendedores de exemplo
const [sellerRes] = await conn.execute(
  "INSERT INTO users (openId, name, email, loginMethod, role, lastSignedIn) VALUES (?,?,?,?,?,NOW())",
  ["seller-demo-1", "Marina Duarte", "marina@grafica.com", "email", "user"]
);
const sellerId = sellerRes.insertId;
await conn.execute("INSERT INTO staffProfiles (userId, appRole, canSeeCosts, active) VALUES (?,?,?,?)", [sellerId, "seller", 0, 1]);

const [sellerRes2] = await conn.execute(
  "INSERT INTO users (openId, name, email, loginMethod, role, lastSignedIn) VALUES (?,?,?,?,?,NOW())",
  ["seller-demo-2", "Rafael Nunes", "rafael@grafica.com", "email", "user"]
);
const sellerId2 = sellerRes2.insertId;
await conn.execute("INSERT INTO staffProfiles (userId, appRole, canSeeCosts, active) VALUES (?,?,?,?)", [sellerId2, "seller", 0, 1]);

const customers = await insert("customers", [
  { name: "Padaria Sabor & Cia", document: "12.345.678/0001-90", contactName: "João Mendes", phone: "(81) 99888-1122", email: "joao@saborcia.com.br", active: 1 },
  { name: "Studio Vértice Arquitetura", document: "98.765.432/0001-11", contactName: "Camila Rocha", phone: "(81) 99777-3344", email: "camila@verticearq.com", active: 1 },
  { name: "Farmácia Bem Estar", document: "45.678.912/0001-33", contactName: "Paulo Lima", phone: "(81) 99666-5566", email: "paulo@bemestar.com", active: 1 },
]);

const printProducts = await insert("printProducts", [
  { name: "Banner Lona 440g", description: "Banner em lona com acabamento em ilhós", defaultPrice: "180.00", active: 1 },
  { name: "Cartão de Visita 4x0", description: "Cartão de visita couché 300g", defaultPrice: "90.00", active: 1 },
  { name: "Adesivo Vinil Recorte", description: "Adesivo em vinil com recorte eletrônico", defaultPrice: "45.00", active: 1 },
]);

const finishes = await insert("finishes", [
  { name: "Laminação Fosca", additionalPrice: "25.00", active: 1 },
  { name: "Ilhós", additionalPrice: "15.00", active: 1 },
]);

const materials = await insert("materials", [
  { name: "Lona 440g", code: "LON-440", materialType: "lona", unit: "m²", stockQuantity: "320.000", width: "1.600", length: "50.000", costPerSquareMeter: "12.5000", wastePercent: "8.000", supplier: "Distribuidora Print Sul", minimumStock: "50.000", active: 1 },
  { name: "Couché 300g", code: "COU-300", materialType: "papel", unit: "folhas", stockQuantity: "4200.000", costPerSquareMeter: "0.4500", wastePercent: "3.000", supplier: "Papelaria Central", minimumStock: "500.000", active: 1 },
  { name: "Vinil Adesivo", code: "VIN-100", materialType: "vinil", unit: "m²", stockQuantity: "18.000", width: "1.220", length: "25.000", costPerSquareMeter: "9.8000", wastePercent: "6.000", supplier: "Distribuidora Print Sul", minimumStock: "20.000", active: 1 },
]);

const stages = ["new", "art", "print", "finishing", "completed"];
const shippingStatuses = ["waiting", "waiting", "picking", "ready", "delivered"];
const priorities = ["normal", "high", "urgent", "normal", "normal"];
const serviceOrders = [];
for (let i = 0; i < 10; i++) {
  const customer = customers[i % customers.length];
  const product = printProducts[i % printProducts.length];
  const stageIdx = i % stages.length;
  const seller = i % 2 === 0 ? sellerId : sellerId2;
  const dueAt = now + (i - 3) * day;
  serviceOrders.push({
    osNumber: `OS-${String(1000 + i)}`,
    customerId: customer.id,
    productId: product.id,
    finishId: finishes[i % finishes.length].id,
    materialId: materials[i % materials.length].id,
    quantity: String(5 + i * 3),
    width: "1.200",
    height: "0.800",
    dueAt,
    priority: priorities[stageIdx],
    sellerId: seller,
    quotedValue: String((180 + i * 45).toFixed(2)),
    materialCostSnapshot: String((30 + i * 6).toFixed(2)),
    productionStatus: stages[stageIdx],
    shippingStatus: shippingStatuses[stageIdx],
    notes: null,
    shippingResponsibleId: stageIdx >= 2 ? ownerId : null,
    deliveredAt: stageIdx === 4 ? now - day : null,
    createdBy: ownerId,
  });
}
await insert("serviceOrders", serviceOrders);

const monthKey = new Date().toISOString().slice(0, 7);
await insert("salesGoals", [
  { sellerId, monthKey, targetValue: "12000.00", createdBy: ownerId },
  { sellerId: sellerId2, monthKey, targetValue: "15000.00", createdBy: ownerId },
]);

await insert("commissions", [
  { sellerId, ratePercent: "5.000", active: 1 },
  { sellerId: sellerId2, ratePercent: "6.500", active: 1 },
]);

const legacyProducts = await insert("products", [
  { userId: ownerId, name: "Banner Lona 440g", sku: "BAN-440", unit: "unidades", active: 1 },
  { userId: ownerId, name: "Cartão de Visita", sku: "CV-300", unit: "unidades", active: 1 },
]);
const productionEntries = [];
const salesEntries = [];
for (let i = 0; i < 12; i++) {
  const p = legacyProducts[i % legacyProducts.length];
  const occurredAt = now - i * day;
  productionEntries.push({ userId: ownerId, productId: p.id, quantity: String(20 + i * 2), occurredAt, notes: null });
  salesEntries.push({ userId: ownerId, productId: p.id, quantity: String(15 + i), totalValue: String((15 + i) * 12.5), occurredAt, notes: null });
}
await insert("productionEntries", productionEntries);
await insert("salesEntries", salesEntries);
await insert("monthlyGoals", [{ userId: ownerId, monthKey, productionTarget: "500.00", salesTarget: "400.00", revenueTarget: "6000.00" }]);

console.log("Seed concluído com sucesso!");
console.log(`Usuário de demonstração criado: openId="${ownerOpenId}" (papel: gestor/admin)`);
console.log("Agora rode: node scripts/gen-dev-token.mjs");
await conn.end();
