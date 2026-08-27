import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadEstimatePdf, downloadServiceOrderPdf } from "./orderPdf";

const order = { osNumber: "OS-2026-ABC123", customerName: "Cliente Teste", productName: "Banner", finishName: "Ilhós", materialName: "Lona", sellerName: "Vendedor", quantity: 2, width: 1.2, height: 0.8, dueAt: Date.UTC(2026, 7, 20), priority: "normal", productionStatus: "new", shippingStatus: "waiting", quotedValue: 250, notes: "Aprovar arte antes de produzir." };

afterEach(() => vi.unstubAllGlobals());

describe("documentos PDF", () => {
  it("gera o download do orçamento em PDF", () => {
    const click = vi.fn(); const anchor = { href: "", download: "", click }; const createObjectURL = vi.fn(() => "blob:estimate");
    vi.stubGlobal("document", { createElement: vi.fn(() => anchor) }); vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() }); vi.stubGlobal("window", { setTimeout: vi.fn() });
    downloadEstimatePdf(order);
    expect(createObjectURL).toHaveBeenCalledOnce(); expect(anchor.download).toBe("Orcamento-OS-2026-ABC123.pdf"); expect(click).toHaveBeenCalledOnce();
  });

  it("gera o download da Ordem de Serviço em PDF", () => {
    const click = vi.fn(); const anchor = { href: "", download: "", click }; const createObjectURL = vi.fn(() => "blob:os");
    vi.stubGlobal("document", { createElement: vi.fn(() => anchor) }); vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() }); vi.stubGlobal("window", { setTimeout: vi.fn() });
    downloadServiceOrderPdf(order);
    expect(createObjectURL).toHaveBeenCalledOnce(); expect(anchor.download).toBe("OS-OS-2026-ABC123.pdf"); expect(click).toHaveBeenCalledOnce();
  });
});
