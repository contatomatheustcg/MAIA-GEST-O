import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { CardSkeleton } from "@/components/dashboard/CardSkeleton";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, BarChart3, CheckCircle2, Lightbulb, TrendingUp } from "lucide-react";

const RISK_LABEL: Record<string, string> = { critical: "Crítico", attention: "Atenção", on_track: "Em dia", no_target: "Sem meta" };
const RISK_TONE: Record<string, string> = {
  critical: "bg-rose-50 text-rose-700 hover:bg-rose-50",
  attention: "bg-amber-50 text-amber-700 hover:bg-amber-50",
  on_track: "bg-emerald-50 text-emerald-700 hover:bg-emerald-50",
  no_target: "bg-muted text-muted-foreground",
};

interface DashboardSlice {
  sellerSummaries: Array<{ id: number; name: string; total: number; target: number; orders: number }>;
  riskSummary: { critical: number; attention: number };
  metrics: { late: number };
}

function buildInsights(data: DashboardSlice) {
  const insights: string[] = [];
  const summaries = data.sellerSummaries;
  const { critical, attention } = data.riskSummary;

  if (critical > 0) insights.push(`${critical} vendedor${critical > 1 ? "es" : ""} em risco crítico de não bater a meta neste mês.`);
  if (attention > 0) insights.push(`${attention} vendedor${attention > 1 ? "es" : ""} abaixo do ritmo esperado para a meta do mês.`);
  if (critical === 0 && attention === 0 && summaries.some(s => s.target > 0)) insights.push("Toda a equipe está no ritmo ou acima da meta esperada para hoje.");

  const leader = [...summaries].sort((a, b) => b.total - a.total)[0];
  if (leader && leader.total > 0) insights.push(`${leader.name} é o destaque do mês, com ${formatCurrency(leader.total)} em vendas.`);

  if (data.metrics.late > 0) insights.push(`Há ${data.metrics.late} OS com prazo em atraso no fluxo comercial.`);

  const avgTicketGeral = summaries.reduce((sum, s) => sum + s.total, 0) / Math.max(1, summaries.reduce((sum, s) => sum + s.orders, 0));
  if (avgTicketGeral > 0) insights.push(`O ticket médio da equipe no mês é de ${formatCurrency(avgTicketGeral)}.`);

  return insights;
}

export default function Relatorio() {
  const { data, isLoading } = trpc.print.dashboard.useQuery();
  const summaries = data?.sellerSummaries ?? [];
  const totalFaturado = summaries.reduce((sum, s) => sum + s.total, 0);
  const metaEquipe = summaries.reduce((sum, s) => sum + s.target, 0);
  const totalOs = summaries.reduce((sum, s) => sum + s.orders, 0);
  const insights = data ? buildInsights(data) : [];

  return <div className="relative isolate space-y-6 overflow-hidden">
    <div className="plane plane-teal -right-10 top-6 h-40 w-80 rounded-[2.5rem] opacity-55" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
      <div className="plane plane-coral -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
      <div className="relative">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><BarChart3 className="h-4 w-4" />Comercial</p>
        <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Relatório e diagnóstico</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Leitura consolidada do desempenho comercial no mês atual, com diagnóstico por vendedor.</p>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-3">
      {isLoading ? <><CardSkeleton /><CardSkeleton /><CardSkeleton /></> : <>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">Faturamento no mês</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{formatCurrency(totalFaturado)}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">Meta da equipe</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{formatCurrency(metaEquipe)}</p></div>
        <div className="glass-card rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">Total de OS</p><p className="mt-3 font-[Nexa] text-3xl font-bold">{totalOs}</p></div>
      </>}
    </section>

    <section className="glass-card rounded-[1.5rem] p-5 md:p-6">
      <div className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-primary" /><h2 className="font-[Nexa] text-xl font-bold">Insights do mês</h2></div>
      <div className="mt-4 space-y-2.5">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-11 w-full rounded-xl" />)}
        {!isLoading && insights.map((insight, i) => (
          <div key={i} className="flex items-start gap-2.5 rounded-xl bg-cyan-50/60 px-4 py-3 text-sm">
            {insight.includes("crítico") || insight.includes("atraso") ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" /> : insight.includes("ritmo ou acima") ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
            <span>{insight}</span>
          </div>
        ))}
        {!isLoading && !insights.length && <EmptyState icon={Lightbulb} title="Nenhum insight disponível" description="Cadastre metas e vendedores para gerar diagnósticos automáticos." />}
      </div>
    </section>

    <section className="glass-card overflow-hidden rounded-[1.5rem]">
      <div className="border-b border-border/70 px-6 py-5"><h2 className="font-[Nexa] text-xl font-bold">Diagnóstico por vendedor</h2><p className="text-sm text-muted-foreground">Progresso atual comparado ao ritmo esperado para a data de hoje.</p></div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-slate-50/70 text-xs uppercase tracking-[.12em] text-muted-foreground"><tr><th className="px-6 py-3">Vendedor</th><th className="px-4 py-3">Vendas</th><th className="px-4 py-3">Meta</th><th className="px-4 py-3">Ritmo</th><th className="px-4 py-3">Ticket médio</th><th className="px-4 py-3">OS abertas</th><th className="px-4 py-3">Atrasos</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody className="divide-y divide-border/70">
            {isLoading && Array.from({ length: 4 }).map((_, i) => (
              <tr key={i}>
                <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-20" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-20" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-28" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-20" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-10" /></td>
                <td className="px-4 py-4"><Skeleton className="h-4 w-10" /></td>
                <td className="px-4 py-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
              </tr>
            ))}
            {!isLoading && summaries.map(seller => (
              <tr key={seller.id} className="hover:bg-cyan-50/40">
                <td className="px-6 py-4 font-semibold">{seller.name}</td>
                <td className="px-4 py-4">{formatCurrency(seller.total)}</td>
                <td className="px-4 py-4">{seller.target ? formatCurrency(seller.target) : "—"}</td>
                <td className="px-4 py-4">{seller.target ? `${seller.progress.toFixed(0)}% de ${seller.expectedProgress.toFixed(0)}% esperado` : "—"}</td>
                <td className="px-4 py-4">{formatCurrency(seller.averageTicket)}</td>
                <td className="px-4 py-4">{seller.openOrders}</td>
                <td className={`px-4 py-4 font-semibold ${seller.lateOrders ? "text-rose-600" : "text-emerald-700"}`}>{seller.lateOrders}</td>
                <td className="px-4 py-4"><Badge className={RISK_TONE[seller.goalRisk]}>{RISK_LABEL[seller.goalRisk]}</Badge></td>
              </tr>
            ))}
            {!isLoading && !summaries.length && <tr><td colSpan={8} className="px-6 py-8"><EmptyState icon={BarChart3} title="Nenhum vendedor cadastrado" description="Cadastre vendedores e metas para acompanhar o diagnóstico." /></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  </div>;
}
