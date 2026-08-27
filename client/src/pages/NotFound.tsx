import { Button } from "@/components/ui/button";
import { Compass, Home } from "lucide-react";
import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="relative isolate flex min-h-screen w-full items-center justify-center overflow-hidden p-4">
      <div className="plane plane-blue -right-16 top-10 h-56 w-96 rounded-[2.5rem] opacity-55" />
      <div className="plane plane-coral -left-20 bottom-10 h-52 w-80 rounded-[2.5rem] opacity-50" />

      <div className="glass-card relative w-full max-w-md overflow-hidden rounded-[1.5rem] p-8 text-center md:p-10">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-cyan-50 text-primary">
          <Compass className="h-8 w-8" />
        </div>

        <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Erro 404</p>
        <h1 className="mt-2 font-[Nexa] text-3xl font-bold tracking-tight">Página não encontrada</h1>
        <p className="mt-3 text-muted-foreground">
          O endereço não existe ou foi movido. Volte para o início pra continuar de onde parou.
        </p>

        <Button className="mt-8 w-full" onClick={() => setLocation("/")}>
          <Home className="mr-2 h-4 w-4" />
          Voltar ao início
        </Button>
      </div>
    </div>
  );
}
