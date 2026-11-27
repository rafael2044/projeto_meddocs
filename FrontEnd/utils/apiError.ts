import { AxiosError } from 'axios';
interface ValidationIssue { loc?: Array<string | number>; msg?: string }
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof AxiosError)) return fallback;
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((issue: ValidationIssue) => `${issue.loc?.filter((part) => part !== 'body').join('.') || 'Campo'}: ${issue.msg || 'valor inválido'}`).join(' · ');
  return fallback;
}
