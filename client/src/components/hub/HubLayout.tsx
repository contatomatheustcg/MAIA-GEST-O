import type { ReactNode } from "react";
import { HubSidebar } from "@/components/hub/HubSidebar";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { LoginGate } from "@/components/LoginGate";
import { useAuth } from "@/_core/hooks/useAuth";

// Shell do "lobby": HubSidebar + fundo do Hub, sem o chrome de nenhum sistema
// específico. Usado por páginas que são configuração transversal (Arquitetura
// SaaS, Administração, Regras comerciais) — ficam só aqui, nunca dentro de um
// sistema.
export function HubLayout({ children }: { children: ReactNode }) {
  const { loading, user } = useAuth();
  if (loading) return <DashboardLayoutSkeleton />;
  if (!user) return <LoginGate />;

  return (
    <div className="hub-scope flex min-h-screen w-full">
      <HubSidebar />
      <div className="min-w-0 flex-1 px-5 py-6 md:px-8 md:py-8">{children}</div>
    </div>
  );
}
