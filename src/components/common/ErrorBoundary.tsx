import React from 'react';
import { AlertTriangle, Wrench, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Erro inesperado' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Erro global capturado:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-balance">Ops! Algo deu errado nesta tela</h1>
            <p className="text-sm text-muted-foreground text-pretty">
              Ocorreu um erro inesperado, mas seus dados continuam salvos no banco.
              Use o reparador para corrigir possíveis inconsistências e voltar a usar o sistema.
            </p>
          </div>
          <p className="text-xs text-muted-foreground break-words bg-muted rounded-md px-3 py-2">
            {this.state.message}
          </p>
          <div className="flex flex-col md:flex-row gap-2 pt-1">
            <Button
              className="gap-2"
              onClick={() => { window.location.href = '/configuracoes?tab=manutencao&reparar=1'; }}
            >
              <Wrench className="w-4 h-4" /> Reparar Dados Agora
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => { window.location.href = '/dashboard'; }}
            >
              <Home className="w-4 h-4" /> Voltar ao Início
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
