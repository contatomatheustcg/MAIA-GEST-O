type ServiceOrderDocument = {
  osNumber: string;
  customerName: string;
  productName: string;
  finishName?: string;
  materialName?: string;
  sellerName: string;
  quantity: string | number;
  width?: string | number | null;
  height?: string | number | null;
  dueAt: number | Date;
  priority: string;
  productionStatus: string;
  shippingStatus: string;
  quotedValue: string | number;
  materialCostSnapshot?: string | number | null;
  notes?: string | null;
};

type PdfPage = { commands: string[]; y: number };

const stageLabels: Record<string, string> = { new: "Novo", art: "Arte", print: "Impressão", finishing: "Acabamento", completed: "Concluída", waiting: "Aguardando", picking: "Separação", ready: "Pronto para expedição", delivered: "Entregue" };
const priorityLabels: Record<string, string> = { normal: "Normal", high: "Alta", urgent: "Urgente" };
const colors = { navy: "0.035 0.157 0.208", teal: "0.04 0.55 0.65", aqua: "0.34 0.81 0.76", ink: "0.075 0.11 0.14", muted: "0.33 0.41 0.45", line: "0.84 0.9 0.91", surface: "0.96 0.98 0.98", white: "1 1 1" };

function formatMoney(value: string | number) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value)); }
function formatDate(value: number | Date) { return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(new Date(value)); }
function sanitize(text: string) { return text.replace(/[–—]/g, "-").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)").replace(/\r?\n/g, " "); }
function latin1(value: string) { const bytes = new Uint8Array(value.length); for (let index = 0; index < value.length; index += 1) bytes[index] = value.charCodeAt(index) <= 255 ? value.charCodeAt(index) : 63; return bytes; }
function wrap(text: string, length = 88) { const words = text.trim().split(/\s+/); const lines: string[] = []; let current = ""; words.forEach(word => { const candidate = current ? `${current} ${word}` : word; if (candidate.length > length && current) { lines.push(current); current = word; } else current = candidate; }); if (current) lines.push(current); return lines; }

function text(page: PdfPage, value: string, x: number, y: number, size = 10, bold = false, color = colors.ink) { page.commands.push(`${color} rg BT /${bold ? "F2" : "F1"} ${size} Tf ${x} ${y} Td (${sanitize(value)}) Tj ET`); }
function rect(page: PdfPage, x: number, y: number, width: number, height: number, color: string) { page.commands.push(`${color} rg ${x} ${y} ${width} ${height} re f`); }
function border(page: PdfPage, x: number, y: number, width: number, height: number, color = colors.line) { page.commands.push(`${color} RG 0.7 w ${x} ${y} ${width} ${height} re S`); }

function createPage(title: string, reference: string, pageNumber: number): PdfPage {
  const page: PdfPage = { commands: [], y: 700 };
  rect(page, 0, 730, 595, 112, colors.navy); rect(page, 0, 730, 10, 112, colors.aqua); rect(page, 418, 760, 127, 46, colors.teal);
  text(page, "GRÁFICA OS", 42, 808, 10, true, colors.aqua); text(page, "Gestão integrada de produção", 42, 792, 8.5, false, "0.75 0.9 0.9");
  text(page, title, 42, 758, 23, true, colors.white); text(page, reference, 430, 789, 9, true, colors.white); text(page, `Página ${pageNumber}`, 430, 773, 8, false, "0.85 0.96 0.96");
  return page;
}

function section(page: PdfPage, title: string) { rect(page, 42, page.y - 16, 3, 15, colors.teal); text(page, title, 53, page.y - 11, 9, true, colors.teal); page.y -= 30; }
function field(page: PdfPage, label: string, value: string, x: number, width: number) { text(page, label.toUpperCase(), x, page.y, 7.5, true, colors.muted); text(page, value || "Não informado", x, page.y - 16, 10, true, colors.ink); page.commands.push(`${colors.line} RG 0.45 w ${x} ${page.y - 24} m ${x + width} ${page.y - 24} l S`); }
function ensureSpace(pages: PdfPage[], title: string, reference: string, minimum: number) { let page = pages.at(-1)!; if (page.y - minimum < 72) { page = createPage(title, reference, pages.length + 1); pages.push(page); } return page; }
function footer(page: PdfPage) { page.commands.push(`${colors.line} RG 0.6 w 42 48 m 553 48 l S`); text(page, "Documento emitido pelo sistema Gráfica OS", 42, 31, 7.7, false, colors.muted); text(page, new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date()), 449, 31, 7.7, false, colors.muted); }

function createProfessionalPdf(kind: "estimate" | "service_order", order: ServiceOrderDocument) {
  const title = kind === "estimate" ? "ORÇAMENTO COMERCIAL" : "ORDEM DE SERVIÇO";
  const reference = kind === "estimate" ? `ORÇAMENTO · ${order.osNumber}` : `OS · ${order.osNumber}`;
  const pages = [createPage(title, reference, 1)]; let page = pages[0];

  section(page, "DADOS DO CLIENTE");
  rect(page, 42, page.y - 43, 511, 48, colors.surface); border(page, 42, page.y - 43, 511, 48); field(page, "Cliente", order.customerName, 56, 222); field(page, "Vendedor responsável", order.sellerName, 310, 228); page.y -= 62;

  page = ensureSpace(pages, title, reference, 128); section(page, "ESPECIFICAÇÃO DO PEDIDO");
  rect(page, 42, page.y - 91, 511, 96, colors.surface); border(page, 42, page.y - 91, 511, 96);
  const dimensions = order.width && order.height ? `${order.width} m × ${order.height} m` : "Sob consulta";
  field(page, "Produto", order.productName, 56, 222); field(page, "Quantidade", String(order.quantity || "Não informada"), 310, 228); page.y -= 37; field(page, "Dimensões", dimensions, 56, 222); field(page, "Material", order.materialName || "Não informado", 310, 228); page.y -= 37; field(page, "Acabamento", order.finishName || "Não informado", 56, 482); page.y -= 49;

  page = ensureSpace(pages, title, reference, 114); section(page, "CONDIÇÕES COMERCIAIS");
  rect(page, 42, page.y - 77, 511, 82, colors.surface); border(page, 42, page.y - 77, 511, 82);
  field(page, "Prazo previsto", formatDate(order.dueAt), 56, 222); field(page, "Prioridade", priorityLabels[order.priority] || order.priority, 310, 228); page.y -= 40;
  const valueLabel = kind === "estimate" ? "VALOR DO ORÇAMENTO" : "VALOR COMERCIAL"; rect(page, 56, page.y - 27, 482, 32, colors.navy); text(page, valueLabel, 69, page.y - 15, 8.5, true, "0.75 0.9 0.9"); text(page, formatMoney(order.quotedValue), 425, page.y - 18, 15, true, colors.white); page.y -= 49;

  page = ensureSpace(pages, title, reference, 90); section(page, "OBSERVAÇÕES");
  const notes = wrap(order.notes?.trim() || "Sem observações adicionais."); rect(page, 42, page.y - (notes.length * 14 + 19), 511, notes.length * 14 + 24, colors.surface); border(page, 42, page.y - (notes.length * 14 + 19), 511, notes.length * 14 + 24); notes.forEach((line, index) => text(page, line, 56, page.y - 15 - index * 14, 9.4, false, colors.ink)); page.y -= notes.length * 14 + 38;

  const closing = kind === "estimate" ? "Este orçamento é válido por 7 dias corridos. A produção será iniciada após a aprovação comercial e técnica." : `Produção: ${stageLabels[order.productionStatus] || order.productionStatus} · Expedição: ${stageLabels[order.shippingStatus] || order.shippingStatus}. Conferir arte, material, acabamento e prazo antes de movimentar a OS.`;
  page = ensureSpace(pages, title, reference, 62); rect(page, 42, page.y - 42, 511, 47, "0.91 0.97 0.97"); text(page, kind === "estimate" ? "CONDIÇÕES DE VALIDADE" : "CONTROLE OPERACIONAL", 56, page.y - 13, 8, true, colors.teal); wrap(closing, 86).slice(0, 2).forEach((line, index) => text(page, line, 56, page.y - 28 - index * 12, 8.6, false, colors.ink));
  pages.forEach(footer);

  const pageObjectStart = 3; const contentObjectStart = pageObjectStart + pages.length; const fontRegular = contentObjectStart + pages.length; const fontBold = fontRegular + 1;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pages.map((_, index) => `${pageObjectStart + index} 0 R`).join(" ")}] /Count ${pages.length} >>`,
    ...pages.map((_, index) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${contentObjectStart + index} 0 R >>`),
    ...pages.map(pageData => { const stream = pageData.commands.join("\n"); return `<< /Length ${latin1(stream).length} >>\nstream\n${stream}\nendstream`; }),
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  let pdf = "%PDF-1.4\n%âãÏÓ\n"; const offsets = [0]; objects.forEach((object, index) => { offsets.push(latin1(pdf).length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; }); const xref = latin1(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([latin1(pdf)], { type: "application/pdf" });
}

function downloadPdf(blob: Blob, filename: string) { const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 500); }

export function downloadEstimatePdf(order: ServiceOrderDocument) { downloadPdf(createProfessionalPdf("estimate", order), `Orcamento-${order.osNumber}.pdf`); }
export function downloadServiceOrderPdf(order: ServiceOrderDocument) { downloadPdf(createProfessionalPdf("service_order", order), `OS-${order.osNumber}.pdf`); }
