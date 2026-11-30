import type { PontuacoesFugulin } from '@/services/escalaAssistencialService';

export interface CampoFugulin {
  chave: keyof PontuacoesFugulin;
  rotulo: string;
  opcoes: readonly (readonly [number, string])[];
}

export const camposFugulin: CampoFugulin[] = [
  {
    chave: 'estado_mental',
    rotulo: 'Estado Mental',
    opcoes: [
      [1, 'Consciente e orientado'],
      [2, 'Períodos de desorientação'],
      [3, 'Confuso'],
      [4, 'Inconsciente'],
    ],
  },
  {
    chave: 'oxigenacao',
    rotulo: 'Oxigenação',
    opcoes: [
      [1, 'Respiração espontânea, sem O₂'],
      [2, 'O₂ intermitente'],
      [3, 'O₂ contínuo'],
      [4, 'Ventilação mecânica'],
    ],
  },
  {
    chave: 'sinais_vitais',
    rotulo: 'Sinais Vitais',
    opcoes: [
      [1, 'Controle a cada 8 horas'],
      [2, 'Controle a cada 6 horas'],
      [3, 'Controle a cada 4 horas'],
      [4, 'Controle a cada ≤ 2 horas'],
    ],
  },
  {
    chave: 'motilidade',
    rotulo: 'Motilidade',
    opcoes: [
      [1, 'Movimenta todos os segmentos'],
      [2, 'Limitação leve'],
      [3, 'Limitação importante'],
      [4, 'Imóvel'],
    ],
  },
  {
    chave: 'deambulacao',
    rotulo: 'Deambulação',
    opcoes: [
      [1, 'Independente'],
      [2, 'Com auxílio'],
      [3, 'Restrito ao leito'],
      [4, 'Acamado'],
    ],
  },
  {
    chave: 'alimentacao',
    rotulo: 'Alimentação',
    opcoes: [
      [1, 'Independente'],
      [2, 'Necessita auxílio'],
      [3, 'Sonda enteral/parenteral parcial'],
      [4, 'Nutrição enteral/parenteral exclusiva'],
    ],
  },
  {
    chave: 'cuidado_corporal',
    rotulo: 'Cuidado Corporal',
    opcoes: [
      [1, 'Autocuidado independente'],
      [2, 'Auxílio parcial'],
      [3, 'Banho de chuveiro, higiene oral realizada pela enfermagem'],
      [4, 'Banho no leito'],
    ],
  },
  {
    chave: 'eliminacoes',
    rotulo: 'Eliminações',
    opcoes: [
      [1, 'Controle esfincteriano'],
      [2, 'Alterações ocasionais'],
      [3, 'Incontinência'],
      [4, 'Uso contínuo de dispositivos'],
    ],
  },
  {
    chave: 'terapeutica',
    rotulo: 'Terapêutica',
    opcoes: [
      [1, 'Medicação VO ou IM'],
      [2, 'Medicação EV intermitente'],
      [3, 'EV contínuo ou via sonda'],
      [4, 'Drogas vasoativas'],
    ],
  },
  {
    chave: 'integridade_cutanea',
    rotulo: 'Integridade Cutânea',
    opcoes: [
      [1, 'Pele íntegra'],
      [2, 'Alteração de cor ou integridade parcial'],
      [3, 'Lesão com destruição de subcutâneo'],
      [4, 'Destruição profunda (músculos/estruturas)'],
    ],
  },
  {
    chave: 'curativo',
    rotulo: 'Curativo',
    opcoes: [
      [1, 'Sem curativo ou paciente faz'],
      [2, 'Curativo 1x/dia pela equipe'],
      [3, 'Curativo 2x/dia pela equipe'],
      [4, 'Curativo ≥ 3x/dia'],
    ],
  },
  {
    chave: 'tempo_curativo',
    rotulo: 'Tempo de Curativo',
    opcoes: [
      [1, 'Sem curativo ou até 5 minutos'],
      [2, 'Entre 5 e 15 minutos'],
      [3, 'Entre 15 e 30 minutos'],
      [4, 'Superior a 30 minutos'],
    ],
  },
];

export function calcularFugulin(valores: PontuacoesFugulin): number {
  return (
    valores.estado_mental +
    valores.oxigenacao +
    valores.sinais_vitais +
    valores.motilidade +
    valores.deambulacao +
    valores.alimentacao +
    valores.cuidado_corporal +
    valores.eliminacoes +
    valores.terapeutica +
    valores.integridade_cutanea +
    valores.curativo +
    valores.tempo_curativo
  );
}

export function classificarFugulin(score: number): {
  rotulo: string;
  colorPalette: 'emerald' | 'blue' | 'amber' | 'orange' | 'red';
} {
  if (score <= 17) return { rotulo: 'Cuidados Mínimos', colorPalette: 'emerald' };
  if (score <= 22) return { rotulo: 'Cuidados Intermediários', colorPalette: 'blue' };
  if (score <= 28) return { rotulo: 'Alta Dependência', colorPalette: 'amber' };
  if (score <= 34) return { rotulo: 'Cuidados Semi-Intensivos', colorPalette: 'orange' };
  return { rotulo: 'Cuidados Intensivos', colorPalette: 'red' };
}
