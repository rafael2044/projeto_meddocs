import { api } from '@/services/api';
import { PaginatedResponse } from '@/types/core/paginacao';
import { CartaAntimicrobianoDados, DetalhesMedicacao } from '@/types/internacao/prescricao';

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
  suspenso_em: string | null;
  motivo_suspensao: string | null;
  carta: DetalhesMedicacao;
}

export interface TratamentoAtivo {
  id: number;
  paciente: string;
  num_ficha: number;
  nome: string;
  inicio: string;
  dia: number;
  duracao: number;
  profissional: string;
}

const rota = '/api/v1/prescricoes/tratamentos';

export const tratamentoAntimicrobianoService = {
  async listarAtivos(skip: number, limit: number, busca: string) {
    return (await api.get<PaginatedResponse<TratamentoAtivo>>(`${rota}/ativos`, {
      params: { skip, limit, busca },
    })).data;
  },
  async carta(id: number) {
    return (await api.get<CartaAntimicrobianoDados>(`${rota}/${id}/carta`)).data;
  },
  async listar(internacaoId: number) {
    return (await api.get<TratamentoAntimicrobiano[]>(`${rota}/internacao/${internacaoId}`)).data;
  },
  async consultar(id: number) {
    return (await api.get<TratamentoAntimicrobiano & {
      liberacoes: { movimentacao_id: number; data: string; usuario: string; quantidade: string; lote: string | null }[];
    }>(`${rota}/${id}`)).data;
  },
  async suspender(id: number, motivo: string) {
    await api.post(`${rota}/${id}/suspender`, { motivo });
  },
};
