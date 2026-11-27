import type { PontuacoesNews } from '@/services/escalaAssistencialService';
import type { CampoEscala } from './escalas';

const inteiro = { passo: 1, maximo: 2147483647 };
const porFaixa = (faixas: readonly (readonly [number, number])[], acima: number) =>
  (valor: number) => faixas.find(([limite]) => valor <= limite)?.[1] ?? acima;

export const alertaParametroNews = 'Risco Médio / Avaliação Urgente';

export const camposNews: CampoEscala<keyof PontuacoesNews>[] = [
  {
    chave: 'frequencia_respiratoria', rotulo: 'Frequência respiratória (irpm)',
    medida: { ...inteiro, unidade: 'irpm' },
    pontuar: porFaixa([[8, 3], [11, 1], [20, 0], [24, 2]], 3),
  },
  {
    chave: 'frequencia_cardiaca', rotulo: 'Frequência cardíaca (bpm)',
    medida: { ...inteiro, unidade: 'bpm' },
    pontuar: porFaixa([[40, 3], [50, 1], [90, 0], [110, 1], [130, 2]], 3),
  },
  {
    chave: 'pressao_sistolica', rotulo: 'Pressão sistólica (mmHg)',
    medida: { ...inteiro, unidade: 'mmHg' },
    pontuar: porFaixa([[90, 3], [100, 2], [110, 1], [219, 0]], 3),
  },
  {
    chave: 'temperatura', rotulo: 'Temperatura (°C)',
    medida: { unidade: '°C', passo: 0.1, maximo: 9999.9 },
    pontuar: porFaixa([[35, 3], [36, 1], [38, 0], [39, 1]], 2),
  },
  {
    chave: 'nivel_consciencia', rotulo: 'Nível de consciência',
    opcoes: [[0, 'ALERTA'], [1, 'RESPONDE À VOZ (CONFUSO)'], [2, 'RESPONDE À DOR'], [3, 'INCONSCIENTE']],
  },
];

export function calcularNews(valores: PontuacoesNews): number {
  return camposNews.reduce((total, { chave, pontuar }) => {
    const valor = valores[chave];
    return total + (pontuar ? pontuar(valor) : valor);
  }, 0);
}

export function classificarNews(score: number, parametroTres: boolean) {
  if (score >= 7) return { nivel: 'rose', descricao: 'Risco Alto / Acionar Emergência' } as const;
  if (parametroTres) return { nivel: 'amber', descricao: alertaParametroNews } as const;
  if (score >= 5) return { nivel: 'amber', descricao: 'Risco Médio' } as const;
  return { nivel: 'emerald', descricao: 'Risco Baixo' } as const;
}
