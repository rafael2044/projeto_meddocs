import { AxiosError } from 'axios';
interface ValidationIssue { loc?: Array<string | number>; msg?: string }

function mensagensValidacao(valor: unknown, caminho = ''): string[] {
  if (typeof valor === 'string') return [caminho ? `${caminho}: ${valor}` : valor];
  if (Array.isArray(valor)) {
    return valor.flatMap((item, indice) => mensagensValidacao(item,
      typeof item === 'object' && item !== null ? `${caminho}.${indice + 1}` : caminho));
  }
  if (valor && typeof valor === 'object') {
    return Object.entries(valor).flatMap(([campo, mensagem]) =>
      mensagensValidacao(mensagem, campo === 'non_field_errors' || campo === 'detail' ? caminho : [caminho, campo].filter(Boolean).join('.')));
  }
  return [];
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof AxiosError)) return fallback;
  const dados = error.response?.data;
  const detail = dados?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.some((item: ValidationIssue) => item?.msg || item?.loc)) {
    return detail.map((issue: ValidationIssue) => `${issue.loc?.filter(part => part !== 'body').join('.') || 'Campo'}: ${issue.msg || 'valor inválido'}`).join(' · ');
  }
  return mensagensValidacao(detail ?? dados).join(' · ') || fallback;
}
