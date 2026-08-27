export type QuantityRecord = {
  quantity: string | number;
  occurredAt: number;
};

export type RevenueRecord = QuantityRecord & {
  totalValue?: string | number;
};

const toNumber = (value: string | number | undefined) => Number(value ?? 0);

export function sumQuantity(records: QuantityRecord[]) {
  return records.reduce((total, record) => total + toNumber(record.quantity), 0);
}

export function sumRevenue(records: RevenueRecord[]) {
  return records.reduce((total, record) => total + toNumber(record.totalValue), 0);
}

export function buildTimeline(
  production: QuantityRecord[],
  sales: QuantityRecord[],
  startAt: number,
  endAt: number,
) {
  const values = new Map<string, { production: number; sales: number }>();
  const cursor = new Date(startAt);
  cursor.setUTCHours(0, 0, 0, 0);
  const end = new Date(endAt);
  end.setUTCHours(0, 0, 0, 0);

  while (cursor.getTime() <= end.getTime()) {
    values.set(cursor.toISOString().slice(0, 10), { production: 0, sales: 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const add = (records: QuantityRecord[], key: "production" | "sales") => {
    records.forEach(record => {
      const dateKey = new Date(record.occurredAt).toISOString().slice(0, 10);
      const existing = values.get(dateKey);
      if (existing) existing[key] += toNumber(record.quantity);
    });
  };

  add(production, "production");
  add(sales, "sales");

  return Array.from(values.entries()).map(([date, value]) => ({
    date,
    label: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)),
    ...value,
  }));
}

export function calculateProgress(actual: number, target: string | number) {
  const numericTarget = toNumber(target);
  if (numericTarget <= 0) return 0;
  return Math.min((actual / numericTarget) * 100, 100);
}
