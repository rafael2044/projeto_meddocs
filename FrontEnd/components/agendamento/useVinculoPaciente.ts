import { useMemo, useState } from 'react';
import { AxiosError } from 'axios';
import { Agendamento } from '@/types/assistencial/agendamento';
import { Paciente, PacienteFormData } from '@/types/assistencial/paciente';
import { agendamentoService } from '@/services/agendamentoService';
import { pacienteService } from '@/services/pacienteService';
import { maskCPF, maskTelefone } from '@/utils/masks';

export function useVinculoPaciente(agendamento: Agendamento | null | undefined, selecionar: (paciente: Paciente) => void, onAgendamentoVinculado?: (agendamento: Agendamento) => void) {
  const [vinculando, setVinculando] = useState(false);
  const [erroVinculo, setErroVinculo] = useState('');
  const dadosIniciais = useMemo(() => ({
    nome: agendamento?.nome_paciente || '',
    cpf: maskCPF(agendamento?.cpf_paciente || ''),
    telefone: maskTelefone(agendamento?.telefone_paciente || ''),
  }), [agendamento?.nome_paciente, agendamento?.cpf_paciente, agendamento?.telefone_paciente]);

  async function selecionarPaciente(paciente: Paciente): Promise<boolean> {
    setVinculando(true);
    setErroVinculo('');
    try {
      if (agendamento) {
        const atualizado = await agendamentoService.vincularPaciente(agendamento.id, paciente.id);
        onAgendamentoVinculado?.(atualizado);
      }
      selecionar(paciente);
      return true;
    } catch (error) {
      setErroVinculo((error as AxiosError<{ detail?: string }>).response?.data?.detail || 'Não foi possível vincular o paciente ao agendamento.');
      return false;
    } finally {
      setVinculando(false);
    }
  }

  async function criarPaciente(dados: PacienteFormData): Promise<Paciente> {
    let paciente: Paciente;
    if (agendamento) {
      const atualizado = await agendamentoService.cadastrarPaciente(agendamento.id, dados);
      if (!atualizado.paciente) throw new Error('O paciente não foi vinculado ao agendamento.');
      paciente = atualizado.paciente;
      onAgendamentoVinculado?.(atualizado);
    } else {
      paciente = await pacienteService.criar(dados);
    }
    setErroVinculo('');
    return paciente;
  }

  return { selecionarPaciente, criarPaciente, vinculando, erroVinculo, dadosIniciais };
}
