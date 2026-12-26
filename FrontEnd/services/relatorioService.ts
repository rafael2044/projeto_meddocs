import { AgrupamentoDespesas, RelatorioAgendamentos, RelatorioAtendimentos, RelatorioDespesas, RelatorioFinanceiro, RelatorioEstoqueResponse, RelatorioPorPaciente } from '@/types/relatorios/relatorios';
import { TipoAgendamento } from '@/types/assistencial/agendamento';
import { StatusContaPagar, TipoBeneficiario } from '@/types/financeiro/contaPagar';
import { api } from '@/services/api';

export const relatorioService = {
  buscarRelatorioAgendamentos: async (params: {
    data_inicio: string;
    data_fim: string;
    especialidade_id?: string;
    profissional_id?: string;
    tipo?: TipoAgendamento;
  }): Promise<RelatorioAgendamentos> => {
    const { data } = await api.get<RelatorioAgendamentos>('/api/v1/relatorios/agendamentos/', { params });
    return data;
  },
  buscarRelatorioAtendimentos: async (
    dataInicio?: string,
    dataFim?: string,
    especialidade_id?: number | string,
    profissional_id?: number | string,
    conselho_id?: number | string,
    situacao_faturamento?: 'PENDENTE' | 'FATURADO'
  ): Promise<RelatorioAtendimentos> => {
    const response = await api.get('/api/v1/relatorios/', {
      params: {
        data_inicio: dataInicio,
        data_fim: dataFim,
        especialidade_id,
        profissional_id,
        conselho_id,
        situacao_faturamento,
      },
    });
    return response.data;
  },

  obterFinanceiro: async (dataInicio: string, dataFim: string, especialidade_id?: number | string, profissional_id?: number | string, conselho_id?: number | string): Promise<RelatorioFinanceiro> => {
    const response = await api.get('/api/v1/relatorios/financeiro/', {
      params: {
        data_inicio: dataInicio,
        data_fim: dataFim,
        especialidade_id,
        profissional_id,
        conselho_id,
      },
    });
    return response.data;
  },

  obterDespesas: async (params: {
    data_inicio: string;
    data_fim: string;
    agrupamento: AgrupamentoDespesas;
    categoria_id?: number | string;
    centro_custo_id?: number | string;
    status?: StatusContaPagar;
    tipo_beneficiario?: TipoBeneficiario;
  }): Promise<RelatorioDespesas> => {
    const response = await api.get('/api/v1/relatorios/financeiro/despesas/', { params });
    return response.data;
  },

  obterRelatorioInternacao: async (dataInicio: string, dataFim: string, setor_id?: number | string, status?: string): Promise<any> => {
    const response = await api.get('/api/v1/relatorios/internacao/', {
      params: {
        data_inicio: dataInicio,
        data_fim: dataFim,
        setor_id,
        status,
      },
    });
    return response.data;
  },

  obterRelatorioSaldoEstoque: async (categoria_id?: number | string, estoque_id?: number | string, ativo: boolean = true): Promise<RelatorioEstoqueResponse> => {
    const response = await api.get('/api/v1/relatorios/estoque/', {
      params: {
        categoria_id,
        estoque_id,
        ativo
      },
    });
    return response.data;
  },

  obterRelatorioPorPaciente: async (dataInicio: string, dataFim: string, paciente_id?: number | string, estoque_id?: number | string): Promise<RelatorioPorPaciente> => {
    const response = await api.get('/api/v1/relatorios/estoque/por-paciente/', {
      params: {
        data_inicio: dataInicio,
        data_fim: dataFim,
        paciente_id,
        estoque_id,
      },
    });
    return response.data;
  }
};
