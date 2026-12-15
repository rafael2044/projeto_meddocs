import type { EnderecoPaciente } from '@/types/assistencial/paciente';
import { maskCEP } from './masks';

export function formatarEndereco(paciente?: EnderecoPaciente | null): string {
  if (!paciente) return '';
  const logradouro = [paciente.endereco, paciente.numero].filter(Boolean).join(', ');
  const cidadeUf = [paciente.cidade, paciente.uf].filter(Boolean).join(' - ');
  return [logradouro, paciente.bairro, cidadeUf, paciente.cep ? `CEP ${maskCEP(paciente.cep)}` : '']
    .filter(Boolean).join(' • ');
}
