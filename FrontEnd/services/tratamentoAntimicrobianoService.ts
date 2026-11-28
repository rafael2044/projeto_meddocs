import { api } from '@/services/api';
import { PaginatedResponse } from '@/types/core/paginacao';
import { CartaAntimicrobianoDados, DetalhesMedicacao } from '@/types/internacao/prescricao';

export type StatusTratamentoFiltro = 'TODOS' | 'ATIVO' | 'SUSPENSO' | 'CONCLUIDO';

export interface TratamentoAntimicrobiano {
  id: number;
  produto_id: number;
  nome: string;
  profissional: string;
  inicio: string;
  prescricao_origem_id: number | null;
  dia: number;
  duracao: number;
  continuar: boolean;
  ativo: boolean;
  status?: 'ATIVO' | 'SUSPENSO' | 'CONCLUIDO';
  suspenso_em: string | null;
  motivo_suspensao: string | null;
  carta: DetalhesMedicacao;
}

export interface LiberacaoTratamento {
  movimentacao_id: number;
  data: string;
  dia_tratamento: number | null;
  solicitante: string;
  usuario: string;
  dispensado_por: string;
  quantidade: string;
  unidade?: string | null;
  lote: string | null;
  codigo_pedido?: string | null;
}

export interface TratamentoConsultaDetalhe extends TratamentoAntimicrobiano {
  liberacoes: LiberacaoTratamento[];
}

export interface TratamentoAtivo {
  id: number;
  paciente: string;
  num_ficha: number;
  enfermaria?: string | null;
  leito?: string | null;
  nome: string;
  inicio: string;
  dia: number;
  duracao: number;
  status: 'ATIVO' | 'SUSPENSO' | 'CONCLUIDO';
  suspenso_em?: string | null;
  motivo_suspensao?: string | null;
  profissional: string;
}

const rota = '/api/v1/prescricoes/tratamentos';

export const tratamentoAntimicrobianoService = {
  async listarAtivos(
    skip: number,
    limit: number,
    busca: string,
    status: StatusTratamentoFiltro = 'TODOS',
    paciente = '',
  ) {
    return (await api.get<PaginatedResponse<TratamentoAtivo>>(`${rota}/ativos`, {
      params: {
        skip,
        limit,
        busca: busca || undefined,
        status,
        paciente: paciente || undefined,
      },
    })).data;
  },
  async carta(id: number) {
    return (await api.get<CartaAntimicrobianoDados>(`${rota}/${id}/carta`)).data;
  },
  async listar(internacaoId: number) {
    return (await api.get<TratamentoAntimicrobiano[]>(`${rota}/internacao/${internacaoId}`)).data;
  },
  async consultar(id: number) {
    return (await api.get<TratamentoConsultaDetalhe>(`${rota}/${id}`)).data;
  },
  async suspender(id: number, motivo: string) {
    await api.post(`${rota}/${id}/suspender`, { motivo });
  },
};
