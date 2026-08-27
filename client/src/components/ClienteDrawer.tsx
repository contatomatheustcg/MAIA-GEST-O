import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { Mail, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { CustomerStats } from "@/pages/Clientes";

export function ClienteDrawer({ customer, onClose }: { customer: CustomerStats | null; onClose: () => void }) {
  const utils = trpc.useUtils();
  const [notes, setNotes] = useState("");
  const saveNotes = trpc.print.customers.saveNotes.useMutation({ onSuccess: () => utils.print.customers.list.invalidate() });

  useEffect(() => { setNotes(customer?.notes ?? ""); }, [customer?.id]);

  if (!customer) return null;

  const save = async () => {
    try { await saveNotes.mutateAsync({ id: customer.id, notes }); toast.success("Observações salvas."); } catch { toast.error("Não foi possível salvar as observações."); }
  };

  return (
    <Sheet open={Boolean(customer)} onOpenChange={open => { if (!open) onClose(); }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{customer.name}</SheetTitle>
          <SheetDescription>Histórico de compras e observações comerciais.</SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-6">
          <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
            {customer.phone && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{customer.phone}</span>}
            {customer.email && <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{customer.email}</span>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border bg-muted/40 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Total gasto</p><p className="mt-1 font-[Nexa] text-lg font-bold text-primary">{formatCurrency(customer.totalSpent)}</p></div>
            <div className="rounded-xl border bg-muted/40 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Ticket médio</p><p className="mt-1 font-[Nexa] text-lg font-bold">{formatCurrency(customer.averageTicket)}</p></div>
            <div className="rounded-xl border bg-muted/40 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">OS emitidas</p><p className="mt-1 font-[Nexa] text-lg font-bold">{customer.purchaseCount}</p></div>
            <div className="rounded-xl border bg-muted/40 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Última compra</p><p className="mt-1 text-sm font-semibold">{new Intl.DateTimeFormat("pt-BR").format(customer.lastPurchase)}</p></div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Histórico de OS</h3>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {customer.orders.map(order => (
                <div key={order.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                  <div><p className="font-semibold text-primary">{order.osNumber}</p><p className="text-xs text-muted-foreground">{order.productName} · {new Intl.DateTimeFormat("pt-BR").format(order.createdAt)}</p></div>
                  <span className="font-bold">{formatCurrency(order.quotedValue)}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Observações</h3>
            <Textarea value={notes} onChange={event => setNotes(event.target.value)} placeholder="Preferências, combinados, contexto do cliente…" rows={4} />
            <Button className="mt-2 w-full" size="sm" disabled={saveNotes.isPending} onClick={save}>{saveNotes.isPending ? "Salvando…" : "Salvar observações"}</Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
