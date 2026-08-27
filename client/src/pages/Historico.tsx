import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { CardSkeleton } from "@/components/dashboard/CardSkeleton";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, CalendarClock, Download, History, ShoppingCart } from "lucide-react";
import { useMemo, useState } from "react";

interface CsvRow {
  osNumber: string;
  customerName: string;
  sellerName: string;
  productionStatus: string;
  priority: string;
  dueAt: number;
  quotedValue: string | number;
  createdAt: Date;
}

function toCsvValue(value: string | number) {
  const text = String(value);
  return text.includes(",") || text.includes('"') ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(orders: CsvRow[]) {
  const header = ["OS", "Cliente", "Vendedor", "Produção", "Prioridade", "Prazo", "Valor", "Criado em"];
  const rows = orders.map(order => [
    order.osNumber, order.customerName, order.sellerName, order.productionStatus, order.priority,
    new Intl.DateTimeFormat("pt-BR").format(new Date(order.dueAt)),
    Number(order.quotedValue).toFixed(2),
    new Intl.DateTimeFormat("pt-BR").format(order.createdAt),
  ]);
  const csv = [header, ...rows].map(row => row.map(toCsvValue).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = `historico-comercial-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Historico() {
  const { data: orders = [], isLoading } = trpc.print.orders.list.useQuery();
  const [priority, setPriority] = useState("all");
  const [deadline, setDeadline] = useState("all");

  const filtered = useMemo(() => orders.filter(order =>
    (priority === "all" || order.priority === priority) &&
    (deadline === "all" || (deadline === "late" && order.delayed) || (deadline === "onTime" && !order.delayed))
  ).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()), [orders, priority, deadline]);

  const now = Date.now();
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const sevenDaysAgo = now - 7 * 86_400_000;
  const today = filtered.filter(order => order.createdAt.getTime() >= startOfToday.getTime());
  const last7Days = filtered.filter(order => order.createdAt.getTime() >= sevenDaysAgo);
  const volume7Dias = last7Days.reduce((sum, order) => sum + Number(order.quotedValue), 0);
  const atrasadas = filtered.filter(order => order.delayed);

  const groups = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const order of filtered) {
      const key = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(order.createdAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(order);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return <div className="relative isolate space-y-6 overflow-hidden">
    <div className="plane plane-blue -right-10 top-6 h-40 w-80 rounded-[2.5rem] opacity-55" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
      <div className="plane plane-teal -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><History className="h-4 w-4" />Comercial</p>
          <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Histórico de atividade</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Linha do tempo das Ordens de Serviço emitidas, agrupadas por dia.</p>
        </div>
        <Button variant="outline" className="bg-white/75" disabled={!filtered.length} onClick={() => downloadCsv(filtered)}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
      </div>
      <div className="relative mt-5 flex flex-wrap gap-3">
        <select className="h-10 rounded-md border bg-white/80 px-3 text-sm" value={priority} onChange={event => setPriority(event.target.value)}>
          <option value="all">Todas as prioridades</option>
          <option value="urgent">Urgente</option>
          <option value="high">Alta</option>
          <option value="normal">Normal</option>
        </select>
        <select className="h-10 rounded-md border bg-white/80 px-3 text-sm" value={deadline} onChange={event => setDeadline(event.target.value)}>
          <option value="all">Todos os prazos</option>
          <option value="late">Em atraso</option>
          <option value="onTime">No prazo</option>
        </select>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {isLoading ? <><CardSkeleton /><CardSkeleton /><CardSkeleton /><CardSkeleton /></> : <>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">OS hoje</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{today.length}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">OS nos últimos 7 dias</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{last7Days.length}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">Volume em 7 dias</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{formatCurrency(volume7Dias)}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">Atrasadas</p><p className="mt-3 font-[Nexa] text-3xl font-bold text-rose-600">{atrasadas.length}</p></div>
      </>}
    </section>

    <section className="space-y-6">
      {isLoading && Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="glass-card overflow-hidden rounded-[1.5rem]">
          <div className="flex items-center gap-2 border-b border-border/70 px-6 py-4"><Skeleton className="h-4 w-32" /></div>
          <div className="divide-y divide-border/70">
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
                  <div className="space-y-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-3 w-32" /></div>
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        </div>
      ))}
      {!isLoading && !groups.length && <EmptyState icon={History} title="Nenhuma OS encontrada" description="Ajuste os filtros para ver o histórico de atividade." />}
      {!isLoading && groups.map(([day, dayOrders]) => (
        <div key={day} className="glass-card overflow-hidden rounded-[1.5rem]">
          <div className="flex items-center gap-2 border-b border-border/70 px-6 py-4"><CalendarClock className="h-4 w-4 text-primary" /><h2 className="font-[Nexa] text-sm font-bold capitalize">{day}</h2><Badge variant="info" className="ml-auto">{dayOrders.length} OS</Badge></div>
          <div className="divide-y divide-border/70">
            {dayOrders.map(order => (
              <div key={order.id} className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <ShoppingCart className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="font-semibold text-primary">{order.osNumber} <span className="font-normal text-muted-foreground">· {order.customerName}</span></p>
                    <p className="text-sm text-muted-foreground">{order.productName} · {order.sellerName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {order.delayed && <AlertTriangle className="h-4 w-4 text-rose-600" />}
                  <span className="text-sm font-bold">{formatCurrency(order.quotedValue)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  </div>;
}
