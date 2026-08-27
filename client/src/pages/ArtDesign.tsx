import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { trpc } from "@/lib/trpc";
import { ArrowRight, Clock3, Palette } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export default function ArtDesign() {
  const utils = trpc.useUtils();
  const { data: orders = [], isLoading } = trpc.print.orders.list.useQuery();
  const { data: access } = trpc.print.me.useQuery();
  const [priority, setPriority] = useState("all");
  const [deadline, setDeadline] = useState("all");
  const move = trpc.print.orders.move.useMutation({ onSuccess: async () => { await Promise.all([utils.print.orders.list.invalidate(), utils.print.dashboard.invalidate()]); } });

  const matchesFilters = (order: (typeof orders)[number]) =>
    (priority === "all" || order.priority === priority) &&
    (deadline === "all" || (deadline === "late" && order.delayed) || (deadline === "onTime" && !order.delayed));

  const inArt = useMemo(() => orders.filter(order => order.productionStatus === "art" && matchesFilters(order)), [orders, priority, deadline]);
  const upNext = useMemo(() => orders.filter(order => order.productionStatus === "new" && matchesFilters(order)), [orders, priority, deadline]);

  const sendToPrint = async (id: number) => {
    try {
      await move.mutateAsync({ id, workflow: "production", toStage: "print" });
      toast.success("Arte finalizada — OS enviada para impressão.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sem permissão para mover esta OS.");
    }
  };

  return (
    <div className="relative isolate space-y-6 overflow-hidden">
      <div className="plane plane-coral -right-10 top-6 h-40 w-80 rounded-[2.5rem] opacity-60" />
      <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
        <div className="plane plane-blue -left-12 -bottom-14 h-36 w-64 rounded-[2rem] opacity-50" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Pré-impressão</p>
            <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Artes e Design</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">Fila de arte-finalização das OS antes de seguirem para impressão.</p>
          </div>
          <Badge variant="info" className="w-fit px-3 py-2">Perfil: {access?.appRole ?? "carregando"}</Badge>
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

      <section className="glass-card overflow-hidden rounded-[1.5rem]">
        <div className="flex items-center justify-between border-b border-border/70 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Em produção</p>
            <h2 className="mt-1 font-[Nexa] text-xl font-bold">Aguardando arte-finalização</h2>
          </div>
          <Badge variant="info"><Palette className="mr-1 h-3.5 w-3.5" />{inArt.length} OS</Badge>
        </div>
        <div className="grid gap-4 p-6 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading && Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-cyan-100 bg-white/70 p-4 shadow-sm">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="mt-3 h-4 w-32" />
              <Skeleton className="mt-2 h-3 w-24" />
              <Skeleton className="mt-4 h-8 w-full rounded-md" />
            </div>
          ))}
          {inArt.map(order => (
            <article key={order.id} className="rounded-xl border border-cyan-100 bg-white/70 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs font-bold text-primary">{order.osNumber}</span>
                {order.priority !== "normal" && (
                  <Badge className={order.priority === "urgent" ? "bg-rose-50 text-rose-700 hover:bg-rose-50" : "bg-amber-50 text-amber-700 hover:bg-amber-50"}>
                    {order.priority === "urgent" ? "Urgente" : "Alta"}
                  </Badge>
                )}
              </div>
              <p className="mt-3 font-semibold">{order.productName}</p>
              <p className="mt-1 text-sm text-muted-foreground">{order.customerName}{order.finishName ? ` · ${order.finishName}` : ""}</p>
              <p className={order.delayed ? "mt-4 text-xs font-bold text-rose-600" : "mt-4 text-xs text-muted-foreground"}>
                <Clock3 className="mr-1 inline h-3.5 w-3.5" />
                {new Intl.DateTimeFormat("pt-BR").format(new Date(order.dueAt))}
              </p>
              <Button className="mt-4 w-full" size="sm" variant="outline" disabled={move.isPending} onClick={() => sendToPrint(order.id)}>
                Enviar para impressão<ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Button>
            </article>
          ))}
          {!isLoading && !inArt.length && (
            <EmptyState className="col-span-full" icon={Palette} title="Nenhuma OS em arte-finalização" description="Ajuste os filtros ou aguarde novas OS entrarem nesta etapa." />
          )}
        </div>
      </section>

      <section className="glass-card overflow-hidden rounded-[1.5rem]">
        <div className="flex items-center justify-between border-b border-border/70 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Próximas</p>
            <h2 className="mt-1 font-[Nexa] text-xl font-bold">Ainda no início do fluxo</h2>
          </div>
          <Badge variant="info">{upNext.length} OS</Badge>
        </div>
        <div className="divide-y divide-border/70">
          {isLoading && Array.from({ length: 3 }).map((_, i) => (
            <div className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between" key={i}>
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-40" />
              </div>
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
          {!isLoading && upNext.map(order => (
            <div className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between" key={order.id}>
              <div>
                <p className="font-semibold text-primary">{order.osNumber}</p>
                <p className="text-sm text-muted-foreground">{order.customerName} · {order.productName}</p>
              </div>
              <p className={order.delayed ? "text-sm font-bold text-rose-600" : "text-sm text-muted-foreground"}>Prazo: {new Intl.DateTimeFormat("pt-BR").format(new Date(order.dueAt))}</p>
            </div>
          ))}
          {!isLoading && !upNext.length && <EmptyState className="m-4" icon={Clock3} title="Nenhuma OS aguardando início" description="Assim que novas OS entrarem no fluxo, elas aparecem aqui." />}
        </div>
      </section>
    </div>
  );
}
