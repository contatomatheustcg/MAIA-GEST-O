export const toDateInput = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10);

export const fromDateInput = (value: string) => Date.parse(`${value}T12:00:00`);

export const startOfDateInput = (value: string) => Date.parse(`${value}T00:00:00`);

export const endOfDateInput = (value: string) => Date.parse(`${value}T23:59:59.999`);

export const currentMonthKey = () => new Date().toISOString().slice(0, 7);

export function monthBounds(monthKey: string) {
  const startAt = Date.parse(`${monthKey}-01T00:00:00.000Z`);
  const endDate = new Date(startAt);
  endDate.setUTCMonth(endDate.getUTCMonth() + 1);
  endDate.setUTCDate(0);
  endDate.setUTCHours(23, 59, 59, 999);
  return { startAt, endAt: endDate.getTime() };
}

export const formatCurrency = (value: string | number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));

export const formatQuantity = (value: string | number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(Number(value));
