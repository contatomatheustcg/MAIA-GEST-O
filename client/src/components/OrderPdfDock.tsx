import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { downloadEstimatePdf, downloadServiceOrderPdf } from "@/lib/orderPdf";
import { trpc } from "@/lib/trpc";
import { FileDown, FileText } from "lucide-react";
import { useState } from "react";

export function OrderPdfDock() {
  const [open, setOpen] = useState(false); const [selectedId, setSelectedId] = useState(""); const { data: orders = [] } = trpc.print.orders.list.useQuery(); const selected = orders.find(order => String(order.id) === selectedId);
  return <><Button className="fixed bottom-6 right-6 z-40 rounded-full shadow-lg" onClick={() => setOpen(true)}><FileText className="mr-2 h-4 w-4" />PDF da OS</Button><Dialog open={open} onOpenChange={setOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle className="font-[Nexa] text-2xl">Documento da Ordem de Serviço</DialogTitle><DialogDescription>Baixe um orçamento para envio ao cliente ou uma OS detalhada para o fluxo interno.</DialogDescription></DialogHeader><div className="space-y-4"><select className="flex h-10 w-full rounded-md border bg-background px-3 text-sm" value={selectedId} onChange={event => setSelectedId(event.target.value)}><option value="">Selecione uma OS</option>{orders.map(order => <option key={order.id} value={order.id}>{order.osNumber} · {order.customerName}</option>)}</select><div className="grid gap-3 sm:grid-cols-2"><Button variant="outline" disabled={!selected} onClick={() => selected && downloadEstimatePdf(selected)}><FileText className="mr-2 h-4 w-4" />Orçamento PDF</Button><Button disabled={!selected} onClick={() => selected && downloadServiceOrderPdf(selected)}><FileDown className="mr-2 h-4 w-4" />OS em PDF</Button></div></div></DialogContent></Dialog></>;
}
