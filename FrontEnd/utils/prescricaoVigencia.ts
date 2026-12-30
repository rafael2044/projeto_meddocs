import type { Prescricao } from '@/types/internacao/prescricao';

export function situacaoPrescricao(prescricao: Pick<Prescricao, 'status' | 'vigencia_inicio' | 'vigencia_fim'>, agora = Date.now()): string {
  if (prescricao.status !== 'ATIVA') return prescricao.status;
  if (prescricao.vigencia_fim && agora >= Date.parse(prescricao.vigencia_fim)) return 'EXPIRADA';
  if (prescricao.vigencia_inicio && agora < Date.parse(prescricao.vigencia_inicio)) return 'PROGRAMADA';
  return 'ATIVA';
}

export function rotuloSituacaoPrescricao(prescricao: Parameters<typeof situacaoPrescricao>[0]): string {
  const situacao = situacaoPrescricao(prescricao);
  return ({ ATIVA: 'Vigente', EXPIRADA: 'Vencida', PROGRAMADA: 'Programada', SUBSTITUIDA: 'Substituída',
    CANCELADA: 'Cancelada', SUSPENSA: 'Suspensa', ENCERRADA: 'Encerrada', RASCUNHO: 'Rascunho' } as Record<string, string>)[situacao] || situacao;
}

export function rotuloTipoPrescricao(tipo: string): string {
  return ({ ATUAL: 'Principal', EXTRA: 'Extra (complementar)', FUTURA: 'Futura', AMBULATORIAL: 'Ambulatorial' } as Record<string, string>)[tipo] || tipo;
}
