import { CalendarBoard } from "@/components/calendar/CalendarBoard";
import { CalendarDays } from "lucide-react";

export default function CalendarioComercial() {
  return (
    <div className="relative isolate space-y-6 overflow-hidden">
      <div className="plane plane-blue -right-10 top-6 h-40 w-80 rounded-[2.5rem] opacity-55" />
      <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
        <div className="plane plane-teal -left-14 -bottom-16 h-40 w-64 rounded-[2rem] opacity-50" />
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-primary"><CalendarDays className="h-4 w-4" />Comercial</p>
          <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Calendário</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Carga de produção por dia e agenda de eventos. Novos lançamentos são feitos pela Central de Sistemas.</p>
        </div>
      </section>
      <section className="glass-card rounded-[1.5rem] p-5 md:p-6">
        <CalendarBoard canEdit={false} />
      </section>
    </div>
  );
}
