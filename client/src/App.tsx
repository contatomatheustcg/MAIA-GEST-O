import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import DashboardLayout from "@/components/DashboardLayout";
import Entries from "@/pages/Entries";
import Goals from "@/pages/Goals";
import Commercial from "@/pages/Commercial";
import CommercialRules from "@/pages/CommercialRules";
import Documents from "@/pages/Documents";
import { OrderPdfDock } from "@/components/OrderPdfDock";
import Materials from "@/pages/Materials";
import Orders from "@/pages/Orders";
import RoleDashboard from "@/pages/RoleDashboard";
import ProductionKanban from "@/pages/ProductionKanban";
import ArtDesign from "@/pages/ArtDesign";
import ShippingKanban from "@/pages/ShippingKanban";
import Administration from "@/pages/Administration";
import NotFound from "@/pages/NotFound";
import Products from "@/pages/Products";
import Ranking from "@/pages/Ranking";
import Premiacoes from "@/pages/Premiacoes";
import Historico from "@/pages/Historico";
import Relatorio from "@/pages/Relatorio";
import Clientes from "@/pages/Clientes";
import Calendario from "@/pages/Calendario";
import CalendarioComercial from "@/pages/CalendarioComercial";
import CalendarioProducao from "@/pages/CalendarioProducao";
import Hub from "@/pages/Hub";
import Architecture from "@/pages/Architecture";
import { HubLayout } from "@/components/hub/HubLayout";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { PeriodFilterProvider } from "./contexts/PeriodFilterContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";

function GraphicSystem() {
  return (
    <PeriodFilterProvider>
      <DashboardLayout>
        <Switch>
          <Route path={"/comercial/visao-geral"}>{() => <RoleDashboard area="comercial" />}</Route>
          <Route path={"/producao/visao-geral"}>{() => <RoleDashboard area="producao" />}</Route>
          <Route path={"/estoque/visao-geral"}>{() => <RoleDashboard area="estoque" />}</Route>
          <Route path={"/comercial/calendario"} component={CalendarioComercial} />
          <Route path={"/producao/calendario"} component={CalendarioProducao} />
          <Route path={"/os"}>{() => <><Orders /><OrderPdfDock /></>}</Route>
          <Route path={"/documentos"} component={Documents} />
          <Route path={"/artes"} component={ArtDesign} />
          <Route path={"/producao"} component={ProductionKanban} />
          <Route path={"/expedicao"} component={ShippingKanban} />
          <Route path={"/materiais"} component={Materials} />
          <Route path={"/comercial"}>{() => <><Commercial /><OrderPdfDock /></>}</Route>
          <Route path={"/ranking"} component={Ranking} />
          <Route path={"/premiacoes"} component={Premiacoes} />
          <Route path={"/historico"} component={Historico} />
          <Route path={"/relatorio"} component={Relatorio} />
          <Route path={"/clientes"} component={Clientes} />
          <Route path={"/indicadores-legados"} component={Home} />
          <Route path={"/lancamentos"} component={Entries} />
          <Route path={"/produtos"} component={Products} />
          <Route path={"/metas"} component={Goals} />
          <Route path={"/404"} component={NotFound} />
          <Route component={NotFound} />
        </Switch>
      </DashboardLayout>
    </PeriodFilterProvider>
  );
}

function Router() {
  // "/" é a Central de Sistemas (Hub), fora do chrome da Gráfica OS.
  // Qualquer outra rota cai no app existente, com seu próprio layout/sidebar.
  return (
    <Switch>
      <Route path={"/"} component={Hub} />
      <Route path={"/arquitetura"} component={Architecture} />
      <Route path={"/calendario"} component={Calendario} />
      <Route path={"/administracao"}>{() => <HubLayout><Administration /></HubLayout>}</Route>
      <Route path={"/regras-comerciais"}>{() => <HubLayout><CommercialRules /></HubLayout>}</Route>
      <Route>{() => <GraphicSystem />}</Route>
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
