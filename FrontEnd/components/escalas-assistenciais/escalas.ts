import type { PontuacoesBraden, PontuacoesGlasgow, ScoreEscala } from '@/services/escalaAssistencialService';

export type CampoEscala<C extends string> = {
  chave: C;
  rotulo: string;
  pontuar?: (valor: number) => number;
} & (
  | { opcoes: readonly (readonly [number, string])[]; medida?: never }
  | { opcoes?: never; medida: { unidade: string; passo: number; maximo: number } }
);

const nt = [99, 'NT - NÃO TESTÁVEL'] as const;

export const camposGlasgow: CampoEscala<keyof PontuacoesGlasgow>[] = [
  { chave: 'abertura_ocular', rotulo: 'Abertura ocular', opcoes: [
    [4, 'ESPONTÂNEA'], [3, 'AO COMANDO VERBAL'], [2, 'AO ESTIMULO DOLOROSO'], [1, 'AUSENTE'], nt,
  ] },
  { chave: 'resposta_verbal', rotulo: 'Resposta verbal', opcoes: [
    [5, 'ORIENTADO'], [4, 'CONFUSO'], [3, 'PALAVRAS INAPROPRIADAS'], [2, 'SONS INCOMPREENSIVEIS'], [1, 'AUSENTE'], nt,
  ] },
  { chave: 'resposta_motora', rotulo: 'Resposta motora', opcoes: [
    [6, 'OBEDECE COMANDOS'], [5, 'LOCALIZA ESTÍMULO DOLOROSO'], [4, 'RETIRADA AO ESTÍMULO DOLOROSO'],
    [3, 'FLEXÃO ANORMAL (DECORTINAÇÃO)'], [2, 'EXTENSÃO ANORMAL (DESCEREBRAÇÃO)'], [1, 'AUSENTE'], nt,
  ] },
  { chave: 'reatividade_pupilar', rotulo: 'Reatividade pupilar', opcoes: [
    [0, 'AMBAS PUPILAS REATIVAS'], [1, 'UMA PUPILA NÃO REATIVA'], [2, 'AMBAS PUPILAS NÃO REATIVAS'], nt,
  ] },
];

export const camposBraden: CampoEscala<keyof PontuacoesBraden>[] = [
  { chave: 'percepcao_sensorial', rotulo: 'Percepção sensorial', opcoes: [
    [1, 'TOTALMENTE LIMITADO'], [2, 'MUITO LIMITADO'], [3, 'LEVEMENTE LIMITADO'], [4, 'NENHUMA LIMITAÇÃO'], nt,
  ] },
  { chave: 'umidade', rotulo: 'Umidade', opcoes: [
    [1, 'COMPLETAMENTE MOLHADO'], [2, 'MUITO MOLHADO'], [3, 'OCASIONALMENTE MOLHADO'], [4, 'RARAMENTE MOLHADO'], nt,
  ] },
  { chave: 'atividade', rotulo: 'Atividade', opcoes: [
    [1, 'ACAMADO'], [2, 'RESTRITO À CADEIRA'], [3, 'ANDA OCASIONALMENTE'], [4, 'ANDA FREQUENTEMENTE'], nt,
  ] },
  { chave: 'mobilidade', rotulo: 'Mobilidade', opcoes: [
    [1, 'TOTALMENTE IMÓVEL'], [2, 'MUITO LIMITADA'], [3, 'LEVEMENTE LIMITADA'], [4, 'NENHUMA LIMITAÇÃO'], nt,
  ] },
  { chave: 'nutricao', rotulo: 'Nutrição', opcoes: [
    [1, 'MUITO POBRE'], [2, 'PROVAVELMENTE INADEQUADA'], [3, 'ADEQUADA'], [4, 'EXCELENTE'], nt,
  ] },
  { chave: 'friccao_cisalhamento', rotulo: 'Fricção e cisalhamento', opcoes: [
    [1, 'PROBLEMA'], [2, 'PROBLEMA POTENCIAL'], [3, 'NENHUM PROBLEMA'], nt,
  ] },
];

export function calcularGlasgow(valores: PontuacoesGlasgow): ScoreEscala {
  if (Object.values(valores).includes(nt[0])) return 'NT';
  return valores.abertura_ocular + valores.resposta_verbal + valores.resposta_motora - valores.reatividade_pupilar;
}

export function calcularBraden(valores: PontuacoesBraden): ScoreEscala {
  const pontos = Object.values(valores);
  return pontos.includes(nt[0]) ? 'NT' : pontos.reduce((total, valor) => total + valor, 0);
}

export function classificarBraden(score: number) {
  if (score <= 9) return 'Risco Altíssimo';
  if (score <= 12) return 'Risco Alto';
  if (score <= 14) return 'Risco Moderado';
  if (score <= 18) return 'Risco Baixo';
  return 'Sem Risco';
}
