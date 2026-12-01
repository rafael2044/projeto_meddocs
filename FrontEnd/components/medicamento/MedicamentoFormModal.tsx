'use client';

import {
  formaFarmaceuticaService,
  type FormaFarmaceutica,
} from '@/services/formaFarmaceuticaService';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';

import { useState, FormEvent, useEffect } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { medicamentoService } from '@/services/medicamentoService';
import { produtoService } from '@/services/produtoService';
import { principioAtivoService } from '@/services/principioAtivoService';
import { grupoFarmacologicoService } from '@/services/grupoFarmacologicoService';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import {
  Medicamento,
  MedicamentoUpdate,
  MedicamentoDosagemCreate,
  MedicamentoViaAdministracaoCreate,
  PrincipioAtivo,
  GrupoFarmacologico,
  TipoDosagem,
  ViaAdministracao,
} from '@/types/estoque/medicamento';
import { Produto } from '@/types/estoque/estoque';
import { getApiErrorMessage } from '@/utils/apiError';

type AbaMedicamento =
  | 'basico'
  | 'formulacao'
  | 'indicadores'
  | 'tempo'
  | 'referenciais'
  | 'armazenamento'
  | 'clinico';

const ABAS: { valor: AbaMedicamento; rotulo: string; icone: string }[] = [
  { valor: 'basico', rotulo: 'Básico', icone: 'lucide:info' },
  { valor: 'formulacao', rotulo: 'Formulação', icone: 'lucide:flask-conical' },
  { valor: 'indicadores', rotulo: 'Indicadores', icone: 'lucide:activity' },
  { valor: 'tempo', rotulo: 'Tempo', icone: 'lucide:clock' },
  { valor: 'referenciais', rotulo: 'Referenciais', icone: 'lucide:route' },
  { valor: 'armazenamento', rotulo: 'Armazenamento', icone: 'lucide:package' },
  { valor: 'clinico', rotulo: 'Clínico', icone: 'lucide:stethoscope' },
];

const TIPOS_APRESENTACAO = [
  'COMPRIMIDO',
  'CAPSULA',
  'AMPOLA',
  'FRASCO',
  'SOLUCAO',
  'POMADA',
  'OUTRO',
];

interface MedicamentoFormData {
  sigla: string;
  codigo_barras: string;
  material_referencia: string;
  descricao_etiqueta: string;
  nome: string;
  fabricante: string;
  grupo_terapeutico_id: string;
  apresentacao: string;
  concentracao: string;
  etiqueta_frasco: string;
  etiqueta_seringa: string;
  tipo_apresentacao: string;
  forma_farmaceutica_id: string;
  potencia: string;
  composicao: string;
  descricao: string;
}

interface DetalhesAbas {
  formulacao: string;
  indicadores: string;
  tempo: string;
  referenciais: string;
  armazenamento: string;
  clinico: string;
}

const estadoInicial: MedicamentoFormData = {
  sigla: '',
  codigo_barras: '',
  material_referencia: '',
  descricao_etiqueta: '',
  nome: '',
  fabricante: '',
  grupo_terapeutico_id: '',
  apresentacao: '',
  concentracao: '',
  etiqueta_frasco: '',
  etiqueta_seringa: '',
  tipo_apresentacao: '',
  forma_farmaceutica_id: '',
  potencia: '',
  composicao: '',
  descricao: '',
};

const estadoInicialDetalhes: DetalhesAbas = {
  formulacao: '',
  indicadores: '',
  tempo: '',
  referenciais: '',
  armazenamento: '',
  clinico: '',
};

interface MedicamentoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  produto: Produto | null;
}

const inputBaseProps = {
  h: '42px',
  w: 'full',
  pl: '10',
  pr: '3.5',
  fontSize: 'sm',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  color: 'fg.primary',
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'brand.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
} as const;

const textareaBaseProps = {
  w: 'full',
  px: '3.5',
  py: '2.5',
  fontSize: 'sm',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  color: 'fg.primary',
  resize: 'vertical' as const,
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'brand.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
};

export function MedicamentoFormModal({
  isOpen,
  onClose,
  onSuccess,
  produto,
}: MedicamentoFormModalProps) {
  const [aba, setAba] = useState<AbaMedicamento>('basico');
  const [produtoSelecionadoLocal, setProdutoSelecionadoLocal] = useState<Produto | null>(null);
  const [produtosDisponiveis, setProdutosDisponiveis] = useState<Produto[]>([]);
  const [medicamentoExistente, setMedicamentoExistente] = useState<Medicamento | null>(null);
  const produtoAtivo = produto ?? produtoSelecionadoLocal;
  const [formData, setFormData] = useState<MedicamentoFormData>(estadoInicial);
  const [detalhes, setDetalhes] = useState<DetalhesAbas>(estadoInicialDetalhes);
  const [principiosIds, setPrincipiosIds] = useState<number[]>([]);
  const [principios, setPrincipios] = useState<PrincipioAtivo[]>([]);
  const [grupos, setGrupos] = useState<GrupoFarmacologico[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [formas, setFormas] = useState<FormaFarmaceutica[]>([]);
  const [exigeReconstituicao, setExigeReconstituicao] = useState(false);
  const [volumeReconstituicao, setVolumeReconstituicao] = useState('');
  const [concentracaoReconstituicao, setConcentracaoReconstituicao] = useState('');
  const [solvente, setSolvente] = useState<{ id: number; nome: string }>();
  const [solventes, setSolventes] = useState<{ id: number; nome: string }[]>([]);
  const [erroSolventes, setErroSolventes] = useState(false);

  // Indicadores e campos estruturados diretamente na tabela medicamentos
  const [isAltaVigilancia, setIsAltaVigilancia] = useState(false);
  const [isDuplaChecagem, setIsDuplaChecagem] = useState(false);
  const [isRefrigerado, setIsRefrigerado] = useState(false);
  const [isFotossensivel, setIsFotossensivel] = useState(false);
  const [isPadronizado, setIsPadronizado] = useState(false);
  const [permiteDoseFracionada, setPermiteDoseFracionada] = useState(false);
  const [geraDispensacao, setGeraDispensacao] = useState(true);
  const [permitePrescricaoAmbulatorial, setPermitePrescricaoAmbulatorial] = useState(false);
  const [doseMaximaMgKg, setDoseMaximaMgKg] = useState('');
  const [validadeDias, setValidadeDias] = useState('');
  const [condicoesArmazenamento, setCondicoesArmazenamento] = useState('');
  const [avisosClinicos, setAvisosClinicos] = useState('');
  const formaPermiteReconstituicao = formas.some(
    (forma) => forma.id === Number(formData.forma_farmaceutica_id) && forma.permite_reconstituicao
  );

  useEffect(() => {
    if (!isOpen || !formaPermiteReconstituicao || !exigeReconstituicao) return;
    let cancelado = false;
    async function carregar() {
      const itens: { id: number; nome: string }[] = [];
      try {
        for (let pagina = 0; !cancelado; pagina++) {
          const resposta = await medicamentoService.listar(
            pagina * 200,
            200,
            undefined,
            undefined,
            undefined,
            true,
            { is_diluente: true }
          );
          itens.push(
            ...resposta.dados
              .filter((item) => item.produto_id !== produtoAtivo?.id)
              .map((item) => ({ id: item.id, nome: item.nome || item.produto.nome }))
          );
          if (pagina + 1 >= resposta.total_paginas) break;
        }
        if (!cancelado) {
          setSolventes(itens);
          setErroSolventes(false);
        }
      } catch {
        if (!cancelado) setErroSolventes(true);
      }
    }
    void carregar();
    return () => {
      cancelado = true;
    };
  }, [isOpen, formaPermiteReconstituicao, exigeReconstituicao, produtoAtivo?.id]);

  const [isSolucaoBase, setIsSolucaoBase] = useState(false);
  const [isDiluente, setIsDiluente] = useState(false);
  const [permiteDiluicao, setPermiteDiluicao] = useState(false);
  const [diluentes, setDiluentes] = useState<{ id: number; nome: string }[]>([]);
  const [solucoes, setSolucoes] = useState<{ id: number; nome: string; produtoId: number }[]>([]);
  const [erroSolucoes, setErroSolucoes] = useState(false);

  const [dosagensSelecionadas, setDosagensSelecionadas] = useState<MedicamentoDosagemCreate[]>([]);
  const [viasSelecionadas, setViasSelecionadas] = useState<MedicamentoViaAdministracaoCreate[]>([]);
  const [tiposDosagem, setTiposDosagem] = useState<TipoDosagem[]>([]);
  const [viasAdministracao, setViasAdministracao] = useState<ViaAdministracao[]>([]);
  const viaHabilitaDiluicao = viasSelecionadas.some((vinculo) =>
    viasAdministracao.some(
      (via) => via.id === vinculo.via_administracao_id && via.habilita_diluicao
    )
  );

  useEffect(() => {
    if (!viaHabilitaDiluicao || !permiteDiluicao || aba !== 'referenciais') return;
    let cancelado = false;
    const carregar = async () => {
      try {
        const limite = 200;
        const itens: typeof solucoes = [];
        for (let pagina = 0; !cancelado; pagina++) {
          const resposta = await medicamentoService.listar(
            pagina * limite,
            limite,
            undefined,
            undefined,
            undefined,
            true,
            { is_diluente: true }
          );
          itens.push(
            ...resposta.dados.map((item) => ({
              id: item.id,
              nome: item.nome || item.produto.nome,
              produtoId: item.produto_id,
            }))
          );
          if (pagina + 1 >= resposta.total_paginas) break;
        }
        if (!cancelado) {
          setSolucoes(itens);
          setErroSolucoes(false);
        }
      } catch {
        if (!cancelado) setErroSolucoes(true);
      }
    };
    void carregar();
    return () => {
      cancelado = true;
    };
  }, [viaHabilitaDiluicao, permiteDiluicao, aba]);

  useEffect(() => {
    if (isOpen) {
      setAba('basico');
      setProdutoSelecionadoLocal(null);
      setProdutosDisponiveis([]);
      setMedicamentoExistente(null);
      setFormData(estadoInicial);
      setDetalhes(estadoInicialDetalhes);
      setPrincipiosIds([]);
      setPermiteDiluicao(false);
      setIsDiluente(false);
      setIsSolucaoBase(false);
      setIsAltaVigilancia(false);
      setIsDuplaChecagem(false);
      setIsRefrigerado(false);
      setIsFotossensivel(false);
      setIsPadronizado(false);
      setPermiteDoseFracionada(false);
      setGeraDispensacao(true);
      setPermitePrescricaoAmbulatorial(false);
      setDoseMaximaMgKg('');
      setValidadeDias('');
      setCondicoesArmazenamento('');
      setAvisosClinicos('');
      setExigeReconstituicao(false);
      setVolumeReconstituicao('');
      setConcentracaoReconstituicao('');
      setSolvente(undefined);
      setDiluentes([]);
      setDosagensSelecionadas([]);
      setViasSelecionadas([]);
      setErro('');
      carregarDados();
    }
  }, [isOpen, produto]);

  if (!isOpen) return null;

  async function carregarDados() {
    try {
      const [
        resPrincipios,
        resGrupos,
        resMedicamentos,
        resTiposDosagem,
        resVias,
        formasCarregadas,
        resProdutosLivres,
      ] = await Promise.all([
        principioAtivoService.listar(undefined, true),
        grupoFarmacologicoService.listar(0, 500),
        produto ? medicamentoService.listar(0, 1, produto.id) : Promise.resolve({ dados: [] }),
        tipoDosagemService.listar(0, 500),
        viaAdministracaoService.listar(0, 500, undefined, true),
        (async () => {
          const itens: FormaFarmaceutica[] = [];
          for (let pagina = 0; ; pagina++) {
            const resposta = await formaFarmaceuticaService.listar(pagina * 200, 200);
            itens.push(...resposta.dados);
            if (pagina + 1 >= resposta.total_paginas) return itens;
          }
        })(),
        !produto ? produtoService.listarSemMedicamentoFarmacia() : Promise.resolve({ dados: [] }),
      ]);
      setFormas(formasCarregadas);
      setPrincipios(resPrincipios);
      setGrupos(resGrupos.dados || resGrupos);
      setTiposDosagem(resTiposDosagem.dados || resTiposDosagem);
      setViasAdministracao(resVias.dados || resVias);
      if (!produto) {
        setProdutosDisponiveis(resProdutosLivres.dados || []);
      }

      const existente = resMedicamentos.dados?.[0] || null;
      if (existente) {
        setMedicamentoExistente(existente);
        setFormData({
          sigla: existente.sigla || '',
          codigo_barras: existente.codigo_barras || '',
          material_referencia: existente.material_referencia || '',
          descricao_etiqueta: existente.descricao_etiqueta || '',
          nome: existente.nome || '',
          fabricante: existente.fabricante || '',
          grupo_terapeutico_id: existente.grupo_terapeutico_id
            ? String(existente.grupo_terapeutico_id)
            : '',
          apresentacao: existente.apresentacao || '',
          concentracao: existente.concentracao || '',
          etiqueta_frasco: existente.etiqueta_frasco || '',
          etiqueta_seringa: existente.etiqueta_seringa || '',
          tipo_apresentacao: existente.tipo_apresentacao || '',
          forma_farmaceutica_id: String(existente.forma_farmaceutica_id ?? ''),
          potencia: existente.potencia || '',
          composicao: existente.composicao || '',
          descricao: existente.descricao || '',
        });
        setPrincipiosIds((existente.principios_ativos || []).map((principio) => principio.id));
        setPermiteDiluicao(existente.permite_diluicao);
        setIsDiluente(existente.is_diluente);
        setIsSolucaoBase(existente.is_solucao_base);
        setIsAltaVigilancia(Boolean(existente.is_alta_vigilancia));
        setIsDuplaChecagem(Boolean(existente.is_dupla_checagem));
        setIsRefrigerado(Boolean(existente.is_refrigerado));
        setIsFotossensivel(Boolean(existente.is_fotossensivel));
        setIsPadronizado(Boolean(existente.is_padronizado));
        setPermiteDoseFracionada(Boolean(existente.permite_dose_fracionada));
        setGeraDispensacao(existente.gera_dispensacao ?? true);
        setPermitePrescricaoAmbulatorial(Boolean(existente.permite_prescricao_ambulatorial));
        setDoseMaximaMgKg(
          existente.dose_maxima_mg_kg !== null && existente.dose_maxima_mg_kg !== undefined
            ? String(existente.dose_maxima_mg_kg)
            : ''
        );
        setValidadeDias(
          existente.validade_dias !== null && existente.validade_dias !== undefined
            ? String(existente.validade_dias)
            : ''
        );
        setCondicoesArmazenamento(existente.condicoes_armazenamento || '');
        setAvisosClinicos(existente.avisos_clinicos || '');
        setExigeReconstituicao(!!existente.exige_reconstituicao);
        setVolumeReconstituicao(existente.volume_reconstituicao ?? '');
        setConcentracaoReconstituicao(existente.concentracao_resultante_reconstituicao ?? '');
        const solventeAtual = existente.solvente_reconstituicao;
        if (solventeAtual?.is_diluente) {
          setSolvente({
            id: solventeAtual.id,
            nome: solventeAtual.nome || solventeAtual.produto.nome,
          });
        }
        setDiluentes(
          existente.diluentes.map((item) => ({
            id: item.id,
            nome: item.nome || item.produto.nome,
          }))
        );
        setDosagensSelecionadas(
          (existente.dosagens || []).map((d) => ({
            tipo_dosagem_id: d.tipo_dosagem_id,
            fator_conversao: Number(d.fator_conversao),
          }))
        );
        setViasSelecionadas(
          (existente.vias_administracao || []).map((v) => ({
            via_administracao_id: v.via_administracao_id,
          }))
        );
        const detalhesSalvos = (existente.detalhes_json || {}) as Record<string, string>;
        setDetalhes({
          formulacao: detalhesSalvos.formulacao || '',
          indicadores: detalhesSalvos.indicadores || '',
          tempo: detalhesSalvos.tempo || '',
          referenciais: detalhesSalvos.referenciais || '',
          armazenamento: detalhesSalvos.armazenamento || '',
          clinico: detalhesSalvos.clinico || '',
        });
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao carregar os dados do medicamento.'));
    }
  }

  const alternarPrincipio = (id: number) => {
    setPrincipiosIds((atuais) =>
      atuais.includes(id) ? atuais.filter((item) => item !== id) : [...atuais, id]
    );
  };

  const adicionarDosagemPorId = (tipoDosagemId: number) => {
    if (!tipoDosagemId) return;
    setDosagensSelecionadas((atuais) =>
      atuais.some((d) => d.tipo_dosagem_id === tipoDosagemId)
        ? atuais
        : [...atuais, { tipo_dosagem_id: tipoDosagemId, fator_conversao: 1 }]
    );
  };
  const removerDosagemPorId = (tipoDosagemId: number) =>
    setDosagensSelecionadas((atuais) => atuais.filter((d) => d.tipo_dosagem_id !== tipoDosagemId));

  const adicionarViaPorId = (viaId: number) => {
    if (!viaId) return;
    setViasSelecionadas((atuais) =>
      atuais.some((v) => v.via_administracao_id === viaId)
        ? atuais
        : [...atuais, { via_administracao_id: viaId }]
    );
  };
  const removerViaPorId = (viaId: number) =>
    setViasSelecionadas((atuais) => atuais.filter((v) => v.via_administracao_id !== viaId));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    if (!produtoAtivo) {
      setErro('Selecione um material (estoque) da farmácia para vincular ao medicamento.');
      setAba('basico');
      return;
    }

    setLoading(true);

    try {
      const payload: MedicamentoUpdate = {
        sigla: formData.sigla.trim() || undefined,
        codigo_barras: formData.codigo_barras.trim() || undefined,
        material_referencia: formData.material_referencia.trim() || undefined,
        descricao_etiqueta: formData.descricao_etiqueta.trim() || undefined,
        nome: formData.nome.trim() || undefined,
        fabricante: formData.fabricante.trim() || undefined,
        grupo_terapeutico_id: formData.grupo_terapeutico_id
          ? Number(formData.grupo_terapeutico_id)
          : undefined,
        apresentacao: formData.apresentacao.trim() || undefined,
        concentracao: formData.concentracao.trim() || undefined,
        etiqueta_frasco: formData.etiqueta_frasco.trim() || undefined,
        etiqueta_seringa: formData.etiqueta_seringa.trim() || undefined,
        tipo_apresentacao: formData.tipo_apresentacao || undefined,
        forma_farmaceutica_id: Number(formData.forma_farmaceutica_id) || null,
        exige_reconstituicao: formaPermiteReconstituicao && exigeReconstituicao,
        volume_reconstituicao:
          formaPermiteReconstituicao && exigeReconstituicao ? volumeReconstituicao || null : null,
        concentracao_resultante_reconstituicao:
          formaPermiteReconstituicao && exigeReconstituicao
            ? concentracaoReconstituicao.trim() || null
            : null,
        solvente_reconstituicao_id:
          formaPermiteReconstituicao && exigeReconstituicao ? solvente?.id ?? null : null,
        potencia: formData.potencia.trim() || undefined,
        composicao: formData.composicao.trim() || undefined,
        descricao: formData.descricao.trim() || undefined,
        is_alta_vigilancia: isAltaVigilancia,
        is_dupla_checagem: isDuplaChecagem,
        is_refrigerado: isRefrigerado,
        is_fotossensivel: isFotossensivel,
        is_padronizado: isPadronizado,
        permite_dose_fracionada: permiteDoseFracionada,
        gera_dispensacao: geraDispensacao,
        permite_prescricao_ambulatorial: permitePrescricaoAmbulatorial,
        dose_maxima_mg_kg: doseMaximaMgKg.trim() ? Number(doseMaximaMgKg) : null,
        validade_dias: validadeDias.trim() ? Number(validadeDias) : null,
        condicoes_armazenamento: condicoesArmazenamento.trim() || null,
        avisos_clinicos: avisosClinicos.trim() || null,
        detalhes_json: {
          formulacao: detalhes.formulacao,
          tempo: detalhes.tempo,
        },
        principios_ativos_ids: principiosIds,
        is_diluente: isDiluente,
        is_solucao_base: isSolucaoBase,
        ...(viaHabilitaDiluicao && {
          permite_diluicao: permiteDiluicao,
          diluentes_ids: permiteDiluicao ? diluentes.map((item) => item.id) : [],
        }),
        dosagens: dosagensSelecionadas
          .filter((d) => d.tipo_dosagem_id > 0)
          .map((d) => ({ tipo_dosagem_id: d.tipo_dosagem_id, fator_conversao: 1 })),
        vias_administracao: viasSelecionadas.filter((v) => v.via_administracao_id > 0),
      };

      if (medicamentoExistente) {
        await medicamentoService.update(medicamentoExistente.id, payload);
        toast.success('Medicamento atualizado!');
      } else {
        await medicamentoService.criar({ produto_id: produtoAtivo.id, ...payload });
        toast.success('Medicamento cadastrado!');
      }
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao salvar o medicamento.'));
    } finally {
      setLoading(false);
    }
  };

  const indiceAba = ABAS.findIndex((a) => a.valor === aba);
  const avancarAba = () => {
    setErro('');
    if (indiceAba < ABAS.length - 1) setAba(ABAS[indiceAba + 1].valor);
  };
  const voltarAba = () => {
    setErro('');
    if (indiceAba > 0) setAba(ABAS[indiceAba - 1].valor);
  };

  const abaCompleta: Record<AbaMedicamento, boolean> = {
    basico: Boolean(produtoAtivo) && Boolean(formData.nome.trim() || produtoAtivo?.nome),
    formulacao: Boolean(formData.forma_farmaceutica_id || principiosIds.length > 0 || formData.composicao.trim()),
    indicadores:
      isAltaVigilancia ||
      isDuplaChecagem ||
      isRefrigerado ||
      isFotossensivel ||
      isPadronizado ||
      permiteDoseFracionada ||
      permitePrescricaoAmbulatorial,
    tempo: Boolean(validadeDias.trim() || detalhes.tempo.trim()),
    referenciais: dosagensSelecionadas.length > 0 || viasSelecionadas.length > 0,
    armazenamento: Boolean(condicoesArmazenamento.trim() || isRefrigerado || isFotossensivel),
    clinico: Boolean(avisosClinicos.trim() || doseMaximaMgKg.trim()),
  };

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p="4"
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="4xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
      >
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          px="6"
          pt="5"
          pb="4"
          justify="space-between"
          align="flex-start"
          flexShrink={0}
        >
          <HStack gap="3" align="center">
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:pill" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap="2" align="center" flexWrap="wrap">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                  {medicamentoExistente ? 'Editar Medicamento' : 'Novo Medicamento'}
                </Heading>
                <Badge
                  rounded="full"
                  px="2.5"
                  py="0.5"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                  textTransform="none"
                >
                  {medicamentoExistente ? 'Cadastro Farmacêutico' : 'Novo Registro'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                {produtoAtivo ? produtoAtivo.nome : 'Selecione o material do estoque (Farmácia) para cadastrar'}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            color="fg.muted"
            rounded="xl"
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* STEPPER / ABAS DE NAVEGAÇÃO */}
        <Box px="6" pb="4" borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
          <Flex wrap="wrap" gap="2">
            {ABAS.map((opcao, idx) => {
              const ativo = aba === opcao.valor;
              const completo = abaCompleta[opcao.valor];
              return (
                <chakra.button
                  key={opcao.valor}
                  type="button"
                  onClick={() => {
                    setErro('');
                    setAba(opcao.valor);
                  }}
                  display="inline-flex"
                  alignItems="center"
                  gap="2"
                  px="3"
                  py="2"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={ativo ? 'brand.500' : 'border.subtle'}
                  bg={ativo ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                  cursor="pointer"
                  transition="all 0.15s ease"
                  _hover={{ borderColor: ativo ? 'brand.500' : 'border.strong' }}
                >
                  <Flex
                    w="5"
                    h="5"
                    rounded="full"
                    align="center"
                    justify="center"
                    fontSize="2xs"
                    fontWeight="bold"
                    flexShrink={0}
                    bg={completo ? 'emerald.500' : ativo ? 'brand.600' : 'bg.muted'}
                    color={completo || ativo ? 'white' : 'fg.muted'}
                  >
                    {completo ? <Icon icon="lucide:check" width={11} height={11} /> : idx + 1}
                  </Flex>
                  <HStack gap="1.5">
                    <Box color={ativo ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'} display="inline-flex">
                      <Icon icon={opcao.icone} width={13} height={13} />
                    </Box>
                    <Text
                      fontSize="xs"
                      fontWeight={ativo ? 'semibold' : 'medium'}
                      color={ativo ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                    >
                      {opcao.rotulo}
                    </Text>
                  </HStack>
                </chakra.button>
              );
            })}
          </Flex>
        </Box>

        {/* CORPO DO FORMULÁRIO */}
        <Box px="6" py="5" overflowY="auto" flex="1" className="custom-scrollbar">
          <VStack gap="5" align="stretch">
            {erro && (
              <HStack
                role="alert"
                p="3.5"
                bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                gap="2.5"
              >
                <Box as="span" color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </HStack>
            )}

            <chakra.form
              id="medicamento-form"
              onSubmit={handleSubmit}
              display="flex"
              flexDirection="column"
              gap="6"
            >
              {aba === 'basico' ? (
                <>
                  {/* SEÇÃO 1: IDENTIFICAÇÃO DO MEDICAMENTO */}
                  <VStack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                    align="stretch"
                  >
                    <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w="7"
                        h="7"
                        rounded="lg"
                        bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:pill" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          1. Identificação e Rastreabilidade
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Dados comerciais, código de barras e vínculo com o item de estoque
                        </Text>
                      </Box>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Material (Estoque) {!produto && <Text as="span" color="red.500">*</Text>}
                        </chakra.label>
                        {produto ? (
                          <Box position="relative">
                            <Box
                              position="absolute"
                              left="3.5"
                              top="50%"
                              transform="translateY(-50%)"
                              pointerEvents="none"
                              color="fg.muted"
                              zIndex={1}
                              display="flex"
                              alignItems="center"
                            >
                              <Icon icon="lucide:package" width={16} height={16} />
                            </Box>
                            <Input
                              type="text"
                              value={`${produto.id} - ${produto.nome}`}
                              readOnly
                              {...inputBaseProps}
                              bg="bg.muted"
                              color="fg.muted"
                              cursor="not-allowed"
                            />
                          </Box>
                        ) : produtoSelecionadoLocal ? (
                          <Flex
                            align="center"
                            justify="space-between"
                            gap="2"
                            px="3.5"
                            py="2.5"
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="brand.400"
                            bg={{ base: 'brand.50/70', _dark: 'brand.950/30' }}
                          >
                            <HStack gap="2" minW="0">
                              <Box color="brand.600" display="inline-flex" flexShrink={0}>
                                <Icon icon="lucide:package" width={16} height={16} />
                              </Box>
                              <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                                {produtoSelecionadoLocal.id} - {produtoSelecionadoLocal.nome}
                              </Text>
                            </HStack>
                            <IconButton
                              type="button"
                              aria-label="Trocar material"
                              title="Trocar material"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              onClick={() => setProdutoSelecionadoLocal(null)}
                            >
                              <Icon icon="lucide:x" width={14} height={14} />
                            </IconButton>
                          </Flex>
                        ) : (
                          <Box>
                            <BuscadorAutocomplete
                              items={produtosDisponiveis}
                              placeholder={
                                produtosDisponiveis.length === 0
                                  ? 'Nenhum produto da farmácia sem medicamento vinculado'
                                  : 'Buscar material do estoque (Farmácia)...'
                              }
                              renderItem={(item: Produto) => `${item.id} - ${item.nome}`}
                              onSelect={(id) => {
                                const selecionado = produtosDisponiveis.find((p) => p.id === Number(id));
                                if (selecionado) {
                                  setProdutoSelecionadoLocal(selecionado);
                                  setFormData((prev) => ({
                                    ...prev,
                                    nome: prev.nome || selecionado.nome,
                                  }));
                                }
                              }}
                            />
                          </Box>
                        )}
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Sigla
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:tag" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.sigla}
                            onChange={(e) => setFormData({ ...formData, sigla: e.target.value })}
                            placeholder="Ex: DIP 500"
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Código de Barras
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:barcode" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.codigo_barras}
                            onChange={(e) =>
                              setFormData({ ...formData, codigo_barras: e.target.value })
                            }
                            placeholder="EAN / Código de barras..."
                            fontFamily="mono"
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Material (Referência)
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:bookmark" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.material_referencia}
                            onChange={(e) =>
                              setFormData({ ...formData, material_referencia: e.target.value })
                            }
                            placeholder="Código ou material de referência..."
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Descrição Etiqueta
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:file-text" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.descricao_etiqueta}
                            onChange={(e) =>
                              setFormData({ ...formData, descricao_etiqueta: e.target.value })
                            }
                            placeholder="Texto impresso na etiqueta de identificação..."
                            {...inputBaseProps}
                          />
                        </Box>
                      </GridItem>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Nome Comercial / Farmacêutico
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:briefcase-medical" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.nome}
                            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                            placeholder="Nome do medicamento..."
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Fabricante / Laboratório
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:factory" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.fabricante}
                            onChange={(e) =>
                              setFormData({ ...formData, fabricante: e.target.value })
                            }
                            placeholder="Ex: Medley, EMS..."
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>
                    </SimpleGrid>
                  </VStack>

                  {/* SEÇÃO 2: PRINCÍPIOS ATIVOS */}
                  <VStack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                    align="stretch"
                  >
                    <Flex
                      align="center"
                      justify="space-between"
                      pb="2"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <HStack gap="2.5">
                        <Flex
                          w="7"
                          h="7"
                          rounded="lg"
                          bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="lucide:atom" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            2. Princípios Ativos
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
                            Selecione os princípios ativos presentes na composição
                          </Text>
                        </Box>
                      </HStack>
                      <Badge
                        display="inline-flex"
                        alignItems="center"
                        px="2"
                        py="0.5"
                        rounded="md"
                        fontSize="11px"
                        fontWeight="semibold"
                        bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                      >
                        {principiosIds.length} selecionado(s)
                      </Badge>
                    </Flex>

                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: String(principios.length === 0
                            ? 'Nenhum princípio ativo ativo cadastrado'
                            : 'Selecione um princípio ativo para vincular...') }, ...principios
                          .filter((p) => !principiosIds.includes(p.id)).map((principio) => ({ value: String(String(principio.id)), label: `${principio.nome}${principio.classe_terapeutica ? ` — ${principio.classe_terapeutica}` : ''}` }))] });
                      return (
                        <Select.Root collection={_col1} value={['']} onValueChange={(details) => {
                          const id = Number((details.value[0] ?? ''));
                          if (id && !principiosIds.includes(id)) {
                            alternarPrincipio(id);
                          }
                        }} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                              <Select.ValueText placeholder={String(principios.length === 0
                            ? 'Nenhum princípio ativo ativo cadastrado'
                            : 'Selecione um princípio ativo para vincular...')} truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}

                    {principiosIds.length > 0 && (
                      <Flex wrap="wrap" gap="1.5">
                        {principiosIds.map((id) => {
                          const pa =
                            principios.find((p) => p.id === id) ||
                            medicamentoExistente?.principios_ativos?.find((p) => p.id === id);
                          if (!pa) return null;
                          return (
                            <Badge
                              key={id}
                              colorPalette="brand"
                              variant="solid"
                              rounded="xl"
                              px="3"
                              py="1.5"
                              fontSize="xs"
                              fontWeight="semibold"
                              display="inline-flex"
                              alignItems="center"
                              gap="1.5"
                            >
                              <Text as="span">{pa.nome}</Text>
                              <chakra.button
                                type="button"
                                onClick={() => alternarPrincipio(id)}
                                aria-label={`Remover ${pa.nome}`}
                                title={`Remover ${pa.nome}`}
                                display="inline-flex"
                                alignItems="center"
                                cursor="pointer"
                                opacity={0.85}
                                _hover={{ opacity: 1 }}
                              >
                                <Icon icon="lucide:x" width={13} height={13} />
                              </chakra.button>
                            </Badge>
                          );
                        })}
                      </Flex>
                    )}
                  </VStack>

                  {/* SEÇÃO 3: APRESENTAÇÃO E ROTULAGEM */}
                  <VStack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                    align="stretch"
                  >
                    <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w="7"
                        h="7"
                        rounded="lg"
                        bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:layers" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          3. Classificação Terapêutica e Apresentação
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Grupo farmacológico, concentração e etiquetas de dispensação
                        </Text>
                      </Box>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Grupo Terapêutico
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:folder-tree" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...grupos.map((grupo) => ({ value: String(grupo.id), label: String(grupo.nome) }))] });
                            return (
                              <Select.Root collection={_col2} value={[String((formData.grupo_terapeutico_id) ?? '')]} onValueChange={(details) => setFormData({
                                  ...formData,
                                  grupo_terapeutico_id: (details.value[0] ?? ''),
                                })} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                    <Select.ValueText placeholder="Selecione..." truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2000}>
                                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                      {_col2.items.map((item) => (
                                        <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                          <Select.ItemText>{item.label}</Select.ItemText>
                                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                        </Select.Item>
                                      ))}
                                    </Select.Content>
                                  </Select.Positioner>
                                </Portal>
                              </Select.Root>
                            );
                          })()}
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Tipo de Apresentação
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:box" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...TIPOS_APRESENTACAO.map((tipo) => ({ value: String(tipo), label: String(tipo) }))] });
                            return (
                              <Select.Root collection={_col3} value={[String((formData.tipo_apresentacao) ?? '')]} onValueChange={(details) => setFormData({ ...formData, tipo_apresentacao: (details.value[0] ?? '') })} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                    <Select.ValueText placeholder="Selecione..." truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2000}>
                                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                      {_col3.items.map((item) => (
                                        <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                          <Select.ItemText>{item.label}</Select.ItemText>
                                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                        </Select.Item>
                                      ))}
                                    </Select.Content>
                                  </Select.Positioner>
                                </Portal>
                              </Select.Root>
                            );
                          })()}
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Apresentação
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:package-check" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.apresentacao}
                            onChange={(e) =>
                              setFormData({ ...formData, apresentacao: e.target.value })
                            }
                            placeholder="Ex: Caixa com 20 comprimidos"
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Concentração
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:droplets" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.concentracao}
                            onChange={(e) =>
                              setFormData({ ...formData, concentracao: e.target.value })
                            }
                            placeholder="Ex: 500mg/mL"
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Etiqueta Frasco
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:sticky-note" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.etiqueta_frasco}
                            onChange={(e) =>
                              setFormData({ ...formData, etiqueta_frasco: e.target.value })
                            }
                            placeholder="Identificação para frasco..."
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Etiqueta Seringa
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:syringe" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.etiqueta_seringa}
                            onChange={(e) =>
                              setFormData({ ...formData, etiqueta_seringa: e.target.value })
                            }
                            placeholder="Identificação para seringa..."
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>
                    </SimpleGrid>
                  </VStack>
                </>
              ) : aba === 'formulacao' ? (
                <VStack gap="6" align="stretch">
                  {/* SEÇÃO 1: CARACTERÍSTICAS FARMACOTÉCNICAS */}
                  <VStack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                    align="stretch"
                  >
                    <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w="7"
                        h="7"
                        rounded="lg"
                        bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:flask-conical" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          1. Formulação e Composição
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Forma farmacêutica, potência e descrição detalhada da fórmula
                        </Text>
                      </Box>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Forma Farmacêutica
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:tablets" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col4 = createListCollection({ items: [{ value: '', label: "Selecione" }, ...formas
                                .filter(
                                  (forma) =>
                                    forma.ativo ||
                                    forma.id === Number(formData.forma_farmaceutica_id)
                                ).map((forma) => ({ value: String(forma.id), label: `${forma.nome}${forma.ativo ? '' : ' (inativa)'}` }))] });
                            return (
                              <Select.Root collection={_col4} value={[String((formData.forma_farmaceutica_id) ?? '')]} onValueChange={(details) => {
                                const id = (details.value[0] ?? '');
                                setFormData({ ...formData, forma_farmaceutica_id: id });
                                if (
                                  !formas.find((forma) => forma.id === Number(id))
                                    ?.permite_reconstituicao
                                ) {
                                  setExigeReconstituicao(false);
                                  setVolumeReconstituicao('');
                                  setConcentracaoReconstituicao('');
                                  setSolvente(undefined);
                                }
                              }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                    <Select.ValueText placeholder="Selecione" truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2000}>
                                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                      {_col4.items.map((item) => (
                                        <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                          <Select.ItemText>{item.label}</Select.ItemText>
                                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                        </Select.Item>
                                      ))}
                                    </Select.Content>
                                  </Select.Positioner>
                                </Portal>
                              </Select.Root>
                            );
                          })()}
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Potência
                        </chakra.label>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:gauge" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={formData.potencia}
                            onChange={(e) =>
                              setFormData({ ...formData, potencia: e.target.value })
                            }
                            placeholder="Ex: 500mg, 10mg/ml..."
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Composição
                        </chakra.label>
                        <Textarea
                          value={formData.composicao}
                          onChange={(e) =>
                            setFormData({ ...formData, composicao: e.target.value })
                          }
                          rows={3}
                          placeholder="Composição do medicamento..."
                          {...textareaBaseProps}
                        />
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb="1.5"
                        >
                          Descrição
                        </chakra.label>
                        <Textarea
                          value={formData.descricao}
                          onChange={(e) =>
                            setFormData({ ...formData, descricao: e.target.value })
                          }
                          rows={3}
                          placeholder="Descrição detalhada..."
                          {...textareaBaseProps}
                        />
                      </GridItem>
                    </SimpleGrid>
                  </VStack>

                  {/* SEÇÃO 2: UNIDADES DE DOSAGEM E CONVERSÃO */}
                  <VStack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                    align="stretch"
                  >
                    <Flex
                      align="center"
                      justify="space-between"
                      pb="2"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <HStack gap="2.5">
                        <Flex
                          w="7"
                          h="7"
                          rounded="lg"
                          bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="lucide:pipette" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            2. Unidades de Dosagem e Conversão
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
                            Fatores de equivalência para prescrição e fracionamento
                          </Text>
                        </Box>
                      </HStack>
                      <Badge
                        display="inline-flex"
                        alignItems="center"
                        px="2"
                        py="0.5"
                        rounded="md"
                        fontSize="11px"
                        fontWeight="semibold"
                        bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                      >
                        {dosagensSelecionadas.length} selecionada(s)
                      </Badge>
                    </Flex>

                    {(() => {
                      const _col5 = createListCollection({ items: [{ value: '', label: String(tiposDosagem.length === 0
                            ? 'Nenhum tipo de dosagem cadastrado'
                            : 'Selecione um tipo de dosagem para vincular...') }, ...tiposDosagem
                          .filter((t) => !dosagensSelecionadas.some((d) => d.tipo_dosagem_id === t.id)).map((t) => ({ value: String(String(t.id)), label: String(t.nome) }))] });
                      return (
                        <Select.Root collection={_col5} value={['']} onValueChange={(details) => {
                          const id = Number((details.value[0] ?? ''));
                          if (id) adicionarDosagemPorId(id);
                        }} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                              <Select.ValueText placeholder={String(tiposDosagem.length === 0
                            ? 'Nenhum tipo de dosagem cadastrado'
                            : 'Selecione um tipo de dosagem para vincular...')} truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col5.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}

                    {dosagensSelecionadas.length > 0 && (
                      <Flex wrap="wrap" gap="1.5">
                        {dosagensSelecionadas.map((dosagem) => {
                          const tipo = tiposDosagem.find((t) => t.id === dosagem.tipo_dosagem_id);
                          const rotulo =
                            tipo?.nome ||
                            medicamentoExistente?.dosagens?.find(
                              (d) => d.tipo_dosagem_id === dosagem.tipo_dosagem_id
                            )?.tipo_dosagem?.nome;
                          if (!rotulo) return null;
                          return (
                            <Badge
                              key={dosagem.tipo_dosagem_id}
                              colorPalette="brand"
                              variant="solid"
                              rounded="xl"
                              px="3"
                              py="1.5"
                              fontSize="xs"
                              fontWeight="semibold"
                              display="inline-flex"
                              alignItems="center"
                              gap="1.5"
                            >
                              <Text as="span">{rotulo}</Text>
                              <chakra.button
                                type="button"
                                onClick={() => removerDosagemPorId(dosagem.tipo_dosagem_id)}
                                aria-label={`Remover ${rotulo}`}
                                title={`Remover ${rotulo}`}
                                display="inline-flex"
                                alignItems="center"
                                cursor="pointer"
                                opacity={0.85}
                                _hover={{ opacity: 1 }}
                              >
                                <Icon icon="lucide:x" width={13} height={13} />
                              </chakra.button>
                            </Badge>
                          );
                        })}
                      </Flex>
                    )}

                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        mb="1.5"
                      >
                        Observações da Formulação
                      </chakra.label>
                      <Textarea
                        value={detalhes.formulacao}
                        onChange={(e) => setDetalhes({ ...detalhes, formulacao: e.target.value })}
                        rows={3}
                        placeholder="Observações sobre a formulação..."
                        {...textareaBaseProps}
                      />
                    </Box>
                  </VStack>
                </VStack>
              ) : aba === 'referenciais' ? (
                <VStack gap="6" align="stretch">
                  {/* SEÇÃO 1: VIAS DE ADMINISTRAÇÃO */}
                  <VStack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                    align="stretch"
                  >
                    <Flex
                      align="center"
                      justify="space-between"
                      pb="2"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <HStack gap="2.5">
                        <Flex
                          w="7"
                          h="7"
                          rounded="lg"
                          bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="lucide:route" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            1. Vias de Administração
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
                            Vias permitidas para aplicação clínica do medicamento
                          </Text>
                        </Box>
                      </HStack>
                      <Badge
                        display="inline-flex"
                        alignItems="center"
                        px="2"
                        py="0.5"
                        rounded="md"
                        fontSize="11px"
                        fontWeight="semibold"
                        bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                      >
                        {viasSelecionadas.length} selecionada(s)
                      </Badge>
                    </Flex>

                    {(() => {
                      const _col6 = createListCollection({ items: [{ value: '', label: String(viasAdministracao.length === 0
                            ? 'Nenhuma via de administração cadastrada'
                            : 'Selecione uma via de administração para vincular...') }, ...viasAdministracao
                          .filter((v) => !viasSelecionadas.some((sel) => sel.via_administracao_id === v.id)).map((v) => ({ value: String(String(v.id)), label: String(v.nome) }))] });
                      return (
                        <Select.Root collection={_col6} value={['']} onValueChange={(details) => {
                          const id = Number((details.value[0] ?? ''));
                          if (id) adicionarViaPorId(id);
                        }} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                              <Select.ValueText placeholder={String(viasAdministracao.length === 0
                            ? 'Nenhuma via de administração cadastrada'
                            : 'Selecione uma via de administração para vincular...')} truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col6.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}

                    {viasSelecionadas.length > 0 && (
                      <Flex wrap="wrap" gap="1.5">
                        {viasSelecionadas.map((via) => {
                          const item = viasAdministracao.find((v) => v.id === via.via_administracao_id);
                          const rotulo =
                            item?.nome ||
                            medicamentoExistente?.vias_administracao?.find(
                              (v) => v.via_administracao_id === via.via_administracao_id
                            )?.via_administracao?.nome;
                          if (!rotulo) return null;
                          return (
                            <Badge
                              key={via.via_administracao_id}
                              colorPalette="brand"
                              variant="solid"
                              rounded="xl"
                              px="3"
                              py="1.5"
                              fontSize="xs"
                              fontWeight="semibold"
                              display="inline-flex"
                              alignItems="center"
                              gap="1.5"
                            >
                              <Text as="span">{rotulo}</Text>
                              <chakra.button
                                type="button"
                                onClick={() => removerViaPorId(via.via_administracao_id)}
                                aria-label={`Remover ${rotulo}`}
                                title={`Remover ${rotulo}`}
                                display="inline-flex"
                                alignItems="center"
                                cursor="pointer"
                                opacity={0.85}
                                _hover={{ opacity: 1 }}
                              >
                                <Icon icon="lucide:x" width={13} height={13} />
                              </chakra.button>
                            </Badge>
                          );
                        })}
                      </Flex>
                    )}

                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        mb="1.5"
                      >
                        Observações sobre Referenciais
                      </chakra.label>
                      <Textarea
                        value={detalhes.referenciais}
                        onChange={(e) =>
                          setDetalhes({ ...detalhes, referenciais: e.target.value })
                        }
                        rows={6}
                        placeholder="Observações sobre referenciais..."
                        {...textareaBaseProps}
                      />
                    </Box>
                  </VStack>

                  {formaPermiteReconstituicao && (
                    <VStack
                      as="section"
                      gap="4"
                      align="stretch"
                      rounded="2xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.subtle"
                      p="5"
                    >
                      <chakra.label
                        display="flex"
                        alignItems="center"
                        gap="3"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.primary"
                        cursor="pointer"
                      >
                        <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(exigeReconstituicao)} onCheckedChange={(details) => setExigeReconstituicao(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                        Exige reconstituição
                      </chakra.label>
                      {exigeReconstituicao && (
                        <>
                          <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                            Solução de Reconstituição
                          </Text>
                          {erroSolventes && (
                            <Text role="alert" fontSize="xs" color="red.600">
                              Não foi possível carregar os medicamentos.
                            </Text>
                          )}
                          <BuscadorAutocomplete
                            items={solventes}
                            placeholder="Buscar solução de reconstituição"
                            renderItem={(item) => item.nome}
                            onSelect={(id) =>
                              setSolvente(solventes.find((item) => item.id === Number(id)))
                            }
                          />
                          {solvente && (
                            <Text
                              fontSize="sm"
                              fontWeight="semibold"
                              color={{ base: 'brand.700', _dark: 'brand.400' }}
                            >
                              {solvente.nome}
                            </Text>
                          )}
                          <chakra.label
                            display="block"
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.secondary"
                          >
                            Volume de Reconstituição (mL)
                            <Input
                              type="number"
                              min="0.0001"
                              max="99999999.9999"
                              step="0.0001"
                              required
                              value={volumeReconstituicao}
                              onChange={(e) => setVolumeReconstituicao(e.target.value)}
                              mt="1"
                              w="full"
                              rounded="xl"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              px="3"
                              py="2"
                              h="auto"
                              color="fg.primary"
                            />
                          </chakra.label>
                          <chakra.label
                            display="block"
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.secondary"
                          >
                            Concentração Resultante da Reconstituição
                            <Input
                              type="text"
                              maxLength={100}
                              value={concentracaoReconstituicao}
                              onChange={(e) => setConcentracaoReconstituicao(e.target.value)}
                              mt="1"
                              w="full"
                              rounded="xl"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              px="3"
                              py="2"
                              h="auto"
                              color="fg.primary"
                            />
                          </chakra.label>
                        </>
                      )}
                    </VStack>
                  )}

                  {viaHabilitaDiluicao && (
                    <VStack
                      as="section"
                      gap="4"
                      align="stretch"
                      rounded="2xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.subtle"
                      p="5"
                    >
                      <chakra.label
                        display="flex"
                        alignItems="center"
                        gap="3"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        cursor="pointer"
                      >
                        <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(permiteDiluicao)} onCheckedChange={(details) => setPermiteDiluicao(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                        Permite diluição
                      </chakra.label>
                      {permiteDiluicao && (
                        <>
                          {erroSolucoes && (
                            <Text role="alert" fontSize="sm" color="red.600">
                              Não foi possível carregar os diluentes.
                            </Text>
                          )}
                          <BuscadorAutocomplete
                            items={solucoes.filter(
                              (item) =>
                                item.produtoId !== produtoAtivo?.id &&
                                !diluentes.some((d) => d.id === item.id)
                            )}
                            placeholder="Buscar diluente"
                            renderItem={(item) => item.nome}
                            onSelect={(id) => {
                              const item = solucoes.find((solucao) => solucao.id === Number(id));
                              if (item) {
                                setDiluentes((lista) =>
                                  lista.some((d) => d.id === item.id) ? lista : [...lista, item]
                                );
                              }
                            }}
                          />
                          <chakra.ul listStyleType="none" m="0" p="0" display="flex" flexDirection="column" gap="2">
                            {diluentes.map((item) => (
                              <chakra.li
                                key={item.id}
                                display="flex"
                                alignItems="center"
                                justifyContent="space-between"
                                gap="3"
                                fontSize="sm"
                                color="fg.primary"
                              >
                                {item.nome}
                                <IconButton
                                  type="button"
                                  onClick={() =>
                                    setDiluentes((lista) => lista.filter((d) => d.id !== item.id))
                                  }
                                  aria-label={`Remover ${item.nome}`}
                                  variant="ghost"
                                  size="sm"
                                  rounded="lg"
                                  color="red.600"
                                  _hover={{ bg: { base: 'red.50', _dark: 'red.950' } }}
                                >
                                  <Icon icon="lucide:trash-2" width={16} height={16} />
                                </IconButton>
                              </chakra.li>
                            ))}
                          </chakra.ul>
                        </>
                      )}
                    </VStack>
                  )}

                  {/* SEÇÃO 2: DOSE MÁXIMA (MG/KG) */}
                  <VStack
                    p="5"
                    rounded="2xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap="4"
                    align="stretch"
                  >
                    <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w="7"
                        h="7"
                        rounded="lg"
                        bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:scale" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          Referência Posológica
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Parâmetro de segurança para alertas de dose máxima
                        </Text>
                      </Box>
                    </HStack>

                    <Box maxW="sm">
                      <chakra.label
                        htmlFor="med-dose-maxima"
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        mb="1.5"
                      >
                        Dose Máxima (mg/kg)
                      </chakra.label>
                      <Input
                        id="med-dose-maxima"
                        type="number"
                        step="0.01"
                        min="0"
                        value={doseMaximaMgKg}
                        onChange={(e) => setDoseMaximaMgKg(e.target.value)}
                        placeholder="Ex.: 15.00"
                        px="3.5"
                        py="2.5"
                        h="auto"
                        fontSize="sm"
                        rounded="xl"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.primary"
                      />
                    </Box>
                  </VStack>
                </VStack>
              ) : aba === 'indicadores' ? (
                <VStack
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  p="5"
                  gap="4"
                  align="stretch"
                >
                  <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w="7"
                      h="7"
                      rounded="lg"
                      bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:shield-check" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Indicadores de Segurança, Dispensação e Prescrição
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Defina os alertas clínicos, regras de farmácia e disponibilidade ambulatorial
                      </Text>
                    </Box>
                  </HStack>

                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap="3">
                    {[
                      {
                        label: 'Alta Vigilância (MPP)',
                        desc: 'Medicamento potencialmente perigoso',
                        checked: isAltaVigilancia,
                        onChange: setIsAltaVigilancia,
                      },
                      {
                        label: 'Dupla Checagem',
                        desc: 'Exige conferência por dois profissionais',
                        checked: isDuplaChecagem,
                        onChange: setIsDuplaChecagem,
                      },
                      {
                        label: 'Permite Prescr. Ambulatorial',
                        desc: 'Disponível na sala de atendimento ambulatorial',
                        checked: permitePrescricaoAmbulatorial,
                        onChange: setPermitePrescricaoAmbulatorial,
                      },
                      {
                        label: 'Padronizado',
                        desc: 'Pertence à padronização da unidade',
                        checked: isPadronizado,
                        onChange: setIsPadronizado,
                      },
                      {
                        label: 'Refrigerado',
                        desc: 'Requer conservação sob refrigeração',
                        checked: isRefrigerado,
                        onChange: setIsRefrigerado,
                      },
                      {
                        label: 'Fotossensibilidade',
                        desc: 'Proteger da luz durante armazenamento/infusão',
                        checked: isFotossensivel,
                        onChange: setIsFotossensivel,
                      },
                      {
                        label: 'Gera Dispensação',
                        desc: 'Gera pedido/dispensação automática na farmácia',
                        checked: geraDispensacao,
                        onChange: setGeraDispensacao,
                      },
                      {
                        label: 'Permite Dose Fracionada',
                        desc: 'Permite fracionamento de dose na dispensação',
                        checked: permiteDoseFracionada,
                        onChange: setPermiteDoseFracionada,
                      },
                      {
                        label: 'Usado como Diluente',
                        desc: 'Pode ser vinculado como diluente/solvente',
                        checked: isDiluente,
                        onChange: setIsDiluente,
                      },
                      {
                        label: 'Solução Base',
                        desc: 'Listado na aba de Soluções da prescrição',
                        checked: isSolucaoBase,
                        onChange: setIsSolucaoBase,
                      },
                    ].map((ind) => (
                      <chakra.label
                        key={ind.label}
                        display="flex"
                        alignItems="flex-start"
                        gap="3"
                        p="3"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor={ind.checked ? 'brand.400' : 'border.subtle'}
                        bg={ind.checked ? { base: 'brand.50/70', _dark: 'brand.950/30' } : 'bg.surface'}
                        cursor="pointer"
                        transition="all 0.15s"
                      >
                        <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(ind.checked)} onCheckedChange={(details) => ind.onChange(Boolean(details.checked))} mt="0.5" flexShrink={0}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                        <Box>
                          <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                            {ind.label}
                          </Text>
                          <Text fontSize="11px" color="fg.muted">
                            {ind.desc}
                          </Text>
                        </Box>
                      </chakra.label>
                    ))}
                  </Grid>
                </VStack>
              ) : aba === 'armazenamento' ? (
                <VStack
                  p="5"
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap="4"
                  align="stretch"
                >
                  <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w="7"
                      h="7"
                      rounded="lg"
                      bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:package" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Armazenamento e Estabilidade
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Parâmetros de validade pós-abertura/reconstituição e conservação
                      </Text>
                    </Box>
                  </HStack>

                  <Box maxW="sm">
                    <chakra.label
                      htmlFor="med-validade-dias"
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb="1.5"
                    >
                      Validade (Dias)
                    </chakra.label>
                    <Input
                      id="med-validade-dias"
                      type="number"
                      min="0"
                      step="1"
                      value={validadeDias}
                      onChange={(e) => setValidadeDias(e.target.value)}
                      placeholder="Ex.: 30"
                      px="3.5"
                      py="2.5"
                      h="auto"
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                    />
                  </Box>

                  <Box>
                    <chakra.label
                      htmlFor="med-condicoes-armazenamento"
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb="1.5"
                    >
                      Condições de Armazenamento
                    </chakra.label>
                    <Textarea
                      id="med-condicoes-armazenamento"
                      value={condicoesArmazenamento}
                      onChange={(e) => setCondicoesArmazenamento(e.target.value)}
                      rows={4}
                      placeholder="Ex.: Conservar entre 2°C e 8°C, protegido da luz e umidade..."
                      {...textareaBaseProps}
                    />
                  </Box>
                </VStack>
              ) : aba === 'clinico' ? (
                <VStack
                  p="5"
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap="4"
                  align="stretch"
                >
                  <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w="7"
                      h="7"
                      rounded="lg"
                      bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:stethoscope" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Avisos Clínicos
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Alertas importantes para exibição durante a prescrição médica
                      </Text>
                    </Box>
                  </HStack>

                  <Box>
                    <chakra.label
                      htmlFor="med-avisos-clinicos"
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb="1.5"
                    >
                      Avisos
                    </chakra.label>
                    <Textarea
                      id="med-avisos-clinicos"
                      value={avisosClinicos}
                      onChange={(e) => setAvisosClinicos(e.target.value)}
                      rows={5}
                      placeholder="Ex.: Monitorar função renal; não administrar em bolus rápido..."
                      {...textareaBaseProps}
                    />
                  </Box>
                </VStack>
              ) : (
                <VStack
                  p="5"
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap="4"
                  align="stretch"
                >
                  <HStack gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w="7"
                      h="7"
                      rounded="lg"
                      bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon
                        icon={ABAS.find((a) => a.valor === aba)?.icone || 'lucide:file-text'}
                        width={16}
                        height={16}
                      />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Observações — {ABAS.find((a) => a.valor === aba)?.rotulo}
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Anotações técnicas e parâmetros complementares desta seção
                      </Text>
                    </Box>
                  </HStack>

                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb="1.5"
                    >
                      Observações
                    </chakra.label>
                    <Textarea
                      value={detalhes[aba as keyof DetalhesAbas]}
                      onChange={(e) => setDetalhes({ ...detalhes, [aba]: e.target.value })}
                      rows={8}
                      placeholder="Observações desta seção..."
                      {...textareaBaseProps}
                    />
                    <Text mt="2" fontSize="xs" color="fg.muted">
                      Campos detalhados adicionais serão incrementados futuramente.
                    </Text>
                  </Box>
                </VStack>
              )}
            </chakra.form>
          </VStack>
        </Box>

        {/* RODAPÉ COM NAVEGAÇÃO ENTRE ETAPAS + SALVAR */}
        <Flex
          px="6"
          py="4"
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
          gap="3"
          flexShrink={0}
        >
          <HStack gap="2">
            {indiceAba > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                h="38px"
                px="3.5"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={voltarAba}
              >
                <Icon icon="lucide:arrow-left" width={14} height={14} />
                Anterior
              </Button>
            ) : (
              <Button
                type="button"
                onClick={onClose}
                variant="ghost"
                size="sm"
                h="38px"
                px="3.5"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.muted"
                cursor="pointer"
              >
                Cancelar
              </Button>
            )}
          </HStack>

          <HStack gap="2">
            {indiceAba < ABAS.length - 1 && (
              <Button
                type="button"
                variant="subtle"
                colorPalette="brand"
                size="sm"
                h="38px"
                px="4"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={avancarAba}
              >
                Próximo
                <Icon icon="lucide:arrow-right" width={14} height={14} />
              </Button>
            )}

            <Button
              type="submit"
              form="medicamento-form"
              disabled={loading}
              size="sm"
              h="38px"
              px="5"
              colorPalette="brand"
              bg="brand.600"
              color="white"
              _hover={{ bg: 'brand.700' }}
              rounded="xl"
              fontWeight="semibold"
              fontSize="xs"
              shadow="xs"
              cursor="pointer"
            >
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={15} height={15} />
              )}
              {medicamentoExistente ? 'Salvar Alterações' : 'Criar Medicamento'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
