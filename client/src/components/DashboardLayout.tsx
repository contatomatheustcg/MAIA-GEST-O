import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { LoginGate } from "@/components/LoginGate";
import { useIsMobile } from "@/hooks/useMobile";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Award, BarChart3, Boxes, CalendarDays, ClipboardList, Factory, FileText, History, LayoutDashboard, LogOut, Moon, PackageCheck, PanelLeft, Palette, ShoppingBag, Sun, Trophy, Users } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';

// `area` agrupa os itens por sistema do Hub (Comercial/Produção/Estoque).
// Cada área tem sua própria "Visão geral"; a sidebar só mostra os itens da
// área atual. Administração e Regras comerciais são configuração transversal
// e só existem no lobby (Hub) — não aparecem aqui dentro do sistema.
const menuItems = [
  { icon: LayoutDashboard, label: "Visão geral", path: "/comercial/visao-geral", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: ClipboardList, label: "Ordens de serviço", path: "/os", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: FileText, label: "Documentos PDF", path: "/documentos", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: ShoppingBag, label: "Comercial", path: "/comercial", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: Users, label: "Clientes", path: "/clientes", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: Trophy, label: "Ranking", path: "/ranking", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: Award, label: "Premiações", path: "/premiacoes", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: History, label: "Histórico", path: "/historico", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: BarChart3, label: "Relatório", path: "/relatorio", area: "comercial", roles: ["manager", "supervisor"] },
  { icon: CalendarDays, label: "Calendário", path: "/comercial/calendario", area: "comercial", roles: ["manager", "supervisor", "seller"] },
  { icon: LayoutDashboard, label: "Visão geral", path: "/producao/visao-geral", area: "producao", roles: ["manager", "supervisor", "print_operator", "finishing_operator", "shipping_operator"] },
  { icon: Palette, label: "Artes e Design", path: "/artes", area: "producao", roles: ["manager", "supervisor", "print_operator"] },
  { icon: Factory, label: "Produção", path: "/producao", area: "producao", roles: ["manager", "supervisor", "print_operator", "finishing_operator"] },
  { icon: PackageCheck, label: "Expedição", path: "/expedicao", area: "producao", roles: ["manager", "supervisor", "shipping_operator"] },
  { icon: CalendarDays, label: "Calendário", path: "/producao/calendario", area: "producao", roles: ["manager", "supervisor", "print_operator", "finishing_operator", "shipping_operator"] },
  { icon: LayoutDashboard, label: "Visão geral", path: "/estoque/visao-geral", area: "estoque", roles: ["manager", "supervisor", "print_operator"] },
  { icon: Boxes, label: "Materiais", path: "/materiais", area: "estoque", roles: ["manager", "supervisor", "print_operator"] },
];

function areaOf(pathname: string) {
  return menuItems.find(item => item.path === pathname)?.area ?? "global";
}

const ACTIVE_AREA_KEY = "sidebar-active-area";
const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    return <LoginGate />;
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const { data: access } = trpc.print.me.useQuery(undefined, { enabled: Boolean(user) });
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const { theme, toggleTheme } = useTheme();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  // "Visão geral" e "Administração" são páginas globais — entrar nelas não deve
  // fazer a sidebar esquecer em qual área (Comercial/Produção/Estoque) você
  // estava. Por isso guardamos a última área visitada em vez de derivar só da
  // rota atual.
  const [activeArea, setActiveArea] = useState<string | null>(() => {
    const derived = areaOf(location);
    if (derived !== "global") return derived;
    try {
      return localStorage.getItem(ACTIVE_AREA_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const derived = areaOf(location);
    if (derived === "global") return;
    setActiveArea(derived);
    try {
      localStorage.setItem(ACTIVE_AREA_KEY, derived);
    } catch {}
  }, [location]);

  const visibleMenuItems = access
    ? menuItems.filter(item => item.roles.includes(access.appRole) && (item.area === "global" || !activeArea || item.area === activeArea))
    : menuItems;
  const activeMenuItem = visibleMenuItems.find(item => item.path === location);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="border-r-0 bg-sidebar/80 backdrop-blur-xl"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-20 justify-center">
            <div className="flex items-center gap-3 px-2 transition-all w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              {!isCollapsed ? (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-[Nexa] font-bold tracking-tight truncate">
                    Gráfica OS
                  </span>
                </div>
              ) : null}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            <SidebarMenu className="px-2 pt-1">
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => setLocation("/")}
                  tooltip="Voltar ao Hub"
                  className="h-11 font-medium rounded-xl text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Voltar ao Hub</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            <SidebarMenu className="px-2 py-1 mt-1 border-t border-sidebar-border/70 pt-2">
              {visibleMenuItems.map(item => {
                const isActive = location === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setLocation(item.path)}
                      tooltip={item.label}
                      className={`h-11 transition-all font-medium rounded-xl ${isActive ? "bg-sidebar-accent shadow-sm" : ""}`}
                    >
                      <item.icon
                        className={`h-4 w-4 ${isActive ? "text-primary" : ""}`}
                      />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter className="p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
                title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground group-data-[collapsible=icon]:hidden"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex flex-1 items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors min-w-0 text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <Avatar className="h-9 w-9 border shrink-0">
                      <AvatarFallback className="text-xs font-medium">
                        {user?.name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                      <p className="text-sm font-medium truncate leading-none">
                        {user?.name || "-"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate mt-1.5">
                        {user?.email || "-"}
                      </p>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem
                    onClick={logout}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sair</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-background/95 px-2 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg bg-background" />
              <button
                onClick={() => setLocation("/")}
                aria-label="Voltar ao Hub"
                className="h-9 w-9 flex items-center justify-center rounded-lg bg-background hover:bg-accent transition-colors"
              >
                <ArrowLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <span className="tracking-tight text-foreground">
                    {activeMenuItem?.label ?? "Menu"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}
