import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { currentMonthKey, formatCurrency, formatQuantity, monthBounds } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { Flag, Target } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

type GoalsForm = { productionTarget: string; salesTarget: string; revenueTarget: string };
const emptyGoals = (): GoalsForm => ({ productionTarget: "", salesTarget: "", revenueTarget: "" });

function ProgressBlock({ label, actual, target, progress, currency = false }: { label: string; actual: number; target: string | number; progress: number; currency?: boolean }) {
  const formatter = currency ? formatCurrency : formatQuantity;
  return <div className="rounded-2xl bg-white/70 p-4"><div className="flex items-baseline justify-between gap-3"><p className="font-semibold">{label}</p><span className="text-sm font-bold text-primary">{progress.toFixed(0)}%</span></div><div className="mt-3 h-2.5 overflow-hidden rounded-full bg-cyan-100"><div className="h-full rounded-full bg-gradient-to-r from-[#1e9bb5] to-[#37c9ba] transition-all duration-300" style={{ width: `${progress}%` }} /></div><p className="mt-3 text-sm text-muted-foreground"><strong className="text-foreground">{formatter(actual)}</strong> de {formatter(target)}</p></div>;
}

function ProgressSkeleton() {
  return <div className="rounded-2xl bg-white/70 p-4"><div className="flex items-baseline justify-between gap-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-10" /></div><Skeleton className="mt-3 h-2.5 w-full rounded-full" /><Skeleton className="mt-3 h-4 w-32" /></div>;
}

export default function Goals() {
  const utils = trpc.useUtils();
  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [form, setForm] = useState<GoalsForm>(() => emptyGoals());
  const { data: goal, isLoading } = trpc.goals.get.useQuery({ monthKey });
  const bounds = monthBounds(monthKey);
  const { data: dashboard } = trpc.dashboard.get.useQuery({ ...bounds, goalMonth: monthKey });
  const save = trpc.goals.save.useMutation({ onSuccess: async () => { await utils.dashboard.invalidate(); await utils.goals.get.invalidate({ monthKey }); } });
  useEffect(() => { setForm({ productionTarget: String(goal?.productionTarget ?? ""), salesTarget: String(goal?.salesTarget ?? ""), revenueTarget: String(goal?.revenueTarget ?? "") }); }, [goal, monthKey]);
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try { await save.mutateAsync({ monthKey, productionTarget: Number(form.productionTarget || 0), salesTarget: Number(form.salesTarget || 0), revenueTarget: Number(form.revenueTarget || 0) }); toast.success("Metas mensais atualizadas."); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar as metas."); }
  };
  const goals = dashboard?.goals;
  return <div className="relative isolate space-y-6 overflow-hidden"><div className="plane plane-teal -right-10 top-6 h-40 w-72 rounded-[2rem] opacity-60" /><section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8"><div className="plane plane-coral -left-12 -bottom-14 h-36 w-60 rounded-[2rem] opacity-55" /><div className="relative"><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Planejamento mensal</p><h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Metas com avanço em tempo real</h1><p className="mt-3 max-w-2xl text-muted-foreground">O progresso é calculado automaticamente a partir dos lançamentos feitos no mês selecionado.</p></div></section><div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]"><section className="glass-card rounded-[1.5rem] p-6"><div className="mb-6 flex items-center gap-3"><div className="rounded-xl bg-cyan-100 p-2.5 text-primary"><Target className="h-5 w-5" /></div><div><h2 className="font-[Nexa] text-xl font-bold">Definir objetivos</h2><p className="text-sm text-muted-foreground">Escolha o mês e os indicadores.</p></div></div><form className="space-y-4" onSubmit={handleSubmit}><div className="space-y-2"><Label htmlFor="month">Mês de referência</Label><Input id="month" type="month" value={monthKey} onChange={event => setMonthKey(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="productionTarget">Meta de produção</Label><Input id="productionTarget" type="number" min="0" step="0.01" value={form.productionTarget} onChange={event => setForm(current => ({ ...current, productionTarget: event.target.value }))} /></div><div className="space-y-2"><Label htmlFor="salesTarget">Meta de vendas (quantidade)</Label><Input id="salesTarget" type="number" min="0" step="0.01" value={form.salesTarget} onChange={event => setForm(current => ({ ...current, salesTarget: event.target.value }))} /></div><div className="space-y-2"><Label htmlFor="revenueTarget">Meta de receita (R$)</Label><Input id="revenueTarget" type="number" min="0" step="0.01" value={form.revenueTarget} onChange={event => setForm(current => ({ ...current, revenueTarget: event.target.value }))} /></div><Button className="w-full" type="submit" disabled={save.isPending || isLoading}>{save.isPending ? "Salvando…" : "Salvar metas"}</Button></form></section><section className="glass-card rounded-[1.5rem] p-6"><div className="mb-6 flex items-center gap-3"><div className="rounded-xl bg-[#fff0ee] p-2.5 text-[#d96259]"><Flag className="h-5 w-5" /></div><div><h2 className="font-[Nexa] text-xl font-bold">Avanço no mês</h2><p className="text-sm text-muted-foreground">{monthKey}</p></div></div><div className="space-y-4">{goals ? <><ProgressBlock label="Produção" actual={goals.actuals.production} target={goals.targets.production} progress={goals.progress.production} /><ProgressBlock label="Vendas" actual={goals.actuals.sales} target={goals.targets.sales} progress={goals.progress.sales} /><ProgressBlock label="Receita" actual={goals.actuals.revenue} target={goals.targets.revenue} progress={goals.progress.revenue} currency /></> : <><ProgressSkeleton /><ProgressSkeleton /><ProgressSkeleton /></>}</div></section></div></div>;
}
