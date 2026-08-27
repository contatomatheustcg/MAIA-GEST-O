import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { trpc } from "@/lib/trpc";
import { Box, Edit3, Plus, Power, Trash2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

type ProductForm = { name: string; sku: string; unit: string; active: boolean };
const blankProduct = (): ProductForm => ({ name: "", sku: "", unit: "unidades", active: true });

export default function Products() {
  const utils = trpc.useUtils();
  const { data: products = [], isLoading } = trpc.catalog.list.useQuery();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(() => blankProduct());
  const invalidate = async () => { await Promise.all([utils.catalog.list.invalidate(), utils.dashboard.invalidate()]); };
  const create = trpc.catalog.create.useMutation({ onSuccess: invalidate });
  const update = trpc.catalog.update.useMutation({ onSuccess: invalidate });
  const remove = trpc.catalog.delete.useMutation({ onSuccess: invalidate });
  const isSaving = create.isPending || update.isPending;
  const openNew = () => { setEditingId(null); setForm(blankProduct()); setDialogOpen(true); };
  const openEdit = (product: (typeof products)[number]) => { setEditingId(product.id); setForm({ name: product.name, sku: product.sku ?? "", unit: product.unit, active: product.active === 1 }); setDialogOpen(true); };
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (editingId) await update.mutateAsync({ id: editingId, ...form, sku: form.sku || undefined });
      else await create.mutateAsync({ name: form.name, sku: form.sku || undefined, unit: form.unit });
      toast.success(editingId ? "Produto atualizado." : "Produto cadastrado.");
      setDialogOpen(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar o produto."); }
  };
  const handleDelete = async (id: number) => {
    if (!window.confirm("Excluir este produto? Produtos com lançamentos devem ser apenas desativados.")) return;
    try { await remove.mutateAsync({ id }); toast.success("Produto excluído."); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível excluir o produto."); }
  };

  return (
    <div className="relative isolate space-y-6 overflow-hidden">
      <div className="plane plane-coral -right-5 top-3 h-32 w-60 rounded-3xl opacity-60" />
      <section className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 md:p-8"><div className="plane plane-blue -left-16 -bottom-12 h-32 w-64 rounded-[2rem] opacity-60" /><div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Catálogo</p><h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight md:text-4xl">Produtos que movem a operação</h1><p className="mt-3 max-w-2xl text-muted-foreground">Mantenha o catálogo limpo para filtrar e comparar a produção e as vendas por item.</p></div><Button onClick={openNew}><Plus className="mr-2 h-4 w-4" />Novo produto</Button></div></section>
      <section className="glass-card overflow-hidden rounded-[1.5rem]"><div className="flex items-center justify-between border-b border-border/70 px-5 py-4 md:px-6"><div><h2 className="font-[Nexa] text-xl font-bold">Catálogo de produtos</h2><p className="mt-1 text-sm text-muted-foreground">Ative ou desative itens sem perder o histórico.</p></div><Badge variant="secondary" className="rounded-full px-3 py-1">{products.length} itens</Badge></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50/70 text-xs uppercase tracking-[0.12em] text-muted-foreground"><tr><th className="px-6 py-3">Produto</th><th className="px-4 py-3">Código</th><th className="px-4 py-3">Unidade</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Ações</th></tr></thead><tbody className="divide-y divide-border/70">{isLoading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td><td className="px-4 py-4"><Skeleton className="h-4 w-16" /></td><td className="px-4 py-4"><Skeleton className="h-4 w-16" /></td><td className="px-4 py-4"><Skeleton className="h-5 w-16 rounded-full" /></td><td className="px-4 py-4"><div className="flex justify-end gap-2"><Skeleton className="h-8 w-8 rounded-md" /><Skeleton className="h-8 w-8 rounded-md" /><Skeleton className="h-8 w-8 rounded-md" /></div></td></tr>)}{!isLoading && !products.length && <tr><td colSpan={5} className="px-6 py-8"><EmptyState icon={Box} title="Nenhum produto cadastrado" description="Cadastre um novo produto para começar a vinculá-lo à produção e às vendas." /></td></tr>}{!isLoading && products.map(product => <tr key={product.id} className="hover:bg-cyan-50/40"><td className="px-6 py-4 font-semibold">{product.name}</td><td className="px-4 py-4 text-muted-foreground">{product.sku || "—"}</td><td className="px-4 py-4">{product.unit}</td><td className="px-4 py-4"><Badge className={product.active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : "bg-slate-100 text-slate-500 hover:bg-slate-100"}>{product.active ? "Ativo" : "Inativo"}</Badge></td><td className="px-4 py-4"><div className="flex justify-end gap-2"><Button variant="ghost" size="icon" aria-label="Editar produto" onClick={() => openEdit(product)}><Edit3 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={product.active ? "Desativar produto" : "Ativar produto"} onClick={() => update.mutate({ id: product.id, name: product.name, sku: product.sku ?? undefined, unit: product.unit, active: !product.active }, { onSuccess: () => toast.success(product.active ? "Produto desativado." : "Produto ativado."), onError: () => toast.error("Não foi possível atualizar o status.") })}><Power className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label="Excluir produto" onClick={() => handleDelete(product.id)}><Trash2 className="h-4 w-4" /></Button></div></td></tr>)}</tbody></table></div></section>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="sm:max-w-[500px]"><DialogHeader><DialogTitle className="font-[Nexa] text-2xl">{editingId ? "Editar produto" : "Novo produto"}</DialogTitle><DialogDescription>Os produtos são usados para vincular produção e vendas.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={handleSubmit}><div className="space-y-2"><Label htmlFor="name">Nome do produto</Label><Input id="name" required value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="sku">Código <span className="text-muted-foreground">(opcional)</span></Label><Input id="sku" value={form.sku} onChange={event => setForm(current => ({ ...current, sku: event.target.value }))} /></div><div className="space-y-2"><Label htmlFor="unit">Unidade</Label><Input id="unit" required value={form.unit} onChange={event => setForm(current => ({ ...current, unit: event.target.value }))} /></div></div>{editingId && <label className="flex items-center gap-3 rounded-xl bg-muted/70 px-3 py-3 text-sm"><input type="checkbox" checked={form.active} onChange={event => setForm(current => ({ ...current, active: event.target.checked }))} />Produto ativo para novos lançamentos</label>}<DialogFooter><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button><Button type="submit" disabled={isSaving}>{isSaving ? "Salvando…" : "Salvar produto"}</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  );
}
