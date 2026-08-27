import { formatCurrency } from "@/lib/dates";
import { PieChart as PieChartIcon, TrendingUp } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

const COLORS = { comercial: "#0d9488", atendimento: "#6366f1" };

export function ChannelSplit({ comercial, atendimento }: { comercial: { total: number; count: number }; atendimento: { total: number; count: number } }) {
  const total = comercial.total + atendimento.total;
  const comercialShare = total > 0 ? (comercial.total / total) * 100 : 0;
  const atendimentoShare = total > 0 ? (atendimento.total / total) * 100 : 0;
  const leader = comercial.total === atendimento.total ? null : comercial.total > atendimento.total ? "Comercial" : "Atendimento";
  const data = [
    { name: "Comercial", value: comercial.total || 0.0001, color: COLORS.comercial },
    { name: "Atendimento", value: atendimento.total || 0.0001, color: COLORS.atendimento },
  ];

  return (
    <div className="glass-card relative overflow-hidden rounded-[1.5rem] p-6">
      <div className="plane plane-blue -right-10 -top-10 h-32 w-48 rounded-[2rem] opacity-40" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center">
        <div className="lg:w-64 lg:flex-shrink-0 lg:border-r lg:border-border/70 lg:pr-6">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><TrendingUp className="h-5 w-5" /></div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-muted-foreground">Canal dominante</p>
          </div>
          <p className="mt-5 font-[Nexa] text-4xl font-black">{leader ?? "Empate"}</p>
          <p className="mt-2 text-sm text-muted-foreground">Maior fatia do faturamento no período.</p>
        </div>

        <div className="flex flex-1 items-center gap-6">
          <div className="relative h-32 w-32 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={42} outerRadius={58} paddingAngle={3} startAngle={90} endAngle={-270} stroke="none">
                  {data.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
              <PieChartIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Canais</span>
            </div>
          </div>

          <div className="flex-1 divide-y divide-border/70">
            <div className="flex items-center justify-between gap-4 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS.comercial }} />
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Comercial</p><p className="font-[Nexa] text-lg font-bold">{formatCurrency(comercial.total)}</p></div>
              </div>
              <span className="font-[Nexa] text-2xl font-black" style={{ color: COLORS.comercial }}>{comercialShare.toFixed(1)}%</span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-3">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS.atendimento }} />
                <div><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Atendimento</p><p className="font-[Nexa] text-lg font-bold">{formatCurrency(atendimento.total)}</p></div>
              </div>
              <span className="font-[Nexa] text-2xl font-black" style={{ color: COLORS.atendimento }}>{atendimentoShare.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
