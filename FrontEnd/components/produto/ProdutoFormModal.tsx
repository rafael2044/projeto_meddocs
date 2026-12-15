'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { ProtectedModal } from '@/components/ProtectedModal';
import { Can } from '@/components/Can';

import { produtoService } from '@/services/produtoService';
import { estoqueService } from '@/services/estoqueService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { unidadeMedidaService } from '@/services/unidadeMedidaService';
import { AlmoxarifadoFormModal } from '@/components/almoxarifado/AlmoxarifadoFormModal';

import { Produto, ProdutoCreate, ProdutoUpdate, Estoque } from '@/types/estoque/estoque';
import { CategoriaProduto, ModalidadeCadastro } from '@/types/estoque/categoriaProduto';
import { UnidadeMedida } from '@/types/estoque/unidadeMedida';
import { resolverControlesCategoria } from '@/utils/categoriaRules';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface ProdutoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  produtoParaEditar: Produto | null;
}

type AbaProduto = 'identificacao' | 'medidas' | 'gestao';

export function ProdutoFormModal({
  isOpen,
  onClose,
  onSuccess,
  produtoParaEditar,
}: ProdutoFormModalProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaProduto>('identificacao');
  const [nome, setNome] = useState('');
  const [unidadeId, setUnidadeId] = useState<string>('');
  const [valorUnitario, setValorUnitario] = useState<number | string>('');
  const [estoquePadraoId, setEstoquePadraoId] = useState<string>('');

  // Classificação hierárquica (categorias_produto)
  const [categoriaId, setCategoriaId] = useState<string>('');
  const [subcategoriaId, setSubcategoriaId] = useState<string>('');
  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);

  // Identificação complementar
  const [codigoProcedimentoSus, setCodigoProcedimentoSus] = useState('');
  const [isAltoCusto, setIsAltoCusto] = useState(false);
  const [gerenciadoPor, setGerenciadoPor] = useState<ModalidadeCadastro | null>(null);

  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [unidadesMedida, setUnidadesMedida] = useState<UnidadeMedida[]>([]);

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingApoio, setLoadingApoio] = useState(false);
  const [erro, setErro] = useState('');

  // Controle dos modais de cadastro rápido
  const [isEstoqueModalOpen, setIsEstoqueModalOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAbaAtiva('identificacao');
      carregarListasApoio();
      if (produtoParaEditar) {
        setNome(produtoParaEditar.nome);
        setUnidadeId(produtoParaEditar.unidade?.id ? String(produtoParaEditar.unidade.id) : '');
        setValorUnitario(produtoParaEditar.valor_unitario ? Number(produtoParaEditar.valor_unitario) : '');
        setEstoquePadraoId(
          produtoParaEditar.estoque_padrao_id ? String(produtoParaEditar.estoque_padrao_id) : '',
        );

        const categoriaProduto = produtoParaEditar.categoria;
        if (categoriaProduto) {
          if (categoriaProduto.categoria_pai_id) {
            setCategoriaId(String(categoriaProduto.categoria_pai_id));
            setSubcategoriaId(String(categoriaProduto.id));
          } else {
            setCategoriaId(String(categoriaProduto.id));
            setSubcategoriaId('');
          }
        } else {
          setCategoriaId(produtoParaEditar.categoria_id ? String(produtoParaEditar.categoria_id) : '');
          setSubcategoriaId('');
        }

        setCodigoProcedimentoSus(produtoParaEditar.codigo_procedimento_sus || '');
        setIsAltoCusto(produtoParaEditar.is_alto_custo || false);
        setGerenciadoPor(produtoParaEditar.gerenciado_por || null);
      } else {
        resetarFormulario();
      }
    } else {
      resetarFormulario();
    }
  }, [isOpen, produtoParaEditar]);

  async function carregarListasApoio() {
    try {
      setLoadingApoio(true);
      const [resEstoques, resCategorias, resUnidades] = await Promise.all([
        estoqueService.lists(0, 100, undefined, true),
        categoriaProdutoService.listar(),
        unidadeMedidaService.listar(undefined, undefined, true),
      ]);

      setEstoques(resEstoques.dados || resEstoques);
      setCategorias(resCategorias || []);
      setUnidadesMedida(resUnidades || []);
    } catch (error) {
      console.error('Erro ao carregar listas de apoio', error);
    } finally {
      setLoadingApoio(false);
    }
  }

  const resetarFormulario = () => {
    setNome('');
    setUnidadeId('');
    setValorUnitario('');
    setEstoquePadraoId('');
    setCategoriaId('');
    setSubcategoriaId('');
    setCodigoProcedimentoSus('');
    setIsAltoCusto(false);
    setGerenciadoPor(null);
    setErro('');
    setAbaAtiva('identificacao');
  };

  const categoriasRaiz = useMemo(() => categorias.filter((c) => !c.categoria_pai_id), [categorias]);
  const subcategorias = useMemo(
    () => (categoriaId ? categorias.filter((c) => c.categoria_pai_id === Number(categoriaId)) : []),
    [categorias, categoriaId],
  );

  const categoriasCollection = useMemo(
    () =>
      createListCollection({
        items: categoriasRaiz.map((cat) => ({ value: String(cat.id), label: String(cat.nome) })),
      }),
    [categoriasRaiz],
  );

  const subcategoriasCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Sem subcategoria' },
          ...subcategorias.map((cat) => ({ value: String(cat.id), label: String(cat.nome) })),
        ],
      }),
    [subcategorias],
  );

  const estoquesCollection = useMemo(
    () =>
      createListCollection({
        items: estoques.map((est) => ({ value: String(est.id), label: String(est.nome) })),
      }),
    [estoques],
  );

  const unidadesCollection = useMemo(
    () =>
      createListCollection({
        items: unidadesMedida.map((u) => ({ value: String(u.id), label: `${u.nome} (${u.sigla})` })),
      }),
    [unidadesMedida],
  );

  const controlesHerdados = useMemo(() => {
    const efetivaId = subcategoriaId || categoriaId;
    if (!efetivaId) return null;
    return resolverControlesCategoria(
      categorias.find((c) => c.id === Number(efetivaId)),
      categorias,
    );
  }, [categorias, categoriaId, subcategoriaId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (nome.trim().length < 2 || nome.trim().length > 255) {
      setAbaAtiva('identificacao');
      setErro('O nome deve ter entre 2 e 255 caracteres.');
      return;
    }
    if (!categoriaId) {
      setAbaAtiva('identificacao');
      setErro('Selecione uma categoria válida.');
      return;
    }
    if (!estoquePadraoId) {
      setAbaAtiva('identificacao');
      setErro('Selecione um almoxarifado padrão válido.');
      return;
    }
    if (!unidadeId) {
      setAbaAtiva('medidas');
      setErro('Selecione uma unidade de medida.');
      return;
    }
    if (valorUnitario === '' || Number(valorUnitario) < 0) {
      setAbaAtiva('medidas');
      setErro('Informe um valor unitário válido (não negativo).');
      return;
    }

    setErro('');
    setLoadingForm(true);

    try {
      const payload = {
        nome: nome.trim().toUpperCase(),
        unidade_id: Number(unidadeId),
        valor_unitario: valorUnitario ? Number(valorUnitario) : 0,
        categoria_id: Number(subcategoriaId || categoriaId),
        codigo_procedimento_sus: codigoProcedimentoSus.trim() || undefined,
        is_alto_custo: isAltoCusto,
        gerenciado_por: gerenciadoPor || null,
        estoque_padrao_id: Number(estoquePadraoId),
      };

      if (produtoParaEditar) {
        await produtoService.update(produtoParaEditar.id, payload as ProdutoUpdate);
        toast.success('Produto atualizado com sucesso.');
        onSuccess();
        onClose();
      } else {
        await produtoService.create(payload as ProdutoCreate);
        toast.success('Produto cadastrado com sucesso.');
        onSuccess();
        resetarFormulario();
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const mensagemAPI = axiosError.response?.data?.detail || 'Erro ao salvar o produto.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  if (!isOpen) return null;

  const identificacaoCompleta = nome.trim().length >= 2 && Boolean(categoriaId) && Boolean(estoquePadraoId);
  const medidasCompletas = Boolean(unidadeId) && valorUnitario !== '' && Number(valorUnitario) >= 0;
  const gestaoPreenchida = Boolean(gerenciadoPor);

  const abas: { id: AbaProduto; numero: string; titulo: string; completo: boolean; opcional?: boolean }[] = [
    { id: 'identificacao', numero: '01', titulo: 'IDENTIFICAÇÃO', completo: identificacaoCompleta },
    { id: 'medidas', numero: '02', titulo: 'MEDIDAS & CUSTO', completo: medidasCompletas },
    { id: 'gestao', numero: '03', titulo: 'GESTÃO ESPECIALIZADA', completo: gestaoPreenchida, opcional: true },
  ];

  const avancarAba = () => {
    setErro('');
    if (abaAtiva === 'identificacao') setAbaAtiva('medidas');
    else if (abaAtiva === 'medidas') setAbaAtiva('gestao');
  };

  const voltarAba = () => {
    setErro('');
    if (abaAtiva === 'gestao') setAbaAtiva('medidas');
    else if (abaAtiva === 'medidas') setAbaAtiva('identificacao');
  };

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  const inputStyles = {
    h: '38px',
    w: 'full',
    pl: 9,
    pr: 3,
    fontSize: 'sm',
    rounded: 'sm' as const,
    borderWidth: '1px',
    borderColor: swissBorder,
    bg: swissSurface,
    color: swissFgPrimary,
    _placeholder: { color: swissFgMuted },
    _focus: { borderColor: swissBorderStrong, boxShadow: 'none' },
  };

  const labelStyles = {
    display: 'block' as const,
    fontSize: '10px',
    fontFamily: 'mono',
    fontWeight: '700',
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    color: swissFgMuted,
    mb: 1.5,
  };

  return (
    <>
      <ProtectedModal onClose={onClose} permissions={['produto:criar', 'produto:atualizar']} matchAll={false}>
        <Flex
          position="fixed"
          inset="0"
          zIndex={100}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          p={4}
        >
          <Flex
            bg={swissSurface}
            borderWidth="1px"
            borderColor={swissBorder}
            borderTopWidth="2.5px"
            borderTopColor={swissAccent}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="2xl"
            direction="column"
            overflow="hidden"
            maxH="90vh"
            style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
          >
            {/* Cabeçalho Editorial */}
            <Flex
              px={6}
              py={4.5}
              borderBottomWidth="1px"
              borderColor={swissBorder}
              justify="space-between"
              align="flex-start"
              gap={4}
              flexShrink={0}
            >
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={swissAccent}
                  mb={1}
                >
                  CATÁLOGO DE ESTOQUE • MEDDOCS
                </Text>
                <Heading
                  as="h2"
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  color={swissFgPrimary}
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  {produtoParaEditar ? 'Editar Produto' : 'Novo Produto'}
                </Heading>
                <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                  Classificação, unidade de medida, custo e vínculo de almoxarifado
                </Text>
              </Box>

              <IconButton
                type="button"
                aria-label="Fechar modal"
                variant="ghost"
                size="xs"
                h="30px"
                w="30px"
                rounded="sm"
                onClick={onClose}
                color={swissFgMuted}
                cursor="pointer"
                _hover={{ color: swissFgPrimary, bg: swissSubtle }}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </Flex>

            {/* Abas Editoriais */}
            <HStack gap={5} px={6} borderBottomWidth="1px" borderColor={swissBorder} bg={swissSubtle} flexShrink={0}>
              {abas.map((aba) => {
                const ativa = abaAtiva === aba.id;
                return (
                  <chakra.button
                    key={aba.id}
                    type="button"
                    onClick={() => {
                      setErro('');
                      setAbaAtiva(aba.id);
                    }}
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    py={2.5}
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    color={ativa ? swissAccent : swissFgMuted}
                    borderBottomWidth="2px"
                    borderColor={ativa ? swissAccent : 'transparent'}
                    mb="-1px"
                    bg="transparent"
                    cursor="pointer"
                    transition="color 0.15s ease"
                    _hover={{ color: ativa ? swissAccent : swissFgPrimary }}
                  >
                    {aba.numero} / {aba.titulo}
                    {aba.completo && (
                      <Box
                        as="span"
                        w={1.5}
                        h={1.5}
                        rounded="full"
                        bg={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        display="inline-block"
                      />
                    )}
                  </chakra.button>
                );
              })}
            </HStack>

            {/* Corpo rolável */}
            <Box flex={1} overflowY="auto" p={6} color={swissFgPrimary} className="custom-scrollbar">
              <Stack gap={4}>
                {erro && (
                  <HStack
                    role="alert"
                    px={3.5}
                    py={2.5}
                    bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                    rounded="sm"
                    fontSize="xs"
                    gap={2.5}
                  >
                    <Box flexShrink={0} display="inline-flex">
                      <Icon icon="lucide:alert-circle" width={15} height={15} />
                    </Box>
                    <Text as="span" fontWeight="medium">{erro}</Text>
                  </HStack>
                )}

                <chakra.form id="produto-form" onSubmit={handleSubmit} noValidate>
                  {/* ETAPA 1: IDENTIFICAÇÃO & CLASSIFICAÇÃO */}
                  {abaAtiva === 'identificacao' && (
                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                      <GridItem colSpan={{ base: 1, sm: 12 }}>
                        <chakra.label htmlFor="prod-nome" {...labelStyles}>
                          Nome do Item / Produto <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                            <Icon icon="lucide:package" width={15} height={15} />
                          </Box>
                          <Input
                            id="prod-nome"
                            type="text"
                            value={nome}
                            onChange={(e) => setNome(e.target.value.toUpperCase())}
                            placeholder="EX: SERINGA 5ML, DIPIRONA 500MG..."
                            autoFocus
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <chakra.label htmlFor="prod-categoria" {...labelStyles}>
                          Categoria <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Select.Root
                          collection={categoriasCollection}
                          value={categoriaId ? [categoriaId] : []}
                          onValueChange={(details) => {
                            setCategoriaId(details.value[0] ?? '');
                            setSubcategoriaId('');
                          }}
                          disabled={loadingApoio}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="prod-categoria" />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} cursor="pointer">
                              <Select.ValueText placeholder="Selecione a categoria..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {categoriasCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={swissAccent} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <chakra.label htmlFor="prod-subcategoria" {...labelStyles}>
                          Subcategoria
                        </chakra.label>
                        <Select.Root
                          collection={subcategoriasCollection}
                          value={[subcategoriaId]}
                          onValueChange={(details) => setSubcategoriaId(details.value[0] ?? '')}
                          disabled={!categoriaId || subcategorias.length === 0}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="prod-subcategoria" />
                          <Select.Control>
                            <Select.Trigger h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} cursor="pointer">
                              <Select.ValueText placeholder="Sem subcategoria" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {subcategoriasCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={swissAccent} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </GridItem>

                      {controlesHerdados &&
                        (controlesHerdados.is_antimicrobiano ||
                          controlesHerdados.is_psicotropico ||
                          controlesHerdados.rastreia_lote_validade) && (
                          <GridItem colSpan={{ base: 1, sm: 12 }}>
                            <Flex
                              align="center"
                              justify="space-between"
                              flexWrap="wrap"
                              gap={2}
                              px={3.5}
                              py={2.5}
                              rounded="sm"
                              bg={swissSubtle}
                              borderWidth="1px"
                              borderColor={swissBorder}
                            >
                              <Text fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color={swissFgMuted}>
                                Controles herdados da categoria:
                              </Text>
                              <HStack gap={1.5} flexWrap="wrap">
                                {controlesHerdados.is_antimicrobiano && (
                                  <Badge variant="subtle" colorPalette="purple" rounded="xs" px={2} py={0.5} fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase">
                                    Antimicrobiano
                                  </Badge>
                                )}
                                {controlesHerdados.is_psicotropico && (
                                  <Badge variant="subtle" colorPalette="orange" rounded="xs" px={2} py={0.5} fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase">
                                    Psicotrópico
                                  </Badge>
                                )}
                                {controlesHerdados.rastreia_lote_validade && (
                                  <Badge variant="subtle" colorPalette="brand" rounded="xs" px={2} py={0.5} fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase">
                                    Rastreia lote e validade
                                  </Badge>
                                )}
                              </HStack>
                            </Flex>
                          </GridItem>
                        )}

                      <GridItem colSpan={{ base: 1, sm: 7 }}>
                        <Flex align="center" justify="space-between" mb={1.5}>
                          <chakra.label
                            htmlFor="prod-almoxarifado"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color={swissFgMuted}
                          >
                            Almoxarifado Padrão <Box as="span" color={swissAccent}>*</Box>
                          </chakra.label>
                          <Can permission="estoque:criar">
                            <chakra.button
                              type="button"
                              onClick={() => setIsEstoqueModalOpen(true)}
                              display="inline-flex"
                              alignItems="center"
                              gap={1}
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.08em"
                              textTransform="uppercase"
                              color={swissAccent}
                              _hover={{ textDecoration: 'underline' }}
                              cursor="pointer"
                              bg="transparent"
                            >
                              + Novo
                            </chakra.button>
                          </Can>
                        </Flex>
                        <Select.Root
                          collection={estoquesCollection}
                          value={estoquePadraoId ? [estoquePadraoId] : []}
                          onValueChange={(details) => setEstoquePadraoId(details.value[0] ?? '')}
                          disabled={loadingApoio}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="prod-almoxarifado" />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} cursor="pointer">
                              <Select.ValueText placeholder="Selecione o almoxarifado padrão..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {estoquesCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={swissAccent} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 5 }}>
                        <chakra.label htmlFor="prod-sus" {...labelStyles}>
                          Código Procedimento SUS
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                            <Icon icon="lucide:barcode" width={15} height={15} />
                          </Box>
                          <Input
                            id="prod-sus"
                            type="text"
                            value={codigoProcedimentoSus}
                            onChange={(e) =>
                              setCodigoProcedimentoSus(e.target.value.replace(/\D/g, '').slice(0, 20))
                            }
                            inputMode="numeric"
                            placeholder="Ex: 0101010025"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>
                    </Grid>
                  )}

                  {/* ETAPA 2: MEDIDAS & CUSTO */}
                  {abaAtiva === 'medidas' && (
                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <chakra.label htmlFor="prod-unid-medida" {...labelStyles}>
                          Unidade de Medida <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Select.Root
                          collection={unidadesCollection}
                          value={unidadeId ? [unidadeId] : []}
                          onValueChange={(details) => setUnidadeId(details.value[0] ?? '')}
                          disabled={loadingApoio}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="prod-unid-medida" />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} cursor="pointer">
                              <Select.ValueText placeholder="Selecione a unidade..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {unidadesCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={swissAccent} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                        <Text mt={1.5} fontSize="11px" color={swissFgMuted}>
                          Usada em todas as entradas, saídas, transferências e pedidos.
                        </Text>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <chakra.label htmlFor="prod-valor" {...labelStyles}>
                          Custo Inicial / Referência (R$) <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                            <Icon icon="lucide:dollar-sign" width={15} height={15} />
                          </Box>
                          <Input
                            id="prod-valor"
                            type="number"
                            step="0.01"
                            min="0"
                            value={valorUnitario}
                            onChange={(e) => setValorUnitario(e.target.value)}
                            placeholder="0.00"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            {...inputStyles}
                          />
                        </Box>
                        <Text mt={1.5} fontSize="11px" color={swissFgMuted}>
                          Atualizado pelo custo médio após entradas.
                        </Text>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 12 }}>
                        <chakra.label
                          w="full"
                          display="flex"
                          alignItems="center"
                          gap={3}
                          p={4}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={isAltoCusto ? swissAccent : swissBorder}
                          bg={isAltoCusto ? { base: 'brand.50', _dark: 'brand.950/50' } : swissSubtle}
                          cursor="pointer"
                          transition="all 0.15s ease"
                        >
                          <Checkbox.Root
                            colorPalette="brand"
                            size="sm"
                            as="span"
                            checked={Boolean(isAltoCusto)}
                            onCheckedChange={(details) => setIsAltoCusto(Boolean(details.checked))}
                          >
                            <Checkbox.HiddenInput />
                            <Checkbox.Control cursor="pointer" />
                          </Checkbox.Root>
                          <Box>
                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                              Produto de alto custo
                            </Text>
                            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                              Sinaliza o item para monitoramento financeiro e auditoria de estoque
                            </Text>
                          </Box>
                        </chakra.label>
                      </GridItem>
                    </Grid>
                  )}

                  {/* ETAPA 3: GESTÃO ESPECIALIZADA */}
                  {abaAtiva === 'gestao' && (
                    <Stack gap={4}>
                      <Box>
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          Gestão Especializada (Opcional)
                        </Text>
                        <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                          Selecione se este item requer enriquecimento técnico pela Farmácia ou Nutrição
                        </Text>
                      </Box>

                      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3.5}>
                        {(
                          [
                            {
                              id: 'FARMACIA' as ModalidadeCadastro,
                              titulo: 'Gerenciado pela Farmácia',
                              descricao: 'Marca como "Pendente de Cadastro" para enriquecimento farmacêutico.',
                              icone: 'lucide:pill',
                            },
                            {
                              id: 'NUTRICAO' as ModalidadeCadastro,
                              titulo: 'Gerenciado pela Nutrição',
                              descricao: 'Marca como "Pendente de Cadastro" para enriquecimento nutricional.',
                              icone: 'lucide:utensils',
                            },
                          ] as const
                        ).map((card) => {
                          const selecionado = gerenciadoPor === card.id;
                          return (
                            <Box
                              key={card.id}
                              onClick={() => setGerenciadoPor(selecionado ? null : card.id)}
                              p={4}
                              rounded="sm"
                              borderWidth="1px"
                              cursor="pointer"
                              transition="all 0.15s ease"
                              bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : swissSubtle}
                              borderColor={selecionado ? swissAccent : swissBorder}
                              _hover={{ borderColor: selecionado ? swissAccent : swissBorderStrong }}
                            >
                              <Stack gap={2.5}>
                                <Flex align="center" justify="space-between" gap={2}>
                                  <HStack gap={2}>
                                    <Box color={selecionado ? swissAccent : swissFgMuted} display="inline-flex">
                                      <Icon icon={card.icone} width={15} height={15} />
                                    </Box>
                                    <Text fontSize="xs" fontWeight="700" color={swissFgPrimary}>
                                      {card.titulo}
                                    </Text>
                                  </HStack>
                                  <Box onClick={(e) => e.stopPropagation()}>
                                    <Checkbox.Root
                                      colorPalette="brand"
                                      size="sm"
                                      as="span"
                                      checked={selecionado}
                                      onCheckedChange={() => setGerenciadoPor(selecionado ? null : card.id)}
                                    >
                                      <Checkbox.HiddenInput />
                                      <Checkbox.Control cursor="pointer" />
                                    </Checkbox.Root>
                                  </Box>
                                </Flex>
                                <Text fontSize="xs" color={swissFgMuted} lineHeight="relaxed">
                                  {card.descricao}
                                </Text>
                              </Stack>
                            </Box>
                          );
                        })}
                      </SimpleGrid>
                    </Stack>
                  )}
                </chakra.form>
              </Stack>
            </Box>

            {/* Rodapé Editorial */}
            <Flex
              px={6}
              py={3.5}
              bg={swissSubtle}
              borderTopWidth="1px"
              borderColor={swissBorder}
              align="center"
              justify="space-between"
              gap={3}
              flexShrink={0}
            >
              <HStack gap={2}>
                {abaAtiva !== 'identificacao' ? (
                  <Button
                    type="button"
                    variant="outline"
                    h="36px"
                    px={4}
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgSecondary}
                    fontSize="xs"
                    fontWeight="600"
                    gap={1.5}
                    cursor="pointer"
                    _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                    onClick={voltarAba}
                  >
                    <Icon icon="lucide:arrow-left" width={14} height={14} />
                    Anterior
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    h="36px"
                    px={4}
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgSecondary}
                    fontSize="xs"
                    fontWeight="600"
                    cursor="pointer"
                    _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                    onClick={onClose}
                  >
                    Cancelar
                  </Button>
                )}
              </HStack>

              <HStack gap={2}>
                {abaAtiva !== 'gestao' && (
                  <Button
                    type="button"
                    variant="outline"
                    h="36px"
                    px={4}
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    fontSize="xs"
                    fontWeight="600"
                    gap={1.5}
                    cursor="pointer"
                    _hover={{ borderColor: swissBorderStrong }}
                    onClick={avancarAba}
                  >
                    Próximo
                    <Icon icon="lucide:arrow-right" width={14} height={14} />
                  </Button>
                )}

                <Button
                  type="submit"
                  form="produto-form"
                  disabled={
                    loadingForm ||
                    !nome.trim() ||
                    !categoriaId ||
                    !unidadeId ||
                    valorUnitario === '' ||
                    !estoquePadraoId
                  }
                  h="36px"
                  px={5}
                  rounded="sm"
                  fontWeight="600"
                  letterSpacing="0.02em"
                  fontSize="xs"
                  gap={1.5}
                  bg={swissInk}
                  _hover={{ bg: swissInkHover }}
                  color="white"
                  cursor="pointer"
                >
                  {loadingForm ? (
                    <Spinner size="xs" color="white" />
                  ) : (
                    <Icon icon="lucide:check" width={14} height={14} />
                  )}
                  {produtoParaEditar ? 'Atualizar produto' : 'Finalizar cadastro'}
                </Button>
              </HStack>
            </Flex>
          </Flex>
        </Flex>
      </ProtectedModal>

      <AlmoxarifadoFormModal
        isOpen={isEstoqueModalOpen}
        onClose={() => setIsEstoqueModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={110}
        onCreated={(id) => {
          estoqueService.lists(0, 100, undefined, true).then((res) => {
            setEstoques(res.dados || res);
            setEstoquePadraoId(String(id));
          });
        }}
      />
    </>
  );
}
