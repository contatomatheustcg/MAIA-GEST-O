import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, Boxes, PackageCheck } from "lucide-react";
import { useLocation } from "wouter";
import { EditableCardGrid } from "@/components/dashboard/EditableCardGrid";
import { CardSkeleton } from "@/components/dashboard/CardSkeleton";

function Metric({ label, value, helper, icon: Icon, alert = false }: { label: string; value: string | number; helper: string; icon: typeof Boxes; alert?: boolean }) {
  return <div className={`relative flex h-full flex-col overflow-hidden rounded-2xl p-5 ${alert ? "border border-rose-100 bg-rose-50/75" : "glass-card"}`}><div className="absolute -right-6 -top-6 h-20 w-20 rounded-3xl bg-cyan-100/50" /><div className="relative flex flex-1 justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">{label}</p><p className="mt-4 font-[Nexa] text-3xl font-bold">{value}</p><p className={`mt-2 text-sm ${alert ? "text-rose-700" : "text-muted-foreground"}`}>{helper}</p></div><div className={`h-fit rounded-xl p-2.5 ${alert ? "bg-white text-rose-600" : "bg-cyan-50 text-primary"}`}><Icon className="h-5 w-5" /></div></div></div>;
}

export default function EstoqueOverview() {
  const [, setLocation] = useLocation();
  const { data: dashboard, isLoading: dashboardLoading } = trpc.print.dashboard.useQuery();
  const { data: materials = [], isLoading } = trpc.print.materials.list.useQuery();
  const lowMaterials = dashboard?.lowMaterials ?? [];

  return <div className="relative isolate space-y-6 overflow-hidden pb-5">
    <div className="plane plane-blue -right-10 top-6 h-52 w-96 rounded-[2.5rem] opacity-60" />
    <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
      <div className="plane plane-teal -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Estoque</p>
          <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-5xl">Materiais sob <span className="text-primary">controle.</span></h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">Estoque, dimensões, custo por m² e desperdício de cada material da gráfica.</p>
        </div>
        <Button onClick={() => setLocation("/materiais")}><Boxes className="mr-2 h-4 w-4" />Abrir Materiais</Button>
      </div>
    </section>

    <EditableCardGrid
      storageKey="estoque-overview-cards"
      cards={[
        { id: "materiais-cadastrados", w: 6, h: 5, minW: 3, minH: 4, render: () => isLoading ? <CardSkeleton /> : <Metric label="Materiais cadastrados" value={materials.length} helper="ativos e inativos" icon={PackageCheck} /> },
        { id: "alertas-estoque", w: 6, h: 5, minW: 3, minH: 4, render: () => dashboardLoading ? <CardSkeleton /> : <Metric label="Alertas de estoque mínimo" value={lowMaterials.length} helper="materiais no limite ou abaixo" icon={AlertTriangle} alert={lowMaterials.length > 0} /> },
        {
          id: "alertas-materiais-detail", w: 12, h: 9, minW: 6, minH: 5,
          render: () => <div className="glass-card flex h-full flex-col rounded-[1.5rem] p-5 md:p-6">
            <div className="flex items-start justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Estoque mínimo</p><h2 className="mt-1 font-[Nexa] text-2xl font-bold">Alertas de materiais</h2></div>
              <Button size="sm" variant="outline" onClick={() => setLocation("/materiais")}>Ver todos</Button>
            </div>
            <div className="mt-5 min-h-0 flex-1 space-y-3 overflow-auto">
              {lowMaterials.length ? lowMaterials.map(item => (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50/70 p-3" key={item.id}>
                  <div><p className="font-semibold">{item.name}</p><p className="text-sm text-amber-800">{item.stock.toFixed(2)} em estoque; mínimo {item.minimum.toFixed(2)}</p></div>
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                </div>
              )) : <div className="rounded-xl bg-emerald-50 p-5 text-sm text-emerald-800">Nenhum material abaixo do estoque mínimo.</div>}
            </div>
          </div>,
        },
      ]}
    />
  </div>;
}
