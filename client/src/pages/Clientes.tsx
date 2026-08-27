import { Badge, badgeVariants } from "@/components/ui/badge";
import type { VariantProps } from "class-variance-authority";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { CardSkeleton } from "@/components/dashboard/CardSkeleton";
import { ClienteDrawer } from "@/components/ClienteDrawer";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { Search, Snowflake, Sparkles, Users } from "lucide-react";
import { useMemo, useState } from "react";

export type CustomerStatus = "vip" | "novo" | "regular" | "dormente";

export type CustomerStats = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  totalSpent: number;
  purchaseCount: number;
  firstPurchase: Date;
  lastPurchase: Date;
  averageTicket: number;
  daysSinceLastPurchase: number;
  status: CustomerStatus;
  orders: Array<{ id: number; osNumber: string; productName: string; quotedValue: string | number; createdAt: Date }>;
};

const STATUS_LABEL: Record<CustomerStatus, string> = { vip: "VIP", novo: "Novo", regular: "Regular", dormente: "Dormente" };
const STATUS_TONE: Record<CustomerStatus, NonNullable<VariantProps<typeof badgeVariants>["variant"]>> = {
  vip: "warning",
  novo: "success",
  regular: "info",
  dormente: "secondary",
};

export default function Clientes() {
  const { data: orders = [], isLoading: loadingOrders } = trpc.print.orders.list.useQuery();
  const { data: customers = [], isLoading: loadingCustomers } = trpc.print.customers.list.useQuery();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | CustomerStatus>("all");
  const [selected, setSelected] = useState<CustomerStats | null>(null);

  const stats = useMemo(() => {
    const now = Date.now();
    const rows: CustomerStats[] = [];
    for (const customer of customers) {
      const customerOrders = orders.filter(order => order.customerId === customer.id);
      if (!customerOrders.length) continue;
      const totalSpent = customerOrders.reduce((sum, o) => sum + Number(o.quotedValue), 0);
      const purchaseCount = customerOrders.length;
      const dates = customerOrders.map(o => o.createdAt.getTime());
      const firstPurchase = new Date(Math.min(...dates));
      const lastPurchase = new Date(Math.max(...dates));
      const averageTicket = totalSpent / purchaseCount;
      const daysSinceLastPurchase = Math.floor((now - lastPurchase.getTime()) / 86_400_000);
      const daysSinceFirstPurchase = Math.floor((now - firstPurchase.getTime()) / 86_400_000);
      let derivedStatus: CustomerStatus = "regular";
      if (daysSinceLastPurchase > 30) derivedStatus = "dormente";
      else if (daysSinceFirstPurchase <= 30) derivedStatus = "novo";
      else if (averageTicket > 500 && purchaseCount >= 2) derivedStatus = "vip";
      rows.push({
        id: customer.id, name: customer.name, phone: customer.phone, email: customer.email, notes: customer.notes,
        totalSpent, purchaseCount, firstPurchase, lastPurchase, averageTicket, daysSinceLastPurchase, status: derivedStatus,
        orders: customerOrders.map(o => ({ id: o.id, osNumber: o.osNumber, productName: o.productName, quotedValue: o.quotedValue, createdAt: o.createdAt })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      });
    }
    return rows.sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders, customers]);

  const filtered = stats.filter(c => (status === "all" || c.status === status) && (!search || c.name.toLowerCase().includes(search.toLowerCase())));
  const vips = stats.filter(c => c.status === "vip").length;
  const novos = stats.filter(c => c.status === "novo").length;
  const dormentes = stats.filter(c => c.status === "dormente").length;
  const ticketMedioGeral = stats.length ? stats.reduce((sum, c) => sum + c.totalSpent, 0) / stats.reduce((sum, c) => sum + c.purchaseCount, 0) : 0;
  const isLoading = loadingOrders || loadingCustomers;

  return <div className="relative isolate space-y-6 overflow-hidden">
    <div className="plane plane-coral -right-10 top-6 h-40 w-80 rounded-[2.5rem] opacity-55" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
      <div className="plane plane-blue -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
      <div className="relative">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><Users className="h-4 w-4" />Comercial</p>
        <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Clientes</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Base de clientes com histórico de compras, ticket médio e status de relacionamento.</p>
      </div>
      <div className="relative mt-5 flex flex-wrap gap-3">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="w-64 bg-white/80 pl-9" placeholder="Buscar cliente…" value={search} onChange={event => setSearch(event.target.value)} /></div>
        <select className="h-10 rounded-md border bg-white/80 px-3 text-sm" value={status} onChange={event => setStatus(event.target.value as typeof status)}>
          <option value="all">Todos os status</option>
          <option value="vip">VIP</option>
          <option value="novo">Novo</option>
          <option value="regular">Regular</option>
          <option value="dormente">Dormente</option>
        </select>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {isLoading ? <><CardSkeleton /><CardSkeleton /><CardSkeleton /><CardSkeleton /></> : <>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">Total de clientes</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{stats.length}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.15em] text-muted-foreground"><Sparkles className="h-3.5 w-3.5 text-amber-500" />VIPs</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{vips}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">Novos (30 dias)</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{novos}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.15em] text-muted-foreground"><Snowflake className="h-3.5 w-3.5 text-slate-400" />Dormentes</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{dormentes}</p></div>
      </>}
    </section>

    <section className="glass-card overflow-hidden rounded-[1.5rem]">
      <div className="flex items-center justify-between border-b border-border/70 px-6 py-5"><h2 className="font-[Nexa] text-xl font-bold">Base de clientes</h2><p className="text-sm text-muted-foreground">Ticket médio geral: <span className="font-bold text-foreground">{formatCurrency(ticketMedioGeral || 0)}</span></p></div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-50/70 text-xs uppercase tracking-[.12em] text-muted-foreground"><tr><th className="px-6 py-3">Cliente</th><th className="px-4 py-3">Compras</th><th className="px-4 py-3">Ticket médio</th><th className="px-4 py-3">Última compra</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody className="divide-y divide-border/70">
            {isLoading && Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>
                <td className="px-6 py-4"><Skeleton className="h-4 w-40" /><Skeleton className="mt-2 h-3 w-24" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-8" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-20" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-24" /></td>
                <td className="px-4 py-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
              </tr>
            ))}
            {!isLoading && filtered.map(customer => (
              <tr key={customer.id} className="cursor-pointer hover:bg-cyan-50/40" onClick={() => setSelected(customer)}>
                <td className="px-6 py-4"><p className="font-semibold">{customer.name}</p><p className="text-xs text-muted-foreground">{customer.phone || customer.email || "Sem contato"}</p></td>
                <td className="px-4 py-4">{customer.purchaseCount}</td>
                <td className="px-4 py-4 font-semibold">{formatCurrency(customer.averageTicket)}</td>
                <td className="px-4 py-4">{new Intl.DateTimeFormat("pt-BR").format(customer.lastPurchase)}</td>
                <td className="px-4 py-4"><Badge variant={STATUS_TONE[customer.status]}>{STATUS_LABEL[customer.status]}</Badge></td>
              </tr>
            ))}
            {!isLoading && !filtered.length && <tr><td colSpan={5} className="px-6 py-8"><EmptyState icon={Users} title="Nenhum cliente encontrado" description="Ajuste os filtros ou cadastre um novo cliente para vê-lo aqui." /></td></tr>}
          </tbody>
        </table>
      </div>
    </section>

    <ClienteDrawer customer={selected} onClose={() => setSelected(null)} />
  </div>;
}
