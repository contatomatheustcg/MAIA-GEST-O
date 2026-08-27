import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, ClipboardList, Factory, PackageCheck, Palette } from "lucide-react";
import { useLocation } from "wouter";
import { EditableCardGrid } from "@/components/dashboard/EditableCardGrid";
import { CardSkeleton } from "@/components/dashboard/CardSkeleton";

const productionLabels: Record<string, string> = { new: "Novo", art: "Arte", print: "Impressão", finishing: "Acabamento", completed: "Concluída" };
const shippingLabels: Record<string, string> = { waiting: "Aguardando", picking: "Separação", ready: "Pronto", delivered: "Entregue" };

function Metric({ label, value, helper, icon: Icon }: { label: string; value: string | number; helper: string; icon: typeof Factory }) {
  return <div className="glass-card relative flex h-full flex-col overflow-hidden rounded-2xl p-5"><div className="absolute -right-6 -top-6 h-20 w-20 rounded-3xl bg-cyan-100/50" /><div className="relative flex flex-1 justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">{label}</p><p className="mt-4 font-[Nexa] text-3xl font-bold">{value}</p><p className="mt-2 text-sm text-muted-foreground">{helper}</p></div><div className="h-fit rounded-xl bg-cyan-50 p-2.5 text-primary"><Icon className="h-5 w-5" /></div></div></div>;
}

export default function ProducaoOverview() {
  const [, setLocation] = useLocation();
  const { data, isLoading } = trpc.print.dashboard.useQuery();
  const metrics = data?.metrics;

  return <div className="relative isolate space-y-6 overflow-hidden pb-5">
    <div className="plane plane-teal -right-10 top-6 h-52 w-96 rounded-[2.5rem] opacity-60" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
      <div className="plane plane-coral -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Produção</p>
          <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-5xl">Do arquivo à <span className="text-primary">entrega.</span></h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">Acompanhe onde cada OS está no chão de fábrica, da arte-finalização até a expedição.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="bg-white/75" onClick={() => setLocation("/artes")}><Palette className="mr-2 h-4 w-4" />Artes e Design</Button>
          <Button onClick={() => setLocation("/producao")}><Factory className="mr-2 h-4 w-4" />Abrir Kanban</Button>
        </div>
      </div>
    </section>

    <EditableCardGrid
      storageKey="producao-overview-cards"
      cards={[
        { id: "os-producao", w: 4, h: 5, minW: 3, minH: 4, render: () => isLoading ? <CardSkeleton /> : <Metric label="OS em produção" value={metrics?.inProduction ?? 0} helper="do arquivo à finalização" icon={Factory} /> },
        { id: "aguardando-expedicao", w: 4, h: 5, minW: 3, minH: 4, render: () => isLoading ? <CardSkeleton /> : <Metric label="Aguardando expedição" value={metrics?.waitingShipping ?? 0} helper="prontas ou em separação" icon={PackageCheck} /> },
        { id: "prazos-atencao", w: 4, h: 5, minW: 3, minH: 4, render: () => isLoading ? <CardSkeleton /> : <Metric label="Prazos em atenção" value={metrics?.late ?? 0} helper="OS com prazo ultrapassado" icon={AlertTriangle} /> },
        {
          id: "fluxo-producao", w: 7, h: 11, minW: 4, minH: 7,
          render: () => <div className="glass-card flex h-full flex-col rounded-[1.5rem] p-5 md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Fluxo de produção</p><h2 className="mt-1 font-[Nexa] text-2xl font-bold">Onde estão as OS</h2></div>
              <Button size="sm" variant="outline" onClick={() => setLocation("/producao")}>Abrir Kanban</Button>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-5">
              {(data?.productionCounts ?? []).map((item, index) => (
                <div key={item.stage} className="relative rounded-2xl bg-white/70 p-4">
                  <span className="text-xs font-bold uppercase tracking-[.12em] text-muted-foreground">{productionLabels[item.stage]}</span>
                  <p className="mt-3 font-[Nexa] text-3xl font-bold">{isLoading ? "—" : item.count}</p>
                  {index < 4 && <span className="absolute -right-2 top-1/2 hidden h-px w-4 bg-cyan-200 sm:block" />}
                </div>
              ))}
            </div>
            <div className="mt-8 flex items-center justify-between">
              <div><p className="font-semibold">{metrics?.openOrders ?? 0} OS abertas no fluxo</p><p className="mt-1 text-sm text-muted-foreground">A prioridade e o prazo acompanham cada cartão.</p></div>
              <Button size="icon" variant="outline" onClick={() => setLocation("/artes")} aria-label="Abrir Artes e Design"><ClipboardList className="h-4 w-4" /></Button>
            </div>
          </div>,
        },
        {
          id: "expedicao", w: 5, h: 11, minW: 3, minH: 7,
          render: () => <div className="glass-card flex h-full flex-col rounded-[1.5rem] p-5 md:p-6">
            <div className="flex items-start justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Expedição</p><h2 className="mt-1 font-[Nexa] text-2xl font-bold">Saídas</h2></div>
              <Button size="icon" variant="outline" aria-label="Abrir Expedição" onClick={() => setLocation("/expedicao")}><PackageCheck className="h-4 w-4" /></Button>
            </div>
            <div className="mt-5 min-h-0 flex-1 space-y-3 overflow-auto">
              {(data?.shippingCounts ?? []).map(item => (
                <div className="flex items-center justify-between rounded-xl bg-white/65 px-4 py-3" key={item.stage}>
                  <span className="font-medium">{shippingLabels[item.stage]}</span>
                  <Badge variant="info">{isLoading ? "—" : item.count} OS</Badge>
                </div>
              ))}
            </div>
          </div>,
        },
      ]}
    />
  </div>;
}
