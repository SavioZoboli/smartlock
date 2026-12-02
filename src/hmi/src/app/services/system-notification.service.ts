import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

interface SnackbarClass {
  tipo: 'sucesso' | 'erro' | 'info';
  classe: string;
}

interface HttpErrorLike {
  status?: number;
  error?: unknown;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class SystemNotificationService {
  constructor(private snackBar: MatSnackBar) {}

  private snackbar_class: readonly SnackbarClass[] = [
    { tipo: 'sucesso', classe: 'success-snackbar' },
    { tipo: 'erro', classe: 'error-snackbar' },
    { tipo: 'info', classe: 'info-snackbar' },
  ];

  public notificar(mensagem: string, tipo: 'sucesso' | 'erro' | 'info') {
    const painelClass = this.snackbar_class.filter((sc) => sc.tipo == tipo)[0].classe;

    this.snackBar.open(mensagem, 'Fechar', {
      duration: tipo === 'erro' ? 5000 : 4000,
      horizontalPosition: 'right',
      verticalPosition: 'bottom',
      panelClass: [painelClass],
    });
  }

  /**
   * Extrai uma mensagem amigável para o usuário final a partir de um erro HTTP ou local.
   * Para erros HTTP 4xx, prioriza a mensagem semântica retornada pela API (`err.error.message`).
   * Para erros de rede (status 0), retorna mensagem amigável de conexão.
   * Para erros 5xx ou erros locais (não-HTTP), prioriza `fallback` quando informado.
   */
  public extrairMensagemErro(err: unknown, fallback?: string): string {
    const fallbackLimpo = fallback?.trim() || undefined;

    if (this.isHttpError(err)) {
      const status = typeof err.status === 'number' ? err.status : undefined;

      if (status === 0) {
        return 'Não foi possível conectar ao servidor. Verifique sua conexão.';
      }

      const mensagemApi = this.extrairMensagemDoCorpo(err.error);

      if (status !== undefined && status >= 500) {
        return fallbackLimpo ?? mensagemApi ?? 'Erro interno do servidor. Tente novamente.';
      }

      return mensagemApi ?? fallbackLimpo ?? 'Não foi possível concluir a operação.';
    }

    if (fallbackLimpo) {
      return fallbackLimpo;
    }

    if (err instanceof Error && err.message?.trim()) {
      return err.message.trim();
    }

    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = (err as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim()) {
        return msg.trim();
      }
    }

    return 'Erro inesperado';
  }

  /**
   * Registra o erro no console e notifica o usuário com uma mensagem amigável.
   * Para erros HTTP 4xx, prioriza a mensagem semântica da API; `mensagem` atua como fallback.
   */
  public notificarErro(err: unknown, mensagem?: string) {
    console.error(err);
    this.notificar(this.extrairMensagemErro(err, mensagem), 'erro');
  }

  private isHttpError(err: unknown): err is HttpErrorResponse | HttpErrorLike {
    if (err instanceof HttpErrorResponse) {
      return true;
    }
    return (
      typeof err === 'object' &&
      err !== null &&
      !(err instanceof Error) &&
      ('status' in err || 'error' in err)
    );
  }

  private extrairMensagemDoCorpo(body: unknown): string | undefined {
    if (!body) {
      return undefined;
    }

    if (typeof body === 'string') {
      const trimmed = body.trim();
      if (!trimmed || /^<(!doctype|html)/i.test(trimmed)) {
        return undefined;
      }
      return trimmed;
    }

    if (typeof body === 'object') {
      const record = body as { message?: unknown; error?: unknown };
      const raw = record.message ?? record.error;
      if (typeof raw === 'string' && raw.trim()) {
        return raw.trim();
      }
    }

    return undefined;
  }
}
