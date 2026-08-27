import { useEffect, useState, type ReactNode } from "react";
import { ResponsiveGridLayout, useContainerWidth } from "react-grid-layout";
import { Check, GripVertical, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "react-grid-layout/css/styles.css";

export interface DashboardCard {
  id: string;
  /** Largura e altura padrão em unidades de grade (base: grade de 12 colunas) */
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  render: () => ReactNode;
}

interface LayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
}

const BREAKPOINTS = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 };
const COLS = { lg: 12, md: 12, sm: 6, xs: 4, xxs: 2 };
const BP_NAMES = Object.keys(COLS) as (keyof typeof COLS)[];

function flowLayout(cards: DashboardCard[], cols: number): LayoutItem[] {
  let x = 0, y = 0, rowH = 0;
  const out: LayoutItem[] = [];
  for (const card of cards) {
    const w = Math.min(card.w, cols);
    if (x + w > cols) { x = 0; y += rowH; rowH = 0; }
    out.push({ i: card.id, x, y, w, h: card.h, minW: Math.min(card.minW ?? 2, w), minH: card.minH ?? 2, maxW: card.maxW, maxH: card.maxH });
    x += w;
    rowH = Math.max(rowH, card.h);
  }
  return out;
}

function buildDefaultLayouts(cards: DashboardCard[]): Record<string, LayoutItem[]> {
  const layouts: Record<string, LayoutItem[]> = {};
  for (const bp of BP_NAMES) layouts[bp] = flowLayout(cards, COLS[bp]);
  return layouts;
}

function reconcileLayouts(saved: Record<string, LayoutItem[]> | null, cards: DashboardCard[]): Record<string, LayoutItem[]> {
  const cardMap = new Map(cards.map(c => [c.id, c]));
  const defaults = buildDefaultLayouts(cards);
  const result: Record<string, LayoutItem[]> = {};
  for (const bp of BP_NAMES) {
    const savedMap = new Map((saved?.[bp] ?? []).filter(item => cardMap.has(item.i)).map(item => [item.i, item]));
    result[bp] = defaults[bp].map(def => {
      const card = cardMap.get(def.i)!;
      const saved = savedMap.get(def.i);
      return {
        i: def.i,
        x: saved?.x ?? def.x,
        y: saved?.y ?? def.y,
        w: saved?.w ?? def.w,
        h: saved?.h ?? def.h,
        minW: card.minW ?? 2,
        minH: card.minH ?? 2,
        maxW: card.maxW,
        maxH: card.maxH,
      };
    });
  }
  return result;
}

// Grade de cards responsiva: cada card pode ser arrastado e redimensionado
// (largura e altura). O layout de cada sistema fica salvo no localStorage,
// por breakpoint. Fora do modo de edição os cards ficam travados.
export function EditableCardGrid({ storageKey, cards, rowHeight = 24 }: { storageKey: string; cards: DashboardCard[]; rowHeight?: number }) {
  const { width, containerRef, mounted } = useContainerWidth();
  const [editing, setEditing] = useState(false);
  const [layouts, setLayouts] = useState<Record<string, LayoutItem[]>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return reconcileLayouts(JSON.parse(saved), cards);
    } catch {}
    return buildDefaultLayouts(cards);
  });

  useEffect(() => {
    setLayouts(current => reconcileLayouts(current, cards));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.map(c => c.id).join(",")]);

  const handleLayoutChange = (_current: unknown, all: Partial<Record<string, readonly LayoutItem[]>>) => {
    setLayouts(current => {
      const next: Record<string, LayoutItem[]> = {};
      for (const bp of BP_NAMES) next[bp] = all[bp] ? [...all[bp]!] : current[bp];
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {editing
            ? "Arraste pelo cabeçalho para mover e puxe o canto inferior direito para redimensionar."
            : "Clique em \"Editar layout\" para reorganizar, redimensionar e travar os cards do jeito que preferir."}
        </p>
        <Button
          type="button"
          size="sm"
          variant={editing ? "default" : "outline"}
          className={editing ? "bg-emerald-600 text-white hover:bg-emerald-600" : "bg-white/80"}
          onClick={() => setEditing(value => !value)}
        >
          {editing ? <><Check className="mr-1.5 h-4 w-4" />Concluído</> : <><Pencil className="mr-1.5 h-4 w-4" />Editar layout</>}
        </Button>
      </div>

      <div ref={containerRef}>
        {mounted && (
          <ResponsiveGridLayout
            className="layout editable-card-grid"
            width={width}
            layouts={layouts}
            breakpoints={BREAKPOINTS}
            cols={COLS}
            rowHeight={rowHeight}
            margin={[16, 16]}
            containerPadding={[0, 0]}
            dragConfig={{ enabled: editing, handle: ".card-drag-handle" }}
            resizeConfig={{ enabled: editing, handles: ["se"] }}
            onLayoutChange={handleLayoutChange}
          >
            {cards.map(card => (
              <div key={card.id} className="h-full w-full">
                {editing && (
                  <div className="card-drag-handle absolute inset-x-0 top-0 z-20 flex h-7 cursor-grab items-center justify-center gap-1.5 rounded-t-2xl bg-slate-900/85 text-white active:cursor-grabbing">
                    <GripVertical className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-semibold uppercase tracking-wide">Arrastar</span>
                  </div>
                )}
                <div
                  className={cn(
                    "h-full w-full overflow-auto rounded-2xl [&>*]:h-full",
                    editing && "pointer-events-none select-none opacity-90 ring-2 ring-dashed ring-primary/50",
                  )}
                >
                  {card.render()}
                </div>
              </div>
            ))}
          </ResponsiveGridLayout>
        )}
      </div>
    </div>
  );
}
