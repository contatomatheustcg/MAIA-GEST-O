import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { usePeriodFilter } from "@/contexts/PeriodFilterContext";
import { currentMonthKey, formatCurrency, formatQuantity, fromDateInput, toDateInput } from "@/lib/dates";
import { trpc } from "@/lib/trpc";
import { Edit3, Factory, Plus, ReceiptText, Trash2 } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";

type EntryKind = "production" | "sale";
type FormState = { kind: EntryKind; productId: string; quantity: string; totalValue: string; date: string; notes: string };

const emptyForm = (kind: EntryKind = "production"): FormState => ({ kind, productId: "", quantity: "", totalValue: "", date: toDateInput(Date.now()), notes: "" });

export default function Entries() {
  const utils = trpc.useUtils();
  const { range } = usePeriodFilter();
  const { data: products = [], isLoading: isLoadingProducts } = trpc.catalog.list.useQuery();
  const { data: entries = [], isLoading: isLoadingEntries } = trpc.operations.list.useQuery({ startAt: range.startAt, endAt: range.endAt });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm());

  const invalidate = async () => {
    await Promise.all([utils.operations.list.invalidate(), utils.dashboard.invalidate()]);
  };
  const createProduction = trpc.operations.createProduction.useMutation({ onSuccess: invalidate });
  const updateProduction = trpc.operations.updateProduction.useMutation({ onSuccess: invalidate });
  const createSale = trpc.operations.createSale.useMutation({ onSuccess: invalidate });
  const updateSale = trpc.operations.updateSale.useMutation({ onSuccess: invalidate });
  const deleteProduction = trpc.operations.deleteProduction.useMutation({ onSuccess: invalidate });
  const deleteSale = trpc.operations.deleteSale.useMutation({ onSuccess: invalidate });
  const isSaving = createProduction.isPending || updateProduction.isPending || createSale.isPending || updateSale.isPending;

  const activeProducts = useMemo(() => products.filter(product => product.active === 1), [products]);
  const openNew = (kind: EntryKind) => {
    setEditingId(null);
    setForm({ ...emptyForm(kind), productId: activeProducts[0] ? String(activeProducts[0].id) : "" });
    setDialogOpen(true);
  };
  const openEdit = (entry: (typeof entries)[number]) => {
    setEditingId(entry.id);
    setForm({ kind: entry.kind, productId: String(entry.productId), quantity: String(entry.quantity), totalValue: entry.kind === "sale" ? String(entry.totalValue) : "", date: toDateInput(entry.occurredAt), notes: entry.notes ?? "" });
    setDialogOpen(true);
  };
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.productId) return toast.error("Cadastre e selecione um produto antes de salvar.");
    const base = { productId: Number(form.productId), quantity: Number(form.quantity), occurredAt: fromDateInput(form.date), notes: form.notes || undefined };
    try {
      if (form.kind === "production") {
        if (editingId) await updateProduction.mutateAsync({ id: editingId, ...base });
        else await createProduction.mutateAsync(base);
      } else {
        const sale = { ...base, totalValue: Number(form.totalValue) };
        if (editingId) await updateSale.mutateAsync({ id: editingId, ...sale });
        else await createSale.mutateAsync(sale);
      }
      toast.success(editingId ? "Lançamento atualizado." : "Lançamento registrado.");
      setDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o lançamento.");
    }
  };
  const handleDelete = async (entry: (typeof entries)[number]) => {
    if (!window.confirm(`Excluir este lançamento de ${entry.kind === "sale" ? "venda" : "produção"}?`)) return;
    try {
      if (entry.kind === "sale") await deleteSale.mutateAsync({ id: entry.id });
      else await deleteProduction.mutateAsync({ id: entry.id });
      toast.success("Lançamento excluído.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir o lançamento.");
    }
  };

  return (
    <div className="relative isolate space-y-6 overflow-hidden">
      <div className="plane plane-blue -right-6 top-1 h-32 w-64 rounded-3xl opacity-60" />
      <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8">
        <div className="plane plane-teal -right-18 -top-14 h-36 w-72 rounded-[2rem] opacity-75" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Operação diária</p>
            <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Lançamentos em um só fluxo</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">Registre o que foi produzido e vendido. Cada lançamento atualiza o comparativo, os KPIs e o avanço das metas.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="bg-white/70" disabled={!activeProducts.length} onClick={() => openNew("production")}><Factory className="mr-2 h-4 w-4" />Produção</Button>
            <Button className="bg-[#ed7469] text-white hover:bg-[#d96259]" disabled={!activeProducts.length} onClick={() => openNew("sale")}><ReceiptText className="mr-2 h-4 w-4" />Nova venda</Button>
          </div>
        </div>
        {!isLoadingProducts && !activeProducts.length && <p className="relative mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Primeiro, crie pelo menos um produto ativo na aba <strong>Produtos</strong>.</p>}
      </section>

      <section className="glass-card overflow-hidden rounded-[1.5rem]">
        <div className="flex items-center justify-between border-b border-border/70 px-5 py-4 md:px-6">
          <div>
            <h2 className="font-[Nexa] text-xl font-bold">Histórico de lançamentos</h2>
            <p className="mt-1 text-sm text-muted-foreground">Todos os registros ficam disponíveis para edição ou exclusão.</p>
          </div>
          <Badge variant="secondary" className="rounded-full px-3 py-1">{entries.length} registros</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50/70 text-xs uppercase tracking-[0.12em] text-muted-foreground"><tr><th className="px-6 py-3 font-semibold">Tipo</th><th className="px-4 py-3 font-semibold">Produto</th><th className="px-4 py-3 font-semibold">Data</th><th className="px-4 py-3 font-semibold">Quantidade</th><th className="px-4 py-3 font-semibold">Valor</th><th className="px-4 py-3 text-right font-semibold">Ações</th></tr></thead>
            <tbody className="divide-y divide-border/70">
              {isLoadingEntries && Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>
                  <td className="px-6 py-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
                  <td className="px-4 py-4"><Skeleton className="h-4 w-32" /></td>
                  <td className="px-4 py-4"><Skeleton className="h-4 w-20" /></td>
                  <td className="px-4 py-4"><Skeleton className="h-4 w-12" /></td>
                  <td className="px-4 py-4"><Skeleton className="h-4 w-16" /></td>
                  <td className="px-4 py-4"><div className="flex justify-end gap-2"><Skeleton className="h-8 w-8 rounded-md" /><Skeleton className="h-8 w-8 rounded-md" /></div></td>
                </tr>
              ))}
              {!isLoadingEntries && !entries.length && <tr><td colSpan={6} className="px-6 py-8"><EmptyState icon={ReceiptText} title="Nenhum lançamento encontrado" description="Registre uma produção ou venda para vê-la aqui." /></td></tr>}
              {!isLoadingEntries && entries.map(entry => <tr key={`${entry.kind}-${entry.id}`} className="transition-colors hover:bg-cyan-50/40"><td className="px-6 py-4"><Badge variant={entry.kind === "sale" ? undefined : "info"} className={entry.kind === "sale" ? "bg-[#fff0ee] text-[#bd4f49] hover:bg-[#fff0ee]" : undefined}>{entry.kind === "sale" ? "Venda" : "Produção"}</Badge></td><td className="px-4 py-4 font-semibold">{entry.productName}</td><td className="px-4 py-4 text-muted-foreground">{new Intl.DateTimeFormat("pt-BR").format(new Date(entry.occurredAt))}</td><td className="px-4 py-4 font-medium">{formatQuantity(entry.quantity)}</td><td className="px-4 py-4 font-medium">{entry.kind === "sale" ? formatCurrency(entry.totalValue) : "—"}</td><td className="px-4 py-4"><div className="flex justify-end gap-2"><Button size="icon" variant="ghost" aria-label="Editar lançamento" onClick={() => openEdit(entry)}><Edit3 className="h-4 w-4" /></Button><Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" aria-label="Excluir lançamento" onClick={() => handleDelete(entry)}><Trash2 className="h-4 w-4" /></Button></div></td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader><DialogTitle className="font-[Nexa] text-2xl">{editingId ? "Editar lançamento" : form.kind === "sale" ? "Registrar venda" : "Registrar produção"}</DialogTitle><DialogDescription>Preencha os dados para refletir o movimento do período selecionado.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={handleSubmit}>
            {!editingId ? <div className="grid grid-cols-2 gap-3"><Button type="button" variant={form.kind === "production" ? "default" : "outline"} onClick={() => setForm(current => ({ ...current, kind: "production" }))}>Produção</Button><Button type="button" variant={form.kind === "sale" ? "default" : "outline"} onClick={() => setForm(current => ({ ...current, kind: "sale" }))}>Venda</Button></div> : <Badge variant="info" className="w-fit">Tipo: {form.kind === "sale" ? "Venda" : "Produção"}</Badge>}
            <div className="space-y-2"><Label htmlFor="product">Produto</Label><select id="product" className="flex h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.productId} onChange={event => setForm(current => ({ ...current, productId: event.target.value }))} required><option value="" disabled>Selecione um produto</option>{activeProducts.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</select></div>
            <div className={form.kind === "sale" ? "grid gap-4 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-2"}><div className="space-y-2"><Label htmlFor="quantity">Quantidade</Label><Input id="quantity" type="number" min="0.01" step="0.01" required value={form.quantity} onChange={event => setForm(current => ({ ...current, quantity: event.target.value }))} /></div>{form.kind === "sale" && <div className="space-y-2"><Label htmlFor="totalValue">Valor total (R$)</Label><Input id="totalValue" type="number" min="0" step="0.01" required value={form.totalValue} onChange={event => setForm(current => ({ ...current, totalValue: event.target.value }))} /></div>}<div className="space-y-2"><Label htmlFor="date">Data</Label><Input id="date" type="date" required value={form.date} onChange={event => setForm(current => ({ ...current, date: event.target.value }))} /></div></div>
            <div className="space-y-2"><Label htmlFor="notes">Observação <span className="text-muted-foreground">(opcional)</span></Label><Textarea id="notes" value={form.notes} onChange={event => setForm(current => ({ ...current, notes: event.target.value }))} /></div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button><Button type="submit" disabled={isSaving}>{isSaving ? "Salvando…" : "Salvar lançamento"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
