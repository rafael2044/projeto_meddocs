import { Especialidade } from "@/types/accounts/profissional";

export interface Pacote {
  id: number;
  nome: string
  especialidade_id: number
  quant_sessoes: number
  valor_sessao: number
  valor_base: number
  ativo: boolean
  especialidade: Especialidade
}

export interface CreatePacote {
  nome: string
  especialidade_id: number | null
  quant_sessoes: number | ''
  valor_sessao: number | ''
  valor_base: number | ''
  ativo?: boolean
}