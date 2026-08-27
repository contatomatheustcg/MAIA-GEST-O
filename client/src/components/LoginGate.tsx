import { Button } from "@/components/ui/button";
import { startLogin } from "@/const";

export function LoginGate() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
        <div className="flex flex-col items-center gap-6">
          <h1 className="text-2xl font-semibold tracking-tight text-center">
            Entre para acessar seu painel
          </h1>
          <p className="text-sm text-muted-foreground text-center max-w-sm">
            Seus lançamentos, metas e indicadores ficam protegidos em uma área privada.
          </p>
        </div>
        <Button
          onClick={() => startLogin()}
          size="lg"
          className="w-full shadow-lg hover:shadow-xl transition-all"
        >
          Entrar no painel
        </Button>
      </div>
    </div>
  );
}
