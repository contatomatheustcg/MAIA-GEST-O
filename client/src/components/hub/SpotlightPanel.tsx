import { Icon } from "@iconify/react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

export interface SpotlightSystem {
  name: string;
  tag: string;
  description: string;
  icon: string;
  tint: string;
  href: string;
}

const CAPABILITIES = [
  { label: "Controle", icon: "mdi:tune-variant" },
  { label: "Gestão", icon: "mdi:account-group" },
  { label: "Parâmetros", icon: "mdi:cog-sync-outline" },
];

const HUB_TINT = "#0891b2";
const HUB_NAME = "Central de Sistemas";
const HUB_DESCRIPTION =
  "Acesse os sistemas da operação a partir de um único lugar, com login único e permissões por equipe.";

export function SpotlightPanel({ active }: { active: SpotlightSystem | null }) {
  const [, setLocation] = useLocation();
  const tint = active?.tint ?? HUB_TINT;

  return (
    <aside className="sticky top-6 hidden h-fit w-[320px] flex-shrink-0 xl:block">
      <div className="hub-card overflow-hidden">
        <motion.div
          key={active?.name ?? "hub"}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <div
            className="relative flex h-36 items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${tint}22, ${tint}05)` }}
          >
            <div
              className="hub-icon-tile h-16 w-16"
              style={{ color: tint, background: `${tint}18`, borderColor: `${tint}30` }}
            >
              <Icon icon={active?.icon ?? "mdi:view-grid-outline"} className="h-8 w-8" />
            </div>
          </div>

          <div className="p-5">
            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">
              {active?.tag ?? "Plataforma"}
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-[var(--hub-foreground)]">{active?.name ?? HUB_NAME}</h3>

            <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--hub-muted-foreground)]">
              {active ? `O que é o ${active.name}?` : `O que é a ${HUB_NAME}?`}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--hub-muted-foreground)]">
              {active?.description ?? HUB_DESCRIPTION}
            </p>

            {active ? (
              <button type="button" onClick={() => setLocation(active.href)} className="hub-btn hub-btn-primary mt-5 w-full justify-center">
                Acessar sistema
                <Icon icon="mdi:arrow-right" className="h-4 w-4" />
              </button>
            ) : (
              <>
                <p className="mt-5 text-xs font-bold uppercase tracking-wide text-[var(--hub-muted-foreground)]">
                  O que ela entrega?
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {CAPABILITIES.map(c => (
                    <div
                      key={c.label}
                      className="flex flex-col items-center gap-1.5 rounded-[var(--hub-radius-md)] border border-[var(--hub-border)] py-3"
                    >
                      <Icon icon={c.icon} className="h-5 w-5 text-[var(--hub-primary)]" />
                      <span className="text-[10px] font-semibold text-[var(--hub-foreground)]">{c.label}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </aside>
  );
}
