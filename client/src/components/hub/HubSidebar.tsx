import { useState } from "react";
import { Icon } from "@iconify/react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { useIsMobile } from "@/hooks/useMobile";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const NAV = [
  { href: "/", icon: "mdi:home-variant-outline", label: "Início", roles: undefined },
  { href: "/calendario", icon: "mdi:calendar-month-outline", label: "Calendário", roles: ["manager", "supervisor"] },
  { href: "/regras-comerciais", icon: "mdi:tune-variant", label: "Regras comerciais", roles: ["manager", "supervisor"] },
  { href: "/administracao", icon: "mdi:cog-outline", label: "Administração", roles: ["manager"] },
  { href: "/arquitetura", icon: "mdi:sitemap-outline", label: "Arquitetura SaaS", roles: ["manager"] },
] as const;

function NavItems({ visibleNav, location, onNavigate }: { visibleNav: typeof NAV[number][]; location: string; onNavigate: (href: string) => void }) {
  return (
    <nav className="flex flex-1 flex-col items-center gap-2 pt-1">
      {visibleNav.map((item, index) => {
        const active = location === item.href;
        return (
          <div key={item.href} className="flex flex-col items-center gap-2">
            {index === 1 && <div className="h-px w-8 bg-[var(--hub-border)]" />}
            <button
              type="button"
              onClick={() => onNavigate(item.href)}
              title={item.label}
              aria-label={item.label}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-[var(--hub-radius-md)] transition-all",
                active
                  ? "bg-[var(--hub-accent)] text-[var(--hub-accent-foreground)]"
                  : "text-[var(--hub-muted-foreground)] hover:bg-[var(--hub-muted)] hover:text-[var(--hub-foreground)]"
              )}
            >
              <Icon icon={item.icon} className="h-5 w-5" />
            </button>
          </div>
        );
      })}
    </nav>
  );
}

export function HubSidebar() {
  const [location, setLocation] = useLocation();
  const { data: access } = trpc.print.me.useQuery();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const visibleNav = NAV.filter(item => !item.roles || (access && (item.roles as readonly string[]).includes(access.appRole)));

  const navigate = (href: string) => {
    setLocation(href);
    setOpen(false);
  };

  if (isMobile) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          className="fixed left-4 top-4 z-40 flex h-11 w-11 items-center justify-center rounded-[var(--hub-radius-md)] border border-[var(--hub-border)] bg-[var(--hub-card)] text-[var(--hub-foreground)] shadow-sm backdrop-blur"
        >
          <Icon icon="mdi:menu" className="h-5 w-5" />
        </button>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="hub-scope w-[220px] border-[var(--hub-border)] bg-[var(--hub-card)] p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Menu</SheetTitle>
              <SheetDescription>Navegação do hub</SheetDescription>
            </SheetHeader>
            <div className="flex h-full flex-col items-center gap-6 py-5">
              <NavItems visibleNav={visibleNav} location={location} onNavigate={navigate} />
            </div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <aside className="sticky top-0 flex h-screen w-[72px] flex-shrink-0 flex-col items-center gap-6 border-r border-[var(--hub-border)] bg-[var(--hub-card)] py-5">
      <NavItems visibleNav={visibleNav} location={location} onNavigate={navigate} />
    </aside>
  );
}
