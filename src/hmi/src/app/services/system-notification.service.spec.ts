import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SystemNotificationService } from './system-notification.service';

describe('SystemNotificationService', () => {
  let service: SystemNotificationService;
  const snackBar = { open: vi.fn() };

  beforeEach(() => {
    snackBar.open.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: MatSnackBar, useValue: snackBar }],
    });
    service = TestBed.inject(SystemNotificationService);
  });

  it('notificação de sucesso usa a classe success-snackbar', () => {
    service.notificar('Salvo', 'sucesso');

    expect(snackBar.open).toHaveBeenCalledWith(
      'Salvo',
      'Fechar',
      expect.objectContaining({ panelClass: ['success-snackbar'], duration: 4000 }),
    );
  });

  it('notificação de erro usa a classe error-snackbar com duração estendida', () => {
    service.notificar('Falhou', 'erro');

    expect(snackBar.open).toHaveBeenCalledWith(
      'Falhou',
      'Fechar',
      expect.objectContaining({ panelClass: ['error-snackbar'], duration: 5000 }),
    );
  });

  it('notificação do tipo info não lança erro', () => {
    expect(() => service.notificar('Aviso', 'info')).not.toThrow();
    expect(snackBar.open).toHaveBeenCalledTimes(1);
  });

  describe('notificarErro', () => {
    beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

    it('prioriza mensagem semântica da API em erros HTTP 4xx mesmo com fallback', () => {
      const err = new HttpErrorResponse({
        status: 400,
        statusText: 'Bad Request',
        url: 'https://smartlock.sc.senai.br:14000/api/smartlock/6',
        error: { message: 'Smartlock ainda possui equipamentos vinculados' },
      });

      service.notificarErro(err, 'Não foi possível excluir.');
      expect(snackBar.open.mock.calls[0][0]).toBe(
        'Smartlock ainda possui equipamentos vinculados',
      );
    });

    it('lê campo error quando a API retorna { error: "..." }', () => {
      const err = new HttpErrorResponse({
        status: 401,
        error: { error: 'Falha na autenticação' },
      });

      service.notificarErro(err, 'Erro ao autenticar');
      expect(snackBar.open.mock.calls[0][0]).toBe('Falha na autenticação');
    });

    it('retorna mensagem amigável de conexão quando status é 0', () => {
      const err = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });

      service.notificarErro(err, 'Erro ao carregar');
      expect(snackBar.open.mock.calls[0][0]).toBe(
        'Não foi possível conectar ao servidor. Verifique sua conexão.',
      );
    });

    it('usa fallback contextual em erros HTTP 5xx quando informado', () => {
      const err = new HttpErrorResponse({
        status: 500,
        error: { message: 'Erro interno do servidor' },
      });

      service.notificarErro(err, 'Erro ao registrar movimentação.');
      expect(snackBar.open.mock.calls[0][0]).toBe('Erro ao registrar movimentação.');
    });

    it('ignora resposta HTML de proxy e usa o fallback', () => {
      const err = new HttpErrorResponse({
        status: 502,
        error: '<html><body>502 Bad Gateway</body></html>',
      });

      service.notificarErro(err, 'Erro ao buscar unidades');
      expect(snackBar.open.mock.calls[0][0]).toBe('Erro ao buscar unidades');
    });

    it('usa a mensagem informada para erros locais (Error)', () => {
      service.notificarErro(new Error('técnica'), 'Mensagem amigável');
      expect(snackBar.open.mock.calls[0][0]).toBe('Mensagem amigável');
    });

    it('sem mensagem, usa err.message para erros locais', () => {
      service.notificarErro(new Error('técnica'));
      expect(snackBar.open.mock.calls[0][0]).toBe('técnica');
    });

    it('sem mensagem e sem err.message, usa texto padrão', () => {
      service.notificarErro(null);
      expect(snackBar.open.mock.calls[0][0]).toBe('Erro inesperado');
    });
  });
});

