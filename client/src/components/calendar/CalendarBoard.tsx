import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, GraduationCap, Plus, Trash2, UserX, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const TEAMS: Array<{ key: "comercial" | "producao" | "financeiro" | "geral"; label: string }> = [
  { key: "comercial", label: "Comercial" },
  { key: "producao", label: "Produção" },
  { key: "financeiro", label: "Financeiro" },
  { key: "geral", label: "Geral" },
];

type EventType = "meeting" | "training" | "external_application";
const EVENT_LABEL: Record<EventType, string> = { meeting: "Reunião", training: "Treinamento", external_application: "Aplicação externa" };
const EVENT_ICON: Record<EventType, typeof Users> = { meeting: Users, training: GraduationCap, external_application: UserX };
const EVENT_COLOR: Record<EventType, string> = { meeting: "#6366f1", training: "#f59e0b", external_application: "#e11d48" };

const DAY_COLOR: Record<"green" | "orange" | "red", { bg: string; border: string; text: string }> = {
  green: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700" },
  orange: { bg: "bg-amber-50", border: "border-amber-300", text: "text-amber-700" },
  red: { bg: "bg-rose-50", border: "border-rose-300", text: "text-rose-700" },
};

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonthKey(monthKey: string, delta: number) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function CalendarBoard({ canEdit }: { canEdit: boolean }) {
  const utils = trpc.useUtils();
  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [eventType, setEventType] = useState<EventType>("meeting");
  const [title, setTitle] = useState("");
  const [teams, setTeams] = useState<Array<"comercial" | "producao" | "financeiro" | "geral">>([]);
  const [operatorId, setOperatorId] = useState("");
  const [notes, setNotes] = useState("");

  const { data, isLoading } = trpc.print.calendar.get.useQuery({ monthKey });
  const { data: staff = [] } = trpc.print.staff.list.useQuery(undefined, { enabled: canEdit });
  const operators = staff.filter(person => person.appRole === "finishing_operator");

  const saveEvent = trpc.print.calendar.saveEvent.useMutation({
    onSuccess: async () => { await utils.print.calendar.get.invalidate(); resetForm(); toast.success("Evento lançado no calendário."); },
    onError: error => toast.error(error.message || "Não foi possível salvar o evento."),
  });
  const deleteEvent = trpc.print.calendar.deleteEvent.useMutation({
    onSuccess: () => utils.print.calendar.get.invalidate(),
    onError: error => toast.error(error.message || "Não foi possível remover o evento."),
  });

  const [year, month] = monthKey.split("-").map(Number);
  const leadingEmptyCells = new Date(year, month - 1, 1).getDay();
  const days = data?.days ?? [];
  const orders = data?.orders ?? [];
  const events = data?.events ?? [];

  const dayEvents = useMemo(() => {
    const map = new Map<string, typeof events>();
    for (const event of events) {
      if (!map.has(event.eventDate)) map.set(event.eventDate, []);
      map.get(event.eventDate)!.push(event);
    }
    return map;
  }, [events]);

  const resetForm = () => { setTitle(""); setTeams([]); setOperatorId(""); setNotes(""); setEventType("meeting"); };

  const selectedDayInfo = days.find(d => d.date === selectedDay);
  const selectedOrders = orders.filter(o => o.dateKey === selectedDay);
  const selectedEvents = dayEvents.get(selectedDay ?? "") ?? [];

  const submitEvent = async () => {
    if (!selectedDay) return;
    if (eventType === "meeting" && teams.length === 0) { toast.error("Selecione ao menos uma equipe."); return; }
    if (eventType === "external_application" && !operatorId) { toast.error("Selecione o operador ausente."); return; }
    await saveEvent.mutateAsync({
      eventType, eventDate: selectedDay,
      title: title || undefined,
      teams: eventType === "meeting" ? teams : undefined,
      operatorId: eventType === "external_application" ? Number(operatorId) : undefined,
      notes: notes || undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-[Nexa] text-xl font-bold">{MONTHS[month - 1]} {year}</h2>
          <p className="text-sm text-muted-foreground">{isLoading ? "Carregando…" : `${events.length} evento(s) no mês`}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="icon" variant="outline" onClick={() => setMonthKey(k => shiftMonthKey(k, -1))} aria-label="Mês anterior"><ChevronLeft className="h-4 w-4" /></Button>
          <Button size="icon" variant="outline" onClick={() => setMonthKey(k => shiftMonthKey(k, 1))} aria-label="Próximo mês"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />Livre / leve</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" />Apertado</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" />Cheio</span>
        {data?.thresholds && <span className="ml-auto">A partir de {data.thresholds.orange} OS: laranja · a partir de {data.thresholds.red}: vermelho</span>}
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        {WEEKDAYS.map(day => <div key={day} className="py-1">{day}</div>)}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: leadingEmptyCells }, (_, i) => <div key={`empty-${i}`} />)}
        {days.map(day => {
          const tone = DAY_COLOR[day.color as "green" | "orange" | "red"];
          const dayNumber = Number(day.date.slice(-2));
          const dayEventList = dayEvents.get(day.date) ?? [];
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelectedDay(day.date)}
              className={cn("min-h-[76px] rounded-xl border p-2 text-left transition-transform hover:-translate-y-0.5 hover:shadow-sm", tone.bg, tone.border)}
            >
              <span className={cn("text-sm font-bold", tone.text)}>{dayNumber}</span>
              {day.osCount > 0 && <p className="mt-1 text-[10px] font-semibold text-muted-foreground">{day.osCount} OS</p>}
              {dayEventList.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {dayEventList.slice(0, 3).map(event => (
                    <span key={event.id} className="h-1.5 w-1.5 rounded-full" style={{ background: EVENT_COLOR[event.eventType as EventType] }} />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <Dialog open={Boolean(selectedDay)} onOpenChange={open => { if (!open) setSelectedDay(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedDay && new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(`${selectedDay}T12:00:00`))}</DialogTitle>
            <DialogDescription>
              {selectedDayInfo && <>{selectedDayInfo.osCount} OS em impressão/acabamento com prazo neste dia{selectedDayInfo.absentCount > 0 ? ` · ${selectedDayInfo.absentCount} operador(es) ausente(s)` : ""}.</>}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">OS com prazo no dia</h4>
              <div className="space-y-1.5">
                {selectedOrders.map(order => (
                  <div key={order.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                    <span className="font-semibold text-primary">{order.osNumber}</span>
                    <span className="text-muted-foreground">{order.customerName} · {order.productName}</span>
                  </div>
                ))}
                {!selectedOrders.length && <p className="text-sm text-muted-foreground">Nenhuma OS em impressão/acabamento com prazo neste dia.</p>}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Agenda do dia</h4>
              <div className="space-y-1.5">
                {selectedEvents.map(event => {
                  const Icon = EVENT_ICON[event.eventType as EventType];
                  return (
                    <div key={event.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm" style={{ background: `${EVENT_COLOR[event.eventType as EventType]}0d`, borderColor: `${EVENT_COLOR[event.eventType as EventType]}40` }}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0" style={{ color: EVENT_COLOR[event.eventType as EventType] }} />
                        <div>
                          <p className="font-semibold">{event.title || EVENT_LABEL[event.eventType as EventType]}</p>
                          <p className="text-xs text-muted-foreground">
                            {event.eventType === "meeting" && event.teams.length > 0 && event.teams.map(t => TEAMS.find(team => team.key === t)?.label ?? t).join(", ")}
                            {event.eventType === "external_application" && event.operatorName}
                          </p>
                        </div>
                      </div>
                      {canEdit && <Button size="icon" variant="ghost" onClick={() => deleteEvent.mutate({ id: event.id })} aria-label="Remover evento"><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>}
                    </div>
                  );
                })}
                {!selectedEvents.length && <p className="text-sm text-muted-foreground">Nenhum evento marcado.</p>}
              </div>
            </div>

            {canEdit && (
              <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground"><Plus className="h-3.5 w-3.5" />Lançar evento</h4>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(EVENT_LABEL) as EventType[]).map(type => (
                    <button key={type} type="button" onClick={() => setEventType(type)} className={cn("rounded-lg border px-2 py-2 text-xs font-semibold transition-colors", eventType === type ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted")}>
                      {EVENT_LABEL[type]}
                    </button>
                  ))}
                </div>

                {eventType === "meeting" && (
                  <div className="space-y-2">
                    <Label>Equipes</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {TEAMS.map(team => (
                        <label key={team.key} className="flex items-center gap-2 text-sm">
                          <Checkbox checked={teams.includes(team.key)} onCheckedChange={checked => setTeams(current => checked ? [...current, team.key] : current.filter(t => t !== team.key))} />
                          {team.label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {eventType === "external_application" && (
                  <div className="space-y-2">
                    <Label>Operador ausente</Label>
                    <Select value={operatorId} onValueChange={setOperatorId}>
                      <SelectTrigger><SelectValue placeholder="Selecione o operador" /></SelectTrigger>
                      <SelectContent>{operators.map(person => <SelectItem key={person.id} value={String(person.id)}>{person.name}</SelectItem>)}</SelectContent>
                    </Select>
                    {!operators.length && <p className="text-xs text-muted-foreground">Nenhum operador de acabamento cadastrado ainda.</p>}
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Título (opcional)</Label>
                  <Input value={title} onChange={event => setTitle(event.target.value)} placeholder={EVENT_LABEL[eventType]} />
                </div>
                <div className="space-y-2">
                  <Label>Observações (opcional)</Label>
                  <Textarea rows={2} value={notes} onChange={event => setNotes(event.target.value)} />
                </div>
                <Button className="w-full" disabled={saveEvent.isPending} onClick={submitEvent}>{saveEvent.isPending ? "Salvando…" : "Salvar evento"}</Button>
              </div>
            )}
          </div>

          <DialogFooter>
            <Badge variant="info">{canEdit ? "Lançamento habilitado" : "Somente visualização"}</Badge>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
