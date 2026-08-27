import { cn } from "@/lib/utils";

// Placeholder do formato de um card de KPI (rótulo, valor, texto de apoio e
// ícone), mostrado enquanto os dados reais ainda não chegaram.
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("skeleton-sheen glass-card relative flex h-full flex-col overflow-hidden rounded-2xl p-5", className)}>
      <div className="flex flex-1 justify-between gap-3">
        <div className="flex-1 space-y-3">
          <div className="skeleton-bone h-2.5 w-20 rounded-full" />
          <div className="skeleton-bone h-7 w-28 rounded-lg" />
          <div className="skeleton-bone h-2.5 w-32 rounded-full" />
        </div>
        <div className="skeleton-bone h-9 w-9 flex-shrink-0 rounded-xl" />
      </div>
    </div>
  );
}
