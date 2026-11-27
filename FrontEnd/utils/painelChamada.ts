export interface ChamadaPainelAtendimento {
  id: string;
  nome: string;
  consultorio: string;
  medico: string;
  especialidade: string;
  horario: string;
}

export interface EstacaoSalaConfig {
  id: number;
  nome: string;
  fixada: boolean;
}

export type ChaveEstacaoSala = 'estacao_meddocs_sala_triagem' | 'estacao_meddocs_sala_atendimento';

export function getEstacaoSala(chave: ChaveEstacaoSala): EstacaoSalaConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(chave);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EstacaoSalaConfig;
    if (parsed && typeof parsed.id === 'number' && typeof parsed.nome === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setEstacaoSala(chave: ChaveEstacaoSala, config: EstacaoSalaConfig): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(chave, JSON.stringify(config));
}

export function clearEstacaoSala(chave: ChaveEstacaoSala): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(chave);
}

export function notificarPainelAtendimento(params: {
  nome: string;
  consultorio: string;
  medico: string;
  especialidade: string;
}): ChamadaPainelAtendimento {
  const chamada: ChamadaPainelAtendimento = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    nome: (params.nome || 'PACIENTE').trim().toUpperCase(),
    consultorio: (params.consultorio || 'CONSULTÓRIO').trim().toUpperCase(),
    medico: (params.medico || 'EQUIPE ASSISTENCIAL').trim().toUpperCase(),
    especialidade: (params.especialidade || 'ATENDIMENTO').trim().toUpperCase(),
    horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };

  if (typeof window !== 'undefined') {
    localStorage.setItem('ultima_chamada_atendimento', JSON.stringify(chamada));
    window.dispatchEvent(new CustomEvent('atendimento-chamado', { detail: chamada }));
  }

  return chamada;
}
