import type {
  ClassificacaoRisco,
  PrioridadeLegal,
  TipoTriagem,
} from '@/types/assistencial/atendimento';
import type { TipoHistoricoSaude } from '@/types/assistencial/historicoSaude';

export const TIPOS_TRIAGEM: { valor: TipoTriagem; label: string; descricao: string }[] = [
  {
    valor: 'AMBULATORIAL',
    label: 'Triagem Ambulatorial',
    descricao: 'Consultas agendadas ou encaminhadas',
  },
  {
    valor: 'EMERGENCIA',
    label: 'Triagem de Emergência',
    descricao: 'Protocolo de Manchester com Classificação de Risco',
  },
  {
    valor: 'OBSTETRICA',
    label: 'Triagem Obstétrica',
    descricao: 'Acolhimento e Classificação de Risco Obstétrico',
  },
];

export const FLUXOGRAMAS_OBSTETRICOS = [
  'Trabalho de Parto / Contrações',
  'Sangramento Vaginal',
  'Perda de Líquido Amniótico (Amniorrexe)',
  'Hipertensão / Síndromes Hipertensivas na Gestação',
  'Cefaleia / Escotomas / Dor Epigástrica',
  'Diminuição ou Ausência de Movimentos Fetais',
  'Dor Abdominal / Pélvica na Gestação',
  'Febre / Suspeita de Infecção na Gestação',
  'Náuseas / Vômitos Intensos (Hiperêmese)',
  'Queixas Urinárias na Gestação',
  'Trauma na Gestação',
  'Puerpério — Complicações',
  'Outras Queixas Obstétricas',
];

export const CHECKLIST_CONFIG: Record<
  TipoHistoricoSaude,
  {
    titulo: string;
    labelOutros: string;
    placeholderOutros: string;
    icone: string;
    corIcone: string;
    vazioTexto: string;
    opcoes: string[];
  }
> = {
  CONDICAO_PRE_EXISTENTE: {
    titulo: 'Condições Pré-Existentes',
    labelOutros: 'Outras Condições',
    placeholderOutros: 'Especifique outras condições clínicas...',
    icone: 'lucide:heart-pulse',
    corIcone: 'rose.500',
    vazioTexto: 'Nenhuma condição registrada',
    opcoes: [
      'Hipertensão Arterial Sistêmica (HAS)',
      'Diabetes Mellitus',
      'Doença Cardíaca',
      'Doença Respiratória Crônica',
      'Doença Renal Crônica',
      'Doença Hepática Crônica',
      'Doença Neurológica',
      'Transtorno Mental',
      'Câncer/Neoplasia',
      'Imunossupressão',
      'Gestante',
    ],
  },
  ANTECEDENTE_FAMILIAR: {
    titulo: 'Antecedentes Familiares',
    labelOutros: 'Outras Condições Familiares',
    placeholderOutros: 'Especifique outros antecedentes familiares...',
    icone: 'lucide:users',
    corIcone: 'purple.500',
    vazioTexto: 'Nenhum antecedente registrado',
    opcoes: [
      'Hipertensão Arterial Sistêmica (HAS)',
      'Diabetes Mellitus',
      'Doença Cardíaca',
      'Doença Respiratória Crônica',
      'Doença Renal Crônica',
      'Doença Hepática Crônica',
      'Doença Neurológica',
      'Transtorno Mental',
      'Câncer/Neoplasia',
    ],
  },
  VULNERABILIDADE: {
    titulo: 'Vulnerabilidades',
    labelOutros: 'Outras Vulnerabilidades',
    placeholderOutros: 'Especifique outras vulnerabilidades sociais...',
    icone: 'lucide:shield-alert',
    corIcone: 'orange.500',
    vazioTexto: 'Nenhuma vulnerabilidade registrada',
    opcoes: [
      'Situação de Rua',
      'Violência Doméstica',
      'Abuso de Substâncias',
      'Idoso Vulnerável',
      'Criança ou Adolescente em Risco',
      'Deficiência',
      'Transtorno Mental',
      'Insegurança Alimentar',
      'Desemprego',
      'Migrante ou Refugiado',
      'Privação de Liberdade',
      'Gestante Adolescente',
    ],
  },
  VACINA: {
    titulo: 'Vacinas',
    labelOutros: 'Outras Vacinas',
    placeholderOutros: 'Especifique outras vacinas...',
    icone: 'lucide:syringe',
    corIcone: 'teal.500',
    vazioTexto: 'Nenhuma vacina registrada',
    opcoes: [
      'COVID-19',
      'Influenza (Gripe)',
      'Hepatite B',
      'Tétano (dT/dTpa)',
      'Febre Amarela',
      'Tríplice Viral (Sarampo, Caxumba, Rubéola)',
      'Pneumocócica',
      'Meningocócica',
      'HPV',
      'BCG',
      'Poliomielite',
      'Raiva',
    ],
  },
};

export const FLUXOGRAMAS_MANCHESTER = [
  'Agressão',
  'Alteração do Comportamento',
  'Asma',
  'Autoagressão / Tentativa de Suicídio',
  'Cefaleia',
  'Comportamento Estranho',
  'Convulsões',
  'Corpo Estranho',
  'Criança Irritadiça',
  'Criança Mancando',
  'Desmaio / Síncope',
  'Diabetes',
  'Diarreia e Vômitos',
  'Dispneia em Adulto',
  'Dispneia em Criança',
  'Doença Mental',
  'Dor Abdominal em Adulto',
  'Dor Abdominal em Criança',
  'Dor Cervical',
  'Dor de Garganta',
  'Dor Lombar',
  'Dor Testicular',
  'Dor Torácica',
  'Embriaguez Aparente',
  'Erupções Cutâneas',
  'Exposição a Produtos Químicos',
  'Feridas',
  'Febre / Mal-Estar Geral em Adulto',
  'Febre / Mal-Estar Geral em Criança',
  'Gravidez / Complicações Obstétricas',
  'Hemorragia Gastrointestinal',
  'Hemorragia Vaginal',
  'Infecções Locais e Abscessos',
  'Mordeduras e Picadas',
  'Overdose e Envenenamento',
  'Palpitações',
  'Problemas Dentários',
  'Problemas em Extremidades',
  'Problemas em Olhos',
  'Problemas em Ouvidos',
  'Problemas Faciais',
  'Problemas Urinários',
  'Quedas',
  'Queimaduras',
  'Trauma Cranioencefálico (TCE)',
  'Trauma Maior',
  'Trauma Torácico / Abdominal',
  'Outros / Demanda Geral',
];

export const CLASSIFICACOES_RISCO: {
  valor: ClassificacaoRisco;
  label: string;
  tempo: string;
  corHex: string;
  colorPalette: string;
}[] = [
  { valor: 'EMERGENCIA', label: 'Emergência', tempo: 'Imediato', corHex: '#dc2626', colorPalette: 'red' },
  { valor: 'MUITO_URGENTE', label: 'Muito Urgente', tempo: 'até 10 minutos', corHex: '#ea580c', colorPalette: 'orange' },
  { valor: 'URGENTE', label: 'Urgente', tempo: 'até 60 minutos', corHex: '#ca8a04', colorPalette: 'yellow' },
  { valor: 'POUCO_URGENTE', label: 'Pouco Urgente', tempo: 'até 120 minutos', corHex: '#16a34a', colorPalette: 'green' },
  { valor: 'NAO_URGENTE', label: 'Não Urgente', tempo: 'até 240 minutos', corHex: '#2563eb', colorPalette: 'blue' },
  { valor: 'FLUXO_BRANCO', label: 'Fluxo Branco', tempo: 'Eletivo / Rotina', corHex: '#94a3b8', colorPalette: 'gray' },
];

export const CLASSIFICACAO_RISCO_MAP = Object.fromEntries(
  CLASSIFICACOES_RISCO.map((c) => [c.valor, c]),
) as Record<ClassificacaoRisco, (typeof CLASSIFICACOES_RISCO)[number]>;

export const PRIORIDADES_LEGAIS: {
  valor: PrioridadeLegal;
  label: string;
  lei?: string;
}[] = [
  { valor: 'NENHUMA', label: 'Sem prioridade' },
  { valor: 'IDOSO_80', label: 'Idoso ≥ 80 anos', lei: 'Lei 13.466/2017' },
  { valor: 'IDOSO_60', label: 'Idoso ≥ 60 anos', lei: 'Lei 10.741/2003' },
  { valor: 'AUTISMO', label: 'Pessoa com TEA', lei: 'Lei 14.626/2023' },
  { valor: 'PCD', label: 'Pessoa com Deficiência', lei: 'Lei 13.146/2015' },
  { valor: 'CRIANCA_COLO', label: 'Criança de Colo', lei: 'Lei 10.048/2000' },
  { valor: 'GESTANTE_LACTANTE', label: 'Gestante e Lactante', lei: 'Lei 10.048/2000' },
];

export const GLASGOW_OCULAR = [
  { valor: 4, label: '4 - Espontânea' },
  { valor: 3, label: '3 - Ao estímulo verbal' },
  { valor: 2, label: '2 - À pressão / dor' },
  { valor: 1, label: '1 - Nenhuma' },
];

export const GLASGOW_VERBAL_ADULTO = [
  { valor: 5, label: '5 - Orientada' },
  { valor: 4, label: '4 - Confusa' },
  { valor: 3, label: '3 - Palavras inapropriadas' },
  { valor: 2, label: '2 - Sons incompreensíveis' },
  { valor: 1, label: '1 - Nenhuma' },
];

export const GLASGOW_VERBAL_PEDIATRICO = [
  { valor: 5, label: '5 - Sorri / balbucia / interage' },
  { valor: 4, label: '4 - Choro consolável' },
  { valor: 3, label: '3 - Choro inconsolável / irritado' },
  { valor: 2, label: '2 - Gemidos à dor / agitado' },
  { valor: 1, label: '1 - Nenhuma' },
];

export const GLASGOW_MOTORA = [
  { valor: 6, label: '6 - Obedece comandos' },
  { valor: 5, label: '5 - Localiza estímulo doloroso' },
  { valor: 4, label: '4 - Flexão normal (retirada)' },
  { valor: 3, label: '3 - Flexão anormal (decorticação)' },
  { valor: 2, label: '2 - Extensão anormal (descerebração)' },
  { valor: 1, label: '1 - Nenhuma' },
];

export function calcularIdadeDetalhada(dataNascimento?: string | null): {
  anos: number;
  textoCompleto: string;
  textoCurto: string;
} {
  if (!dataNascimento) return { anos: 0, textoCompleto: '—', textoCurto: '—' };
  const nasc = new Date(`${dataNascimento.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(nasc.getTime())) return { anos: 0, textoCompleto: '—', textoCurto: '—' };
  const hoje = new Date();
  let anos = hoje.getFullYear() - nasc.getFullYear();
  let meses = hoje.getMonth() - nasc.getMonth();
  let dias = hoje.getDate() - nasc.getDate();

  if (dias < 0) {
    meses -= 1;
    const ultimoDiaMesAnterior = new Date(hoje.getFullYear(), hoje.getMonth(), 0).getDate();
    dias += ultimoDiaMesAnterior;
  }
  if (meses < 0) {
    anos -= 1;
    meses += 12;
  }
  anos = Math.max(0, anos);
  return {
    anos,
    textoCompleto: `${anos} ${anos === 1 ? 'ano' : 'anos'}, ${meses} ${meses === 1 ? 'mês' : 'meses'}, ${dias} ${dias === 1 ? 'dia' : 'dias'}`,
    textoCurto: `${anos} ${anos === 1 ? 'ano' : 'anos'}`,
  };
}
