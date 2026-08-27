import { CalendarBoard } from "@/components/calendar/CalendarBoard";
import { HubLayout } from "@/components/hub/HubLayout";
import { trpc } from "@/lib/trpc";
import { CalendarDays } from "lucide-react";

export default function Calendario() {
  const { data: access } = trpc.print.me.useQuery();
  const canEdit = access?.appRole === "manager" || access?.appRole === "supervisor";

  return (
    <HubLayout>
      <header className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[var(--hub-foreground)] md:text-[28px]"><CalendarDays className="h-6 w-6 text-[var(--hub-primary)]" />Calendário</h1>
        <p className="mt-1 text-sm text-[var(--hub-muted-foreground)]">Carga de produção por dia e agenda de eventos da operação.</p>
      </header>
      <div className="hub-card p-5 md:p-6">
        <CalendarBoard canEdit={Boolean(canEdit)} />
      </div>
    </HubLayout>
  );
}
