export interface RegistroAlta {
  id: number;
  internacao_id: number;
  tipo: 'MEDICA' | 'HOSPITALAR';
  data_efetiva: string | null;
  registrado_em: string | null;
  registrado_por_id: number | null;
  responsavel_nome: string;
  cargo_id: number | null;
  cargo_nome: string;
  legado: boolean;
  cid_codigo: string;
  diagnostico: string;
  resumo: string;
  orientacoes: string;
  condicao: string;
  cancelado_em: string | null;
  cancelado_por_id: number | null;
  cancelado_por_nome: string;
  cancelamento_cargo_id: number | null;
  cancelamento_cargo_nome: string;
  motivo_cancelamento: string;
}
