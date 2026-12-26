import type { TipoEscala } from '@/services/escalaAssistencialService';

export type AcaoEscala = 'pagina' | 'ler' | 'criar' | 'atualizar' | 'excluir';
export const permissaoEscala = (escala: TipoEscala, acao: AcaoEscala) => `escala_${escala}:${acao}`;
export const permissoesAcessoEscalas = ['glasgow', 'braden', 'news', 'fugulin', 'maddox'].map((escala) => `escala_${escala}:pagina`);

export const permissaoResumoEnfermagem = 'resumo_enfermagem:pagina';
export const acessosResumoEnfermagem = [
  ['sinal_vital:pagina', 'sinal_vital:ler'],
  ['balanco_hidrico:pagina', 'balanco_hidrico:ler'],
  ['evolucao:ler'],
  ...(['glasgow', 'braden', 'news', 'fugulin', 'maddox'] as const).map((tipo) => [permissaoEscala(tipo, 'pagina'), permissaoEscala(tipo, 'ler')]),
];
