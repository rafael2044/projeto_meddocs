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
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { medicamentoService } from '@/services/medicamentoService';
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
  w: 'full',
  pl: '10',
  pr: '3.5',
  py: '2.5',
  h: 'auto',
  fontSize: 'sm',
  rounded: 'xl',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  color: 'fg.primary',
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px var(--chakra-colors-blue-500)',
  },
} as const;

const textareaBaseProps = {
  w: 'full',
  px: '3.5',
  py: '2.5',
  fontSize: 'sm',
  rounded: 'xl',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  color: 'fg.primary',
  resize: 'none' as const,
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px var(--chakra-colors-blue-500)',
  },
};

export function MedicamentoFormModal({
  isOpen,
  onClose,
  onSuccess,
  produto,
}: MedicamentoFormModalProps) {
  const [aba, setAba] = useState<AbaMedicamento>('basico');
  const [medicamentoExistente, setMedicamentoExistente] = useState<Medicamento | null>(null);
  const [formData, setFormData] = useState<MedicamentoFormData>(estadoInicial);
  const [detalhes, setDetalhes] = useState<DetalhesAbas>(estadoInicialDetalhes);
  const [principiosIds, setPrincipiosIds] = useState<number[]>([]);
  const [principios, setPrincipios] = useState<PrincipioAtivo[]>([]);
  const [grupos, setGrupos] = useState<GrupoFarmacologico[]>([]);
  const [novoPrincipio, setNovoPrincipio] = useState('');
  const [criandoPrincipio, setCriandoPrincipio] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [formas, setFormas] = useState<FormaFarmaceutica[]>([]);
  const [exigeReconstituicao, setExigeReconstituicao] = useState(false);
  const [volumeReconstituicao, setVolumeReconstituicao] = useState('');
  const [concentracaoReconstituicao, setConcentracaoReconstituicao] = useState('');
  const [solvente, setSolvente] = useState<{ id: number; nome: string }>();
  const [solventes, setSolventes] = useState<{ id: number; nome: string }[]>([]);
  const [erroSolventes, setErroSolventes] = useState(false);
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
              .filter((item) => item.produto_id !== produto?.id)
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
  }, [isOpen, formaPermiteReconstituicao, exigeReconstituicao, produto?.id]);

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
    if (isOpen && produto) {
      setAba('basico');
      setMedicamentoExistente(null);
      setFormData(estadoInicial);
      setDetalhes(estadoInicialDetalhes);
      setPrincipiosIds([]);
      setPermiteDiluicao(false);
      setIsDiluente(false);
      setIsSolucaoBase(false);
      setExigeReconstituicao(false);
      setVolumeReconstituicao('');
      setConcentracaoReconstituicao('');
      setSolvente(undefined);
      setDiluentes([]);
      setDosagensSelecionadas([]);
      setViasSelecionadas([]);
      setNovoPrincipio('');
      setErro('');
      carregarDados();
    }
  }, [isOpen, produto]);

  if (!isOpen || !produto) return null;

  async function carregarDados() {
    if (!produto) return;
    try {
      const [
        resPrincipios,
        resGrupos,
        resMedicamentos,
        resTiposDosagem,
        resVias,
        formasCarregadas,
      ] = await Promise.all([
        principioAtivoService.listar(),
        grupoFarmacologicoService.listar(0, 500),
        medicamentoService.listar(0, 1, produto.id),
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
      ]);
      setFormas(formasCarregadas);
      setPrincipios(resPrincipios);
      setGrupos(resGrupos.dados || resGrupos);
      setTiposDosagem(resTiposDosagem.dados || resTiposDosagem);
      setViasAdministracao(resVias.dados || resVias);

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

  const criarPrincipio = async () => {
    const nome = novoPrincipio.trim();
    if (!nome) return;
    setCriandoPrincipio(true);
    try {
      const criado = await principioAtivoService.criar({ nome });
      setPrincipios((atuais) => [...atuais, criado]);
      setPrincipiosIds((atuais) => [...atuais, criado.id]);
      setNovoPrincipio('');
      toast.success('Princípio ativo cadastrado!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao cadastrar o princípio ativo.'));
    } finally {
      setCriandoPrincipio(false);
    }
  };

  const adicionarDosagem = () =>
    setDosagensSelecionadas([
      ...dosagensSelecionadas,
      { tipo_dosagem_id: 0, fator_conversao: 1 },
    ]);
  const removerDosagem = (idx: number) =>
    setDosagensSelecionadas(dosagensSelecionadas.filter((_, i) => i !== idx));
  const atualizarDosagem = (
    idx: number,
    campo: keyof MedicamentoDosagemCreate,
    valor: any
  ) => {
    const novas = [...dosagensSelecionadas];
    novas[idx] = { ...novas[idx], [campo]: valor };
    setDosagensSelecionadas(novas);
  };

  const adicionarVia = () =>
    setViasSelecionadas([...viasSelecionadas, { via_administracao_id: 0 }]);
  const removerVia = (idx: number) =>
    setViasSelecionadas(viasSelecionadas.filter((_, i) => i !== idx));
  const atualizarVia = (idx: number, valor: number) => {
    const novas = [...viasSelecionadas];
    novas[idx] = { via_administracao_id: valor };
    setViasSelecionadas(novas);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    if (!produto) return;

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
        detalhes_json: {
          formulacao: detalhes.formulacao,
          indicadores: detalhes.indicadores,
          tempo: detalhes.tempo,
          referenciais: detalhes.referenciais,
          armazenamento: detalhes.armazenamento,
          clinico: detalhes.clinico,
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
          .map((d) => ({ ...d, fator_conversao: Number(d.fator_conversao) })),
        vias_administracao: viasSelecionadas.filter((v) => v.via_administracao_id > 0),
      };

      if (medicamentoExistente) {
        await medicamentoService.update(medicamentoExistente.id, payload);
        toast.success('Medicamento atualizado!');
      } else {
        await medicamentoService.criar({ produto_id: produto.id, ...payload });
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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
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
        maxH="92vh"
      >
        {/* CABEÇALHO DO MODAL */}
        <Flex
          px="6"
          py="4"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap="3.5">
            <Flex
              w="11"
              h="11"
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:pill" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap="2">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {medicamentoExistente ? 'Editar Medicamento' : 'Novo Medicamento'}
                </Heading>
                <Badge
                  display={{ base: 'none', sm: 'inline-flex' }}
                  alignItems="center"
                  px="2"
                  py="0.5"
                  rounded="md"
                  fontSize="11px"
                  fontWeight="semibold"
                  bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                >
                  ID #{produto.id}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                {produto.nome}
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
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* ABAS DE NAVEGAÇÃO */}
        <Flex
          px="6"
          py="3"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          wrap="wrap"
          gap="1.5"
          flexShrink={0}
        >
          {ABAS.map((opcao) => {
            const ativo = aba === opcao.valor;
            return (
              <Button
                key={opcao.valor}
                type="button"
                onClick={() => setAba(opcao.valor)}
                size="xs"
                gap="1.5"
                rounded="xl"
                px="3.5"
                py="2"
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                bg={ativo ? 'blue.600' : 'bg.surface'}
                color={ativo ? 'white' : 'fg.secondary'}
                borderWidth={ativo ? '0px' : '1px'}
                borderColor="border.subtle"
                shadow={ativo ? 'md' : 'none'}
                _hover={
                  ativo
                    ? { bg: 'blue.700' }
                    : {
                        borderColor: { base: 'blue.300', _dark: 'blue.700' },
                        color: { base: 'blue.600', _dark: 'blue.400' },
                      }
                }
              >
                <Icon icon={opcao.icone} width={14} height={14} />
                <span>{opcao.rotulo}</span>
              </Button>
            );
          })}
        </Flex>

        {/* CORPO DO FORMULÁRIO */}
        <Box p="6" overflowY="auto" flex="1">
          <VStack gap="6" align="stretch">
            {erro && (
              <Flex
                p="3.5"
                bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                align="center"
                gap="2.5"
              >
                <Box as="span" color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <span>{erro}</span>
              </Flex>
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
                        bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                          Material (Estoque)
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
                          bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                            Selecione ou adicione os princípios ativos presentes na composição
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
                        bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                      >
                        {principiosIds.length} selecionado(s)
                      </Badge>
                    </Flex>

                    <Flex wrap="wrap" gap="1.5">
                      {principios.map((principio) => {
                        const selecionado = principiosIds.includes(principio.id);
                        return (
                          <Button
                            key={principio.id}
                            type="button"
                            onClick={() => alternarPrincipio(principio.id)}
                            size="xs"
                            px="3"
                            py="1.5"
                            h="auto"
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                            borderWidth="1px"
                            bg={selecionado ? 'blue.600' : 'bg.surface'}
                            color={selecionado ? 'white' : 'fg.secondary'}
                            borderColor={selecionado ? 'blue.600' : 'border.subtle'}
                            shadow={selecionado ? 'sm' : 'none'}
                            _hover={
                              selecionado
                                ? { bg: 'blue.700' }
                                : { borderColor: { base: 'blue.300', _dark: 'blue.700' } }
                            }
                          >
                            {principio.nome}
                          </Button>
                        );
                      })}
                      {principios.length === 0 && (
                        <Text as="span" fontSize="xs" color="fg.muted" fontStyle="italic">
                          Nenhum princípio ativo cadastrado.
                        </Text>
                      )}
                    </Flex>

                    <HStack gap="2" pt="1">
                      <Box position="relative" flex="1">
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
                          <Icon icon="lucide:flask-conical" width={16} height={16} />
                        </Box>
                        <Input
                          type="text"
                          value={novoPrincipio}
                          onChange={(e) => setNovoPrincipio(e.target.value)}
                          placeholder="Cadastrar novo princípio ativo..."
                          {...inputBaseProps}
                        />
                      </Box>
                      <Button
                        type="button"
                        onClick={criarPrincipio}
                        disabled={criandoPrincipio || !novoPrincipio.trim()}
                        px="4"
                        py="2.5"
                        h="auto"
                        bg="blue.600"
                        color="white"
                        _hover={{ bg: 'blue.700' }}
                        rounded="xl"
                        fontWeight="semibold"
                        fontSize="xs"
                        shadow="md"
                        gap="1.5"
                        flexShrink={0}
                      >
                        {criandoPrincipio ? (
                          <Spinner size="xs" color="white" />
                        ) : (
                          <Icon icon="lucide:plus" width={16} height={16} />
                        )}
                        <span>Adicionar</span>
                      </Button>
                    </HStack>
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
                        bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                          <NativeSelect.Root size="sm">
                            <NativeSelect.Field
                              value={formData.grupo_terapeutico_id}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  grupo_terapeutico_id: e.target.value,
                                })
                              }
                              pl="10"
                              pr="8"
                              h="10"
                              fontSize="sm"
                              rounded="xl"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              color="fg.primary"
                            >
                              <option value="">Selecione...</option>
                              {grupos.map((grupo) => (
                                <option key={grupo.id} value={grupo.id}>
                                  {grupo.nome}
                                </option>
                              ))}
                            </NativeSelect.Field>
                            <NativeSelect.Indicator />
                          </NativeSelect.Root>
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
                          <NativeSelect.Root size="sm">
                            <NativeSelect.Field
                              value={formData.tipo_apresentacao}
                              onChange={(e) =>
                                setFormData({ ...formData, tipo_apresentacao: e.target.value })
                              }
                              pl="10"
                              pr="8"
                              h="10"
                              fontSize="sm"
                              rounded="xl"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              color="fg.primary"
                            >
                              <option value="">Selecione...</option>
                              {TIPOS_APRESENTACAO.map((tipo) => (
                                <option key={tipo} value={tipo}>
                                  {tipo}
                                </option>
                              ))}
                            </NativeSelect.Field>
                            <NativeSelect.Indicator />
                          </NativeSelect.Root>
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
                        bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                          <NativeSelect.Root size="sm">
                            <NativeSelect.Field
                              value={formData.forma_farmaceutica_id}
                              onChange={(e) => {
                                const id = e.target.value;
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
                              }}
                              pl="10"
                              pr="8"
                              h="10"
                              fontSize="sm"
                              rounded="xl"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              color="fg.primary"
                            >
                              <option value="">Selecione</option>
                              {formas
                                .filter(
                                  (forma) =>
                                    forma.ativo ||
                                    forma.id === Number(formData.forma_farmaceutica_id)
                                )
                                .map((forma) => (
                                  <option key={forma.id} value={forma.id}>
                                    {forma.nome}
                                    {forma.ativo ? '' : ' (inativa)'}
                                  </option>
                                ))}
                            </NativeSelect.Field>
                            <NativeSelect.Indicator />
                          </NativeSelect.Root>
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
                          bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                      <Button
                        type="button"
                        onClick={adicionarDosagem}
                        size="xs"
                        gap="1.5"
                        px="3"
                        py="1.5"
                        h="auto"
                        bg="blue.600"
                        color="white"
                        _hover={{ bg: 'blue.700' }}
                        rounded="xl"
                        fontWeight="semibold"
                        fontSize="xs"
                        shadow="sm"
                      >
                        <Icon icon="lucide:plus" width={14} height={14} />
                        <span>Adicionar Dosagem</span>
                      </Button>
                    </Flex>

                    {dosagensSelecionadas.length === 0 ? (
                      <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                        Nenhuma dosagem adicional configurada.
                      </Text>
                    ) : (
                      <VStack gap="2" align="stretch">
                        {dosagensSelecionadas.map((dosagem, idx) => (
                          <HStack
                            key={idx}
                            gap="2"
                            p="2.5"
                            bg="bg.surface"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            rounded="xl"
                          >
                            <Box flex="1">
                              <NativeSelect.Root size="sm">
                                <NativeSelect.Field
                                  value={dosagem.tipo_dosagem_id}
                                  onChange={(e) =>
                                    atualizarDosagem(idx, 'tipo_dosagem_id', Number(e.target.value))
                                  }
                                  rounded="lg"
                                  borderColor="border.subtle"
                                  bg="bg.subtle"
                                  fontSize="xs"
                                  fontWeight="medium"
                                  color="fg.primary"
                                >
                                  <option value={0}>Selecione o Tipo de Dosagem...</option>
                                  {tiposDosagem.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.nome}
                                    </option>
                                  ))}
                                </NativeSelect.Field>
                                <NativeSelect.Indicator />
                              </NativeSelect.Root>
                            </Box>
                            <Box w="28">
                              <Input
                                type="number"
                                min="0.0001"
                                step="any"
                                value={dosagem.fator_conversao}
                                onChange={(e) =>
                                  atualizarDosagem(idx, 'fator_conversao', e.target.value)
                                }
                                size="sm"
                                rounded="lg"
                                borderColor="border.subtle"
                                bg="bg.subtle"
                                fontSize="xs"
                                fontWeight="medium"
                                color="fg.primary"
                              />
                            </Box>
                            <IconButton
                              type="button"
                              onClick={() => removerDosagem(idx)}
                              aria-label="Remover dosagem"
                              title="Remover dosagem"
                              variant="ghost"
                              size="sm"
                              color="fg.muted"
                              rounded="lg"
                              _hover={{
                                color: 'red.600',
                                bg: { base: 'red.50', _dark: 'red.900/20' },
                              }}
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
                            </IconButton>
                          </HStack>
                        ))}
                      </VStack>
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
                          bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                      <Button
                        type="button"
                        onClick={adicionarVia}
                        size="xs"
                        gap="1.5"
                        px="3"
                        py="1.5"
                        h="auto"
                        bg="blue.600"
                        color="white"
                        _hover={{ bg: 'blue.700' }}
                        rounded="xl"
                        fontWeight="semibold"
                        fontSize="xs"
                        shadow="sm"
                      >
                        <Icon icon="lucide:plus" width={14} height={14} />
                        <span>Adicionar Via</span>
                      </Button>
                    </Flex>

                    {viasSelecionadas.length === 0 ? (
                      <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                        Nenhuma via de administração configurada.
                      </Text>
                    ) : (
                      <VStack gap="2" align="stretch">
                        {viasSelecionadas.map((via, idx) => (
                          <HStack
                            key={idx}
                            gap="2"
                            p="2.5"
                            bg="bg.surface"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            rounded="xl"
                          >
                            <Box flex="1">
                              <NativeSelect.Root size="sm">
                                <NativeSelect.Field
                                  value={via.via_administracao_id}
                                  onChange={(e) => atualizarVia(idx, Number(e.target.value))}
                                  rounded="lg"
                                  borderColor="border.subtle"
                                  bg="bg.subtle"
                                  fontSize="xs"
                                  fontWeight="medium"
                                  color="fg.primary"
                                >
                                  <option value={0}>Selecione a Via de Administração...</option>
                                  {viasAdministracao.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.nome}
                                    </option>
                                  ))}
                                </NativeSelect.Field>
                                <NativeSelect.Indicator />
                              </NativeSelect.Root>
                            </Box>
                            <IconButton
                              type="button"
                              onClick={() => removerVia(idx)}
                              aria-label="Remover via"
                              title="Remover via"
                              variant="ghost"
                              size="sm"
                              color="fg.muted"
                              rounded="lg"
                              _hover={{
                                color: 'red.600',
                                bg: { base: 'red.50', _dark: 'red.900/20' },
                              }}
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
                            </IconButton>
                          </HStack>
                        ))}
                      </VStack>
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
                        <chakra.input
                          type="checkbox"
                          role="switch"
                          checked={exigeReconstituicao}
                          onChange={(e) => setExigeReconstituicao(e.target.checked)}
                          h="4"
                          w="4"
                          accentColor="blue.600"
                        />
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
                              color={{ base: 'blue.700', _dark: 'blue.400' }}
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
                        <chakra.input
                          type="checkbox"
                          role="switch"
                          checked={permiteDiluicao}
                          onChange={(e) => setPermiteDiluicao(e.target.checked)}
                          h="4"
                          w="4"
                          accentColor="blue.600"
                        />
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
                                item.produtoId !== produto?.id &&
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
                </VStack>
              ) : aba === 'indicadores' ? (
                <VStack
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  p="5"
                  gap="3"
                  align="stretch"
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
                    <chakra.input
                      type="checkbox"
                      checked={isDiluente}
                      onChange={(e) => setIsDiluente(e.target.checked)}
                      h="4"
                      w="4"
                      accentColor="blue.600"
                    />
                    Usado como Diluente
                  </chakra.label>
                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap="3"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    cursor="pointer"
                  >
                    <chakra.input
                      type="checkbox"
                      checked={isSolucaoBase}
                      onChange={(e) => setIsSolucaoBase(e.target.checked)}
                      h="4"
                      w="4"
                      accentColor="blue.600"
                    />
                    Solução Base
                  </chakra.label>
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
                      bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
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

        {/* RODAPÉ DO MODAL */}
        <Flex
          px="6"
          py="4"
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap="3"
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={onClose}
            variant="ghost"
            px="4"
            py="2.5"
            h="auto"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="medicamento-form"
            disabled={loading}
            px="6"
            py="2.5"
            h="auto"
            bg="blue.600"
            color="white"
            _hover={{ bg: 'blue.700' }}
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="md"
            gap="2"
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            <span>{medicamentoExistente ? 'Salvar Alterações' : 'Criar Medicamento'}</span>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
