import type { TerapiaInalatoria } from '@/types/internacao/terapiaInalatoria';

export function normalizarHorariosInalacao(valor: string): string | null {
  const horarios = valor.split(',').map(horario => {
    const partes = /^(\d{1,2})(?::([0-5]\d))?$/.exec(horario.trim());
    if (!partes || Number(partes[1]) > 23) return null;
    return `${partes[1].padStart(2, '0')}:${partes[2] || '00'}`;
  });
  if (horarios.some(horario => horario === null) || new Set(horarios).size !== horarios.length) return null;
  return horarios.join(', ');
}

export function frequenciaInalacao(d: Pick<TerapiaInalatoria, 'frequencia_tipo' | 'frequencia_valor'>) {
  if (d.frequencia_tipo === 'CONTINUA') return 'CONTÍNUA';
  if (d.frequencia_tipo === 'UNICA') return 'DOSE ÚNICA';
  if (d.frequencia_tipo === 'DE') return `DE ${d.frequencia_valor} EM ${d.frequencia_valor} HORAS`;
  if (d.frequencia_tipo === 'VEZES') return `${d.frequencia_valor} VEZES AO DIA`;
  return `ÀS ${d.frequencia_valor}`;
}

export function formatarTerapiaInalatoria(d: Partial<TerapiaInalatoria>) {
  const fontes = { AR_COMPRIMIDO: 'Ar comprimido', OXIGENIO: 'Oxigênio', ELETRICO: 'Nebulizador elétrico' };
  const extras: string[] = [];
  const oxigenio = d.modalidade === 'OXIGENOTERAPIA';
  if (d.fio2) extras.push(`FiO₂: ${d.fio2}%`);
  if (d.spo2_min !== undefined && d.spo2_max !== undefined) extras.push(`Meta de SpO₂: ${d.spo2_min}–${d.spo2_max}%`);
  if (d.fonte) extras.push(`Fonte: ${fontes[d.fonte]}`);
  if (!oxigenio && d.fluxo_l_min) extras.push(`Fluxo da fonte: ${d.fluxo_l_min} L/min`);
  if (d.duracao_minutos) extras.push(`Duração por administração: ${d.duracao_minutos} min`);
  const componentes = (d.drogas_selecionadas_inalacao || []).map(c =>
    `${c.nome}${c.apresentacao ? ` — ${c.apresentacao}` : ''}${c.concentracao ? ` (${c.concentracao})` : ''}: ${c.dosagem} ${c.tipo_dosagem}`);
  if (componentes.length) extras.push(`Medicamentos: ${componentes.join('; ')}`);
  if (d.diluente) extras.push(`Diluente: ${d.diluente.nome}, ${d.diluente.dosagem} ${d.diluente.tipo_dosagem}`);
  const condicoes = { IMEDIATO: 'Imediato', ATENCAO: 'Atenção', SE_NECESSARIO: 'Se necessário', ACM: 'A critério médico', CONTINUA: 'Contínua' };
  if (d.condicao && d.condicao !== 'ROTINA') {
    extras.push(`${condicoes[d.condicao]}${d.indicacao && ['SE_NECESSARIO', 'ACM'].includes(d.condicao) ? `: ${d.indicacao}` : ''}`);
  }
  if (d.somente_hoje) extras.push('Somente hoje');
  if (d.orientacao_original) extras.push(d.orientacao_original);
  return { dose: oxigenio && d.fluxo_l_min ? `O₂ ${d.fluxo_l_min} L/min` : 'Nebulização', via: 'INALATÓRIA',
    freq: d.frequencia_tipo ? frequenciaInalacao(d as TerapiaInalatoria) : '', obs: extras.join(' | ') };
}
