import { Icon } from "@iconify/react";
import { HubLayout } from "@/components/hub/HubLayout";
import { StatusBadge } from "@/components/design-system/StatusBadge";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

const LAYERS = [
  { label: "Client", detail: "React 19 · Vite · wouter · Tailwind 4", icon: "mdi:monitor-dashboard" },
  { label: "API", detail: "tRPC · Zod · Express", icon: "mdi:swap-horizontal" },
  { label: "Servidor", detail: "Node.js · Drizzle ORM", icon: "mdi:server" },
  { label: "Dados", detail: "MySQL / MariaDB", icon: "mdi:database-outline" },
];

const SYSTEMS = [
  { title: "Comercial", description: "Ordens de serviço, catálogo, clientes, preços e comissões.", icon: "mdi:handshake-outline", tint: "#db2777" },
  { title: "Produção", description: "Arte-finalização, Kanban de produção e expedição.", icon: "mdi:printer-outline", tint: "#d97706" },
  { title: "Estoque", description: "Materiais, custo por m², desperdício e estoque mínimo.", icon: "mdi:package-variant-closed", tint: "#059669" },
];

const ROLES = [
  { role: "Gestor", access: "Acesso total às 3 áreas, administração e regras comerciais." },
  { role: "Supervisor", access: "Acesso total às 3 áreas; sem trocar cargos de outros usuários." },
  { role: "Vendedor", access: "Área Comercial: OS, catálogo, documentos." },
  { role: "Operador de Impressão", access: "Produção: arte-finalização e impressão; Estoque: materiais." },
  { role: "Operador de Acabamento", access: "Produção: etapa de acabamento." },
  { role: "Operador de Expedição", access: "Produção: Kanban de expedição." },
];

export default function Architecture() {
  const { user } = useAuth();
  const { data: access } = trpc.print.me.useQuery(undefined, { enabled: Boolean(user) });

  return (
    <HubLayout>
      <header className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--hub-foreground)] md:text-[28px]">Arquitetura SaaS</h1>
          <p className="mt-1 text-sm text-[var(--hub-muted-foreground)]">Como a Central de Sistemas e os módulos da gráfica são construídos por baixo do capô.</p>
        </div>
      </header>

      {access && access.appRole !== "manager" ? (
        <div className="hub-card mt-8 p-6 text-sm text-[var(--hub-muted-foreground)]">Este módulo é restrito ao Gestor.</div>
      ) : (
        <div className="mt-8 space-y-8">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">Camadas técnicas</h2>
            <div className="mt-3 flex flex-wrap items-stretch gap-3">
              {LAYERS.map((layer, i) => (
                <div key={layer.label} className="flex items-stretch gap-3">
                  <div className="hub-card flex w-48 flex-col gap-2 p-4">
                    <div className="hub-icon-tile hub-icon-tile-accent h-9 w-9">
                      <Icon icon={layer.icon} className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-bold text-[var(--hub-foreground)]">{layer.label}</p>
                    <p className="text-xs text-[var(--hub-muted-foreground)]">{layer.detail}</p>
                  </div>
                  {i < LAYERS.length - 1 && (
                    <div className="flex items-center">
                      <Icon icon="mdi:arrow-right" className="h-5 w-5 text-[var(--hub-muted-foreground)]" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">Sistemas do Hub</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {SYSTEMS.map(system => (
                <div key={system.title} className="hub-card p-5">
                  <div className="hub-icon-tile h-10 w-10" style={{ color: system.tint, background: `${system.tint}18`, borderColor: `${system.tint}30` }}>
                    <Icon icon={system.icon} className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-bold text-[var(--hub-foreground)]">{system.title}</p>
                  <p className="mt-1 text-sm text-[var(--hub-muted-foreground)]">{system.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">Papéis e permissões</h2>
            <div className="hub-card mt-3 overflow-hidden">
              <div className="divide-y divide-[var(--hub-border)]">
                {ROLES.map(item => (
                  <div key={item.role} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <StatusBadge label={item.role} tone="info" />
                    <p className="text-sm text-[var(--hub-muted-foreground)]">{item.access}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </HubLayout>
  );
}
