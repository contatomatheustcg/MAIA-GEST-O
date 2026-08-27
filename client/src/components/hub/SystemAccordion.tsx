import { useState } from "react";
import { Icon } from "@iconify/react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

export interface AccordionSystem {
  key: string;
  title: string;
  tag: string;
  description: string;
  icon: string;
  tint: string;
  metricLabel: string;
  metricValue: string;
  href: string;
}

// Acordeão horizontal: o painel em foco (hover) ocupa a maior parte da fileira
// e mostra o conteúdo completo; os demais encolhem para uma faixa estreita
// com só o rótulo na vertical. Clicar em qualquer painel navega direto pro
// sistema, esteja ele expandido ou não.
export function SystemAccordion({
  systems,
  onHoverSystem,
  onHoverEnd,
}: {
  systems: AccordionSystem[];
  onHoverSystem?: (system: AccordionSystem) => void;
  onHoverEnd?: () => void;
}) {
  const [, setLocation] = useLocation();
  const [active, setActive] = useState(0);

  return (
    <div
      className="flex h-72 gap-3 md:h-80"
      onMouseLeave={() => {
        setActive(0);
        onHoverEnd?.();
      }}
    >
      {systems.map((system, index) => {
        const isActive = index === active;
        return (
          <div
            key={system.key}
            role="link"
            tabIndex={0}
            onClick={() => setLocation(system.href)}
            onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setLocation(system.href); } }}
            onMouseEnter={() => { setActive(index); onHoverSystem?.(system); }}
            onFocus={() => { setActive(index); onHoverSystem?.(system); }}
            style={{ flexGrow: isActive ? 6 : 1 }}
            className="group relative h-full min-w-0 flex-1 cursor-pointer overflow-hidden rounded-[1.5rem] shadow-sm transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <div className="absolute inset-0" style={{ background: `linear-gradient(155deg, ${system.tint}, ${system.tint}b3)` }} />
            <Icon icon={system.icon} className="absolute -bottom-8 -right-6 h-40 w-40 text-white/15" />

            {/* rótulo vertical: some quando o painel está em foco */}
            <div
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-opacity duration-300",
                isActive ? "opacity-0" : "opacity-100 delay-150"
              )}
            >
              <span
                className="whitespace-nowrap text-sm font-bold uppercase tracking-[0.25em] text-white/90"
                style={{ writingMode: "vertical-rl" }}
              >
                {system.title}
              </span>
            </div>

            {/* conteúdo completo: só aparece no painel em foco */}
            <div
              className={cn(
                "absolute inset-0 flex flex-col justify-end p-6 transition-opacity duration-300",
                isActive ? "opacity-100 delay-150" : "pointer-events-none opacity-0"
              )}
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/70">
                <Icon icon={system.icon} className="h-4 w-4" />
                {system.tag}
              </div>
              <h3 className="mt-2 text-2xl font-bold tracking-tight text-white">{system.title}</h3>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/80">{system.description}</p>
              <div className="mt-5 flex items-center justify-between border-t border-white/25 pt-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-white/60">{system.metricLabel}</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-white">{system.metricValue}</p>
                </div>
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
                  <Icon icon="mdi:arrow-top-right" className="h-4 w-4" />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
