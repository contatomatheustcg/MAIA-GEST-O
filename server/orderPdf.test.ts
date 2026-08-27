import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadEstimatePdf, downloadServiceOrderPdf } from "../client/src/lib/orderPdf";

const order = { osNumber: "OS-2026-ABC123", customerName: "Cliente Teste", productName: "Banner", finishName: "Ilhós", materialName: "Lona", sellerName: "Vendedor", quantity: 2, width: 1.2, height: 0.8, dueAt: Date.UTC(2026, 7, 20), priority: "normal", productionStatus: "new", shippingStatus: "waiting", quotedValue: 250, notes: "Aprovar arte antes de produzir." };

afterEach(() => vi.unstubAllGlobals());

describe("downloads de documentos PDF", () => {
  it("cria o download do orçamento em PDF com cabeçalho e conteúdo comercial revisado", async () => {
    const click = vi.fn(); const anchor = { href: "", download: "", click }; const createObjectURL = vi.fn(() => "blob:estimate");
    vi.stubGlobal("document", { createElement: vi.fn(() => anchor) }); vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() }); vi.stubGlobal("window", { setTimeout: vi.fn() });
    downloadEstimatePdf(order);
    expect(createObjectURL).toHaveBeenCalledOnce(); expect(anchor.download).toBe("Orcamento-OS-2026-ABC123.pdf"); expect(click).toHaveBeenCalledOnce();
    const blob = createObjectURL.mock.calls[0][0] as Blob; const text = String.fromCharCode(...new Uint8Array(await blob.arrayBuffer()));
    expect(blob.type).toBe("application/pdf"); expect(text).toContain("%PDF-1.4"); expect(text).toContain("GRÁFICA OS"); expect(text).toContain("ORÇAMENTO COMERCIAL"); expect(text).toContain("DADOS DO CLIENTE"); expect(text).toContain("CONDIÇÕES COMERCIAIS");
  });

  it("cria o download profissional da Ordem de Serviço", async () => {
    const click = vi.fn(); const anchor = { href: "", download: "", click }; const createObjectURL = vi.fn(() => "blob:os");
    vi.stubGlobal("document", { createElement: vi.fn(() => anchor) }); vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() }); vi.stubGlobal("window", { setTimeout: vi.fn() });
    downloadServiceOrderPdf(order);
    expect(createObjectURL).toHaveBeenCalledOnce(); expect(anchor.download).toBe("OS-OS-2026-ABC123.pdf"); expect(click).toHaveBeenCalledOnce();
    const blob = createObjectURL.mock.calls[0][0] as Blob; const text = String.fromCharCode(...new Uint8Array(await blob.arrayBuffer()));
    expect(text).toContain("ORDEM DE SERVIÇO"); expect(text).toContain("CONTROLE OPERACIONAL"); expect(text).toContain("Produção: Novo"); expect(text).toContain("Expedição: Aguardando");
  });
});
