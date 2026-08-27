import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { CardSkeleton } from "@/components/dashboard/CardSkeleton";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { Award, Medal, ShoppingCart, Trophy, Users } from "lucide-react";

const MEDAL_COLORS = ["#f59e0b", "#94a3b8", "#b45309"];
const PODIUM_ORDER = [1, 0, 2]; // 2º, 1º, 3º
const PODIUM_HEIGHTS = ["h-28", "h-40", "h-20"];

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: typeof Trophy; color: string }) {
  return <div className="glass-card flex items-center gap-4 rounded-2xl p-5"><div className="rounded-xl p-3" style={{ background: `${color}18`, border: `1px solid ${color}30` }}><Icon className="h-5 w-5" style={{ color }} /></div><div><p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</p><p className="mt-0.5 font-[Nexa] text-3xl font-bold">{value}</p></div></div>;
}

export default function Ranking() {
  const { data, isLoading } = trpc.print.dashboard.useQuery();
  const summaries = data?.sellerSummaries ?? [];
  const totalVendas = summaries.reduce((sum, s) => sum + s.orders, 0);
  const totalFaturado = summaries.reduce((sum, s) => sum + s.total, 0);
  const top3 = summaries.slice(0, 3);
  const lider = summaries[0];

  return <div className="relative isolate space-y-6 overflow-hidden">
    <div className="plane plane-coral -right-10 top-6 h-40 w-80 rounded-[2.5rem] opacity-55" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
      <div className="plane plane-blue -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
      <div className="relative flex flex-col gap-2">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><Trophy className="h-4 w-4" />Comercial</p>
        <h1 className="font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Ranking da equipe</h1>
        <p className="max-w-2xl text-muted-foreground">Performance dos vendedores no mês atual.</p>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-3">
      {isLoading ? <><CardSkeleton /><CardSkeleton /><CardSkeleton /></> : <>
        <StatCard label="Vendedores" value={summaries.length} icon={Users} color="#a855f7" />
        <StatCard label="Total de vendas" value={totalVendas} icon={ShoppingCart} color="#0891b2" />
        <StatCard label="Faturamento total" value={formatCurrency(totalFaturado)} icon={Award} color="#16a34a" />
      </>}
    </section>

    {isLoading && (
      <section className="glass-card space-y-3 rounded-[1.5rem] p-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl p-4">
            <Skeleton className="h-10 w-10 flex-shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </section>
    )}

    {!isLoading && summaries.length === 0 && (
      <EmptyState icon={Trophy} title="Nenhum vendedor cadastrado ainda" description="Cadastre vendedores para acompanhar o ranking do mês." />
    )}

    {!isLoading && summaries.length > 0 && <>
      <section className="glass-card overflow-hidden rounded-[1.5rem] p-6 md:p-8">
        <div className="flex min-h-[260px] items-end justify-center gap-4 sm:gap-10">
          {PODIUM_ORDER.map(idx => {
            const seller = top3[idx];
            if (!seller) return <div key={`empty-${idx}`} className="w-24 sm:w-32" />;
            const isFirst = idx === 0;
            const color = MEDAL_COLORS[idx];
            return <div key={seller.id} className="flex flex-col items-center">
              {isFirst && <Trophy className="mb-2 h-7 w-7" style={{ color }} />}
              <div className={`z-10 mb-3 flex items-center justify-center rounded-full border-2 bg-white font-black shadow-md ${isFirst ? "h-16 w-16 text-xl" : "h-12 w-12 text-sm"}`} style={{ borderColor: color }}>{seller.name.charAt(0).toUpperCase()}</div>
              <div className={`${PODIUM_HEIGHTS[idx]} flex w-24 flex-col items-center justify-start rounded-t-xl pt-3 sm:w-32`} style={{ background: `${color}22`, borderTop: `3px solid ${color}` }}>
                <span className="font-[Nexa] text-2xl font-black" style={{ color }}>{idx === 0 ? "1º" : idx === 1 ? "2º" : "3º"}</span>
              </div>
              <div className="mt-3 space-y-0.5 text-center">
                <p className="max-w-[110px] truncate text-sm font-bold">{seller.name.split(" ")[0]}</p>
                <p className="text-xs text-muted-foreground">{seller.orders} venda{seller.orders !== 1 ? "s" : ""}</p>
                <p className="text-sm font-black" style={{ color }}>{formatCurrency(seller.total)}</p>
              </div>
            </div>;
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">Classificação completa</h2>
        {summaries.map((seller, i) => {
          const pctLider = lider && lider.total > 0 ? (seller.total / lider.total) * 100 : 0;
          const isTopThree = i < 3;
          const barColor = i === 0 ? "#f59e0b" : i === 1 ? "#94a3b8" : i === 2 ? "#b45309" : "#0891b2";
          return <div key={seller.id} className="glass-card rounded-2xl p-4">
            <div className="flex items-center gap-4">
              <div className="w-8 flex-shrink-0 text-center font-black text-sm" style={{ color: isTopThree ? barColor : "#94a3b8" }}>
                {isTopThree ? <Medal className="mx-auto h-5 w-5" style={{ color: barColor }} /> : `${i + 1}º`}
              </div>
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full font-black text-sm" style={{ background: `${barColor}18`, border: `1px solid ${barColor}40`, color: barColor }}>{seller.name.charAt(0).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-center justify-between gap-4">
                  <p className="truncate text-sm font-bold">{seller.name}</p>
                  <div className="flex flex-shrink-0 items-center gap-3">
                    <span className="text-xs text-muted-foreground">{seller.orders} venda{seller.orders !== 1 ? "s" : ""}</span>
                    <span className="text-sm font-black" style={{ color: barColor }}>{formatCurrency(seller.total)}</span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-cyan-100"><div className="h-full rounded-full" style={{ width: `${pctLider}%`, background: barColor }} /></div>
                <p className="mt-1 text-[10px] text-muted-foreground">{pctLider.toFixed(0)}% do líder</p>
              </div>
              {seller.goalRisk !== "no_target" && <Badge variant={seller.goalRisk === "critical" ? "destructive" : seller.goalRisk === "attention" ? "warning" : "success"}>{seller.goalRisk === "critical" ? "Crítico" : seller.goalRisk === "attention" ? "Atenção" : "Em dia"}</Badge>}
            </div>
          </div>;
        })}
      </section>
    </>}
  </div>;
}
