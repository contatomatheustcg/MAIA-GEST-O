import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { Award, Lock, Shield, Target, Trophy, Unlock, Zap } from "lucide-react";

const TIERS = [
  { label: "Bronze", ratio: 0.5, icon: Zap, color: "#0891b2" },
  { label: "Prata", ratio: 0.75, icon: Target, color: "#6366f1" },
  { label: "Ouro", ratio: 1, icon: Shield, color: "#f59e0b" },
  { label: "Diamante", ratio: 1.25, icon: Trophy, color: "#a855f7" },
];

export default function Premiacoes() {
  const { data: access } = trpc.print.me.useQuery();
  const { data, isLoading } = trpc.print.dashboard.useQuery();
  const summaries = data?.sellerSummaries ?? [];

  const isSeller = access?.appRole === "seller";
  const mine = isSeller ? summaries.find(s => s.id === access?.userId) : undefined;
  const faturamento = isSeller ? mine?.total ?? 0 : summaries.reduce((sum, s) => sum + s.total, 0);
  const metaBase = isSeller ? mine?.target ?? 0 : summaries.reduce((sum, s) => sum + s.target, 0);

  const conquistas = TIERS.map(tier => {
    const valorMeta = metaBase * tier.ratio;
    const conquistado = valorMeta > 0 && faturamento >= valorMeta;
    const progresso = valorMeta > 0 ? Math.min(100, (faturamento / valorMeta) * 100) : 0;
    return { ...tier, valorMeta, conquistado, progresso };
  });

  return <div className="relative isolate space-y-6 overflow-hidden">
    <div className="plane plane-teal -right-10 top-6 h-40 w-80 rounded-[2.5rem] opacity-55" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
      <div className="plane plane-coral -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
      <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><Award className="h-4 w-4" />Comercial</p>
          <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">{isSeller ? "Minhas premiações" : "Premiações da equipe"}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Conquistas calculadas a partir {isSeller ? "das suas vendas" : "do faturamento da equipe"} no mês atual, em relação à meta {isSeller ? "individual" : "somada"}.</p>
        </div>
        <div className="rounded-xl border bg-white/70 px-5 py-3 text-right">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{isSeller ? "Meu faturamento no mês" : "Faturamento da equipe"}</p>
          <p className="font-[Nexa] text-xl font-black text-primary">{formatCurrency(faturamento)}</p>
        </div>
      </div>
    </section>

    {isLoading ? (
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-card rounded-2xl p-6">
            <Skeleton className="mb-4 h-12 w-12 rounded-xl" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="mt-2 h-4 w-36" />
            <div className="mt-5 space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
        ))}
      </section>
    ) : metaBase <= 0 ? (
      <EmptyState
        icon={Target}
        title={isSeller ? "Meta ainda não definida" : "Nenhuma meta cadastrada"}
        description={isSeller ? "Defina uma meta mensal para desbloquear as premiações." : "Nenhuma meta cadastrada para a equipe neste mês."}
      />
    ) : (
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {conquistas.map(item => (
          <div key={item.label} className={`glass-card relative flex flex-col justify-between rounded-2xl p-6 ${item.conquistado ? "border border-cyan-200" : "opacity-60"}`}>
            <Badge
              variant={item.conquistado ? "info" : undefined}
              className={`absolute right-4 top-4 ${item.conquistado ? "" : "bg-muted text-muted-foreground"}`}
            >
              {item.conquistado ? <><Unlock className="mr-1 h-3 w-3" />Liberado</> : <><Lock className="mr-1 h-3 w-3" />Bloqueado</>}
            </Badge>
            <div>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: `${item.color}18`, border: `1px solid ${item.color}30` }}>
                <item.icon className="h-6 w-6" style={{ color: item.conquistado ? item.color : "#94a3b8" }} />
              </div>
              <h3 className="text-lg font-black">{item.label}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{Math.round(item.ratio * 100)}% da meta {isSeller ? "individual" : "da equipe"}.</p>
            </div>
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-muted-foreground"><span>Progresso</span><span style={{ color: item.conquistado ? item.color : undefined }}>{item.progresso.toFixed(0)}%</span></div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-cyan-100"><div className="h-full rounded-full" style={{ width: `${item.progresso}%`, background: item.color }} /></div>
              <p className="pt-1 text-xs text-muted-foreground">Meta: {formatCurrency(item.valorMeta)}</p>
            </div>
          </div>
        ))}
      </section>
    )}
  </div>;
}
