import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  inline?: boolean;
  sectionTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class StudioErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erro inesperado de interface.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[StudioErrorBoundary] Uncaught UI error:', {
      section: this.props.sectionTitle || 'root',
      name: error?.name || 'Error',
      message: error?.message || 'Unknown UI error',
      componentStack: info?.componentStack?.slice(0, 600) || '',
    });
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleHardReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      const containerClass = this.props.inline
        ? 'bg-slate-900/90 border border-rose-500/35 rounded-xl p-6 flex items-center justify-center'
        : 'min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6';

      return (
        <div className={containerClass}>
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-semibold text-slate-100">
                {this.props.sectionTitle
                  ? `Recuperação Isolada · ${this.props.sectionTitle}`
                  : 'Recuperação Automática do Estúdio'}
              </h1>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Detectamos uma instabilidade temporária nesta seção. O restante do estúdio e seu trabalho salvo permanecem 100% protegidos.
            </p>
            {this.state.errorMessage && (
              <p className="text-[11px] font-mono text-rose-300 bg-slate-950 border border-slate-800 rounded-lg p-2.5 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={this.handleRecover}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tentar Recuperar Agora</span>
              </button>
              <button
                type="button"
                onClick={this.handleHardReload}
                className="min-h-[42px] px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 cursor-pointer"
              >
                Recarregar Página
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
