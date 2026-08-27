import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { ClipboardList, Factory, PackageCheck } from "lucide-react";
import { useLocation } from "wouter";
import ComercialOverview from "./ComercialOverview";
import ProducaoOverview from "./ProducaoOverview";
import EstoqueOverview from "./EstoqueOverview";

const roleLabels: Record<string, string> = { seller: "Vendedor", print_operator: "Operador de Impressão", finishing_operator: "Operador de Acabamento", shipping_operator: "Operador de Expedição" };

function Metric({ label, value, helper }: { label: string; value: string | number; helper: string }) {
  return <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">{label}</p><p className="mt-4 font-[Nexa] text-3xl font-bold">{value}</p><p className="mt-2 text-sm text-muted-foreground">{helper}</p></div>;
}

type Area = "comercial" | "producao" | "estoque";

export default function RoleDashboard({ area }: { area: Area }) {
  const [, setLocation] = useLocation();
  const { data: access, isLoading } = trpc.print.me.useQuery();
  const { data } = trpc.print.dashboard.useQuery();
  if (isLoading || !access) return <div className="glass-card rounded-[1.5rem] p-8 text-muted-foreground">Carregando seu espaço de trabalho…</div>;

  // Gestor e Supervisor têm acesso às 3 áreas — cada uma mostra sua própria
  // visão geral. Os demais papéis só acessam a área do seu próprio trabalho,
  // então a visão pessoal abaixo já é, por natureza, específica dela.
  if (access.appRole === "manager" || access.appRole === "supervisor") {
    if (area === "comercial") return <ComercialOverview />;
    if (area === "producao") return <ProducaoOverview />;
    return <EstoqueOverview />;
  }

  const isSeller = access.appRole === "seller";
  const workflowPath = access.appRole === "shipping_operator" ? "/expedicao" : isSeller ? "/os" : "/producao";
  const sellerProgress = data?.ranking[0]?.progress ?? 0;
  const sellerGoal = data?.ranking[0]?.target ?? 0;
  const sellerTotal = data?.ranking[0]?.total ?? 0;
  const recentOrders = data?.recentOrders ?? [];
  return <div className="relative isolate space-y-6 overflow-hidden"><div className="plane plane-teal -right-10 top-5 h-44 w-80 rounded-[2.5rem] opacity-60" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8"><div className="plane plane-coral -left-12 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" /><div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Meu espaço de trabalho</p><h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">{roleLabels[access.appRole]}</h1><p className="mt-3 max-w-xl text-muted-foreground">Você visualiza apenas as Ordens de Serviço e indicadores correspondentes ao seu papel no fluxo.</p></div><Button onClick={() => setLocation(workflowPath)}>{isSeller ? <ClipboardList className="mr-2 h-4 w-4" /> : access.appRole === "shipping_operator" ? <PackageCheck className="mr-2 h-4 w-4" /> : <Factory className="mr-2 h-4 w-4" />}{isSeller ? "Minhas OS" : "Minha etapa"}</Button></div></section>
    {isSeller ? <section className="grid gap-5 md:grid-cols-3"><Metric label="Minhas vendas" value={formatCurrency(data?.metrics.sales ?? 0)} helper="OS emitidas no mês" /><Metric label="Minhas OS abertas" value={data?.metrics.openOrders ?? 0} helper="em comercial e produção" /><Metric label="Minha meta" value={`${sellerProgress.toFixed(0)}%`} helper={`${formatCurrency(sellerTotal)} de ${formatCurrency(sellerGoal)}`} /></section> : <section className="grid gap-5 md:grid-cols-3"><Metric label="OS na minha etapa" value={data?.metrics.openOrders ?? 0} helper="sob minha responsabilidade" /><Metric label="Prazos em atenção" value={data?.metrics.late ?? 0} helper="dentro do meu fluxo" /><Metric label="Status" value={access.appRole === "shipping_operator" ? "Expedição" : "Produção"} helper="movimente somente a etapa autorizada" /></section>}
    <section className="glass-card overflow-hidden rounded-[1.5rem]"><div className="flex items-center justify-between border-b border-border/70 px-6 py-5"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Escopo autorizado</p><h2 className="mt-1 font-[Nexa] text-xl font-bold">Minhas Ordens de Serviço</h2></div><Badge variant="info">{recentOrders.length} OS</Badge></div><div className="divide-y divide-border/70">{recentOrders.map(order => <div className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between" key={order.id}><div><p className="font-semibold text-primary">{order.osNumber}</p><p className="text-sm text-muted-foreground">{order.customerName} · {order.productName}</p></div><p className={order.delayed ? "text-sm font-bold text-rose-600" : "text-sm text-muted-foreground"}>Prazo: {new Intl.DateTimeFormat("pt-BR").format(new Date(order.dueAt))}</p></div>)}{!recentOrders.length && <p className="p-10 text-center text-sm text-muted-foreground">Não há OS no seu escopo no momento.</p>}</div></section>
  </div>;
}
