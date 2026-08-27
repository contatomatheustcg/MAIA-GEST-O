import { useState } from "react";
import { Icon } from "@iconify/react";
import { useLocation } from "wouter";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { LoginGate } from "@/components/LoginGate";
import { CarouselSection } from "@/components/hub/CarouselSection";
import { HubSidebar } from "@/components/hub/HubSidebar";
import { SpotlightPanel, type SpotlightSystem } from "@/components/hub/SpotlightPanel";
import { StatusBadge } from "@/components/design-system/StatusBadge";
import { SystemAccordion } from "@/components/hub/SystemAccordion";
import { SystemCard } from "@/components/hub/SystemCard";
import { useAuth } from "@/_core/hooks/useAuth";
import { useIsMobile } from "@/hooks/useMobile";
import { useTheme } from "@/contexts/ThemeContext";
import { formatCurrency } from "@/lib/dates";
import { trpc } from "@/lib/trpc";

type AreaKey = "comercial" | "producao" | "estoque";
type AppRole = "manager" | "supervisor" | "seller" | "print_operator" | "finishing_operator" | "shipping_operator";

// Os 3 sistemas reais da gráfica. Cada um só aparece pra quem tem papel com
// acesso a pelo menos uma tela daquela área (mesmas regras da sidebar).
const AREAS: Array<{ key: AreaKey; title: string; tag: string; description: string; icon: string; tint: string; href: string; roles: AppRole[] }> = [
  {
    key: "comercial",
    title: "Comercial",
    tag: "GRÁFICA OS",
    description: "Ordens de serviço, catálogo de clientes e produtos, preços e comissões.",
    icon: "mdi:handshake-outline",
    tint: "#db2777",
    href: "/comercial/visao-geral",
    roles: ["manager", "supervisor", "seller"],
  },
  {
    key: "producao",
    title: "Produção",
    tag: "GRÁFICA OS",
    description: "Kanban de produção e expedição, do arquivo até a entrega.",
    icon: "mdi:printer-outline",
    tint: "#d97706",
    href: "/producao/visao-geral",
    roles: ["manager", "supervisor", "print_operator", "finishing_operator", "shipping_operator"],
  },
  {
    key: "estoque",
    title: "Estoque",
    tag: "GRÁFICA OS",
    description: "Materiais, dimensões, custo por m² e alertas de estoque mínimo.",
    icon: "mdi:package-variant-closed",
    tint: "#059669",
    href: "/estoque/visao-geral",
    roles: ["manager", "supervisor", "print_operator"],
  },
];

const COMING_SOON = [
  { title: "Financeiro", tag: "Em breve", icon: "mdi:cash-multiple", description: "Fluxo de caixa, contas a pagar/receber e conciliação bancária." },
  { title: "Recursos Humanos", tag: "Em breve", icon: "mdi:account-heart-outline", description: "Ponto, escalas e gestão de colaboradores da operação." },
];

function ThemeToggleButton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
      className="hub-btn-icon"
    >
      <Icon icon={theme === "dark" ? "mdi:white-balance-sunny" : "mdi:moon-waning-crescent"} className="h-4 w-4" />
    </button>
  );
}

function AvatarMenu({ name, onLogout }: { name: string; onLogout: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full">
          <Avatar className="h-9 w-9 border">
            <AvatarFallback className="text-xs font-medium">{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onLogout} className="cursor-pointer text-destructive focus:text-destructive">
          <Icon icon="mdi:logout" className="mr-2 h-4 w-4" />
          <span>Sair</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function Hub() {
  const isMobile = useIsMobile();
  const { loading, user, logout } = useAuth();
  const { data: access } = trpc.print.me.useQuery(undefined, { enabled: Boolean(user) });
  const { data: dashboard } = trpc.print.dashboard.useQuery(undefined, { enabled: Boolean(user) });
  const [spotlight, setSpotlight] = useState<SpotlightSystem | null>(null);

  if (loading) return <DashboardLayoutSkeleton />;
  if (!user) return <LoginGate />;

  const isAdmin = access?.appRole === "manager";
  const areaMetric: Record<AreaKey, { label: string; value: string }> = {
    comercial: { label: "Vendas no mês", value: dashboard ? formatCurrency(dashboard.metrics.sales) : "—" },
    producao: { label: "OS em produção", value: dashboard ? String(dashboard.metrics.inProduction) : "—" },
    estoque: { label: "Alertas de estoque", value: dashboard ? String(dashboard.lowMaterials.length) : "—" },
  };
  const systems = (access ? AREAS.filter(area => area.roles.includes(access.appRole)) : AREAS).map(area => ({
    ...area,
    metricLabel: areaMetric[area.key].label,
    metricValue: areaMetric[area.key].value,
  }));

  return (
    <div className="hub-scope flex min-h-screen w-full">
      <HubSidebar />

      <div className="flex min-w-0 flex-1 gap-6 px-5 py-6 md:px-8 md:py-8 xl:gap-8">
        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--hub-foreground)] md:text-[28px]">
                  Olá, {user.name || "Usuário"}!
                </h1>
                <StatusBadge label={isAdmin ? "Administrador" : "Usuário"} tone={isAdmin ? "info" : "neutral"} />
              </div>
              <p className="mt-1 text-sm text-[var(--hub-muted-foreground)]">Qual sistema vamos acessar hoje?</p>
            </div>

            <div className="flex items-center gap-3">
              <ThemeToggleButton />
              <AvatarMenu name={user.name || "Usuário"} onLogout={logout} />
            </div>
          </header>

          <div className="mt-8 space-y-10">
            <section>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">Meus acessos</h2>
              {isMobile ? (
                <CarouselSection title="Meus acessos">
                  {systems.map((s, i) => (
                    <SystemCard
                      key={s.title}
                      variant="featured"
                      title={s.title}
                      tag={s.tag}
                      description={s.description}
                      icon={s.icon}
                      tint={s.tint}
                      metricLabel={s.metricLabel}
                      metricValue={s.metricValue}
                      href={s.href}
                      delay={0.05 * i}
                      onHoverStart={() =>
                        setSpotlight({ name: s.title, tag: s.tag, description: s.description, icon: s.icon, tint: s.tint, href: s.href })
                      }
                      onHoverEnd={() => setSpotlight(null)}
                    />
                  ))}
                </CarouselSection>
              ) : (
                <SystemAccordion
                  systems={systems.map(s => ({ key: s.key, title: s.title, tag: s.tag, description: s.description, icon: s.icon, tint: s.tint, metricLabel: s.metricLabel, metricValue: s.metricValue, href: s.href }))}
                  onHoverSystem={s => setSpotlight({ name: s.title, tag: s.tag, description: s.description, icon: s.icon, tint: s.tint, href: s.href })}
                  onHoverEnd={() => setSpotlight(null)}
                />
              )}
            </section>

            <CarouselSection title="Mais sistemas">
              {COMING_SOON.map((item, i) => (
                <SystemCard
                  key={item.title}
                  variant="compact"
                  title={item.title}
                  tag={item.tag}
                  description={item.description}
                  icon={item.icon}
                  tint="#6b6b76"
                  href="#"
                  locked
                  delay={0.05 * i}
                />
              ))}
            </CarouselSection>
          </div>
        </div>

        <SpotlightPanel active={spotlight} />
      </div>
    </div>
  );
}
