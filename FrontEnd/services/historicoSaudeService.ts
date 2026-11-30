import { api } from './api';
import type {
  PacienteAlergia,
  PacienteAlergiaInput,
  PacienteHistoricoSaudeRegistro,
  PacienteMedicamentoUso,
  PacienteMedicamentoUsoInput,
  ResumoHistoricoSaude,
  TipoHistoricoSaude,
} from '@/types/assistencial/historicoSaude';

export const historicoSaudeService = {
  obterResumo: async (pacienteId: number): Promise<ResumoHistoricoSaude> => {
    const res = await api.get<ResumoHistoricoSaude>(
      `/api/v1/pacientes/${pacienteId}/historico-saude/`,
    );
    return res.data;
  },

  listarVersoes: async (
    pacienteId: number,
    tipo: TipoHistoricoSaude | 'ALERGIA' | 'MEDICAMENTO_USO',
  ): Promise<(PacienteHistoricoSaudeRegistro | PacienteAlergia | PacienteMedicamentoUso)[]> => {
    const res = await api.get(`/api/v1/pacientes/${pacienteId}/historico-saude/versoes/`, {
      params: { tipo },
    });
    return res.data;
  },

  salvarChecklist: async (
    pacienteId: number,
    tipo: TipoHistoricoSaude,
    itens: string[],
    outros?: string,
  ): Promise<ResumoHistoricoSaude> => {
    const res = await api.post<ResumoHistoricoSaude>(
      `/api/v1/pacientes/${pacienteId}/historico-saude/checklist/`,
      { tipo, itens, outros: outros || '' },
    );
    return res.data;
  },

  salvarAlergias: async (
    pacienteId: number,
    payload: { nega_alergias?: boolean; itens?: PacienteAlergiaInput[] },
  ): Promise<ResumoHistoricoSaude> => {
    const res = await api.post<ResumoHistoricoSaude>(
      `/api/v1/pacientes/${pacienteId}/historico-saude/alergias/`,
      payload,
    );
    return res.data;
  },

  removerAlergia: async (pacienteId: number, itemId: number): Promise<ResumoHistoricoSaude> => {
    const res = await api.delete<ResumoHistoricoSaude>(
      `/api/v1/pacientes/${pacienteId}/historico-saude/alergias/${itemId}/`,
    );
    return res.data;
  },

  salvarMedicamentosUso: async (
    pacienteId: number,
    itens: PacienteMedicamentoUsoInput[],
  ): Promise<ResumoHistoricoSaude> => {
    const res = await api.post<ResumoHistoricoSaude>(
      `/api/v1/pacientes/${pacienteId}/historico-saude/medicamentos-uso/`,
      { itens },
    );
    return res.data;
  },

  removerMedicamentoUso: async (
    pacienteId: number,
    itemId: number,
  ): Promise<ResumoHistoricoSaude> => {
    const res = await api.delete<ResumoHistoricoSaude>(
      `/api/v1/pacientes/${pacienteId}/historico-saude/medicamentos-uso/${itemId}/`,
    );
    return res.data;
  },
};
