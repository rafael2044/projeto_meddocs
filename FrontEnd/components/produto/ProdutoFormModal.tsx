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
  const [unidadeDispensacaoId, setUnidadeDispensacaoId] = useState<string>('');
  const [fatorConversao, setFatorConversao] = useState<number | string>(1);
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
        setUnidadeDispensacaoId(
          produtoParaEditar.unidade_dispensacao?.id ? String(produtoParaEditar.unidade_dispensacao.id) : '',
        );
        setFatorConversao(produtoParaEditar.fator_conversao || 1);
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
    setUnidadeDispensacaoId('');
    setFatorConversao(1);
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

  const unidadesDispensacaoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Mesma do armazenamento' },
          ...unidadesMedida.map((u) => ({ value: String(u.id), label: `${u.nome} (${u.sigla})` })),
        ],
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
      setErro('Selecione uma unidade de armazenamento.');
      return;
    }
    if (fatorConversao !== '' && Number(fatorConversao) <= 0) {
      setAbaAtiva('medidas');
      setErro('O fator de conversão deve ser maior que zero.');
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
        unidade_dispensacao_id: unidadeDispensacaoId ? Number(unidadeDispensacaoId) : undefined,
        fator_conversao: Number(fatorConversao),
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
  const medidasCompletas =
    Boolean(unidadeId) && Number(fatorConversao) > 0 && valorUnitario !== '' && Number(valorUnitario) >= 0;
  const gestaoPreenchida = Boolean(gerenciadoPor);

  const abas: { id: AbaProduto; numero: string; titulo: string; completo: boolean; opcional?: boolean }[] = [
    { id: 'identificacao', numero: '1', titulo: 'Identificação', completo: identificacaoCompleta },
    { id: 'medidas', numero: '2', titulo: 'Medidas & Custo', completo: medidasCompletas },
    { id: 'gestao', numero: '3', titulo: 'Gestão Especializada', completo: gestaoPreenchida, opcional: true },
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

  const inputStyles = {
    h: '42px',
    w: 'full',
    pl: 10,
    pr: 3.5,
    fontSize: 'sm',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.subtle',
    color: 'fg.primary',
  } as const;

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'medium',
    color: 'fg.secondary',
    mb: 1.5,
  } as const;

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
          backdropFilter="blur(4px)"
          p={4}
        >
          <Flex
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="2xl"
            direction="column"
            overflow="hidden"
            maxH="90vh"
          >
            {/* CABEÇALHO MINIMALISTA */}
            <Flex
              px={6}
              pt={5}
              pb={4}
              justify="space-between"
              align="flex-start"
              flexShrink={0}
            >
              <HStack gap={3} align="center">
                <Flex
                  w={10}
                  h={10}
                  rounded="xl"
                  bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  align="center"
                  justify="center"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  flexShrink={0}
                >
                  <Icon icon="ant-design:product-filled" width={20} height={20} />
                </Flex>
                <Box>
                  <HStack gap={2} align="center" flexWrap="wrap">
                    <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                      {produtoParaEditar ? 'Editar Produto' : 'Novo Produto'}
                    </Heading>
                    <Badge
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      variant="subtle"
                      colorPalette="brand"
                      textTransform="none"
                    >
                      {produtoParaEditar ? 'Catálogo' : 'Novo Item'}
                    </Badge>
                  </HStack>
                  <Text fontSize="xs" color="fg.muted">
                    Classificação, unidade de medida, custo e vínculo de almoxarifado
                  </Text>
                </Box>
              </HStack>

              <IconButton
                type="button"
                aria-label="Fechar modal"
                variant="ghost"
                size="sm"
                onClick={onClose}
                color="fg.muted"
                cursor="pointer"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                rounded="xl"
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </Flex>

            {/* STEPPER / ABAS DE NAVEGAÇÃO */}
            <Box px={6} pb={4} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
              <SimpleGrid columns={3} gap={2}>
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
                      display="flex"
                      alignItems="center"
                      gap={2}
                      px={3}
                      py={2.5}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={ativa ? 'brand.500' : 'border.subtle'}
                      bg={ativa ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                      cursor="pointer"
                      transition="all 0.15s ease"
                      _hover={{ borderColor: ativa ? 'brand.500' : 'border.strong' }}
                    >
                      <Flex
                        w={5}
                        h={5}
                        rounded="full"
                        align="center"
                        justify="center"
                        fontSize="2xs"
                        fontWeight="bold"
                        flexShrink={0}
                        bg={aba.completo ? 'emerald.500' : ativa ? 'brand.600' : 'bg.muted'}
                        color={aba.completo || ativa ? 'white' : 'fg.muted'}
                      >
                        {aba.completo ? <Icon icon="lucide:check" width={12} height={12} /> : aba.numero}
                      </Flex>
                      <Box textAlign="left" minW={0}>
                        <Text
                          fontSize="xs"
                          fontWeight={ativa ? 'semibold' : 'medium'}
                          color={ativa ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                          truncate
                        >
                          {aba.titulo}
                        </Text>
                      </Box>
                    </chakra.button>
                  );
                })}
              </SimpleGrid>
            </Box>

            {/* CORPO DO FORMULÁRIO */}
            <Box px={6} py={5} color="fg.primary" overflowY="auto" flex="1" className="custom-scrollbar">
              <Stack gap={4}>
                {erro && (
                  <HStack
                    role="alert"
                    p={3.5}
                    bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="medium"
                    gap={2.5}
                  >
                    <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    <Text as="span">{erro}</Text>
                  </HStack>
                )}

                <chakra.form id="produto-form" onSubmit={handleSubmit} noValidate>
                  {/* ETAPA 1: IDENTIFICAÇÃO & CLASSIFICAÇÃO */}
                  {abaAtiva === 'identificacao' && (
                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                      <GridItem colSpan={{ base: 1, sm: 12 }}>
                        <chakra.label htmlFor="prod-nome" {...labelStyles}>
                          Nome do Item / Produto <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                          Categoria <Text as="span" color="rose.500">*</Text>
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
                            <Select.Trigger aria-required="true" h="42px" px={3.5} fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" color="fg.primary" cursor="pointer">
                              <Select.ValueText placeholder="Selecione a categoria..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {categoriasCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                            <Select.Trigger h="42px" px={3.5} fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" color="fg.primary" cursor="pointer">
                              <Select.ValueText placeholder="Sem subcategoria" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {subcategoriasCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                              rounded="xl"
                              bg="bg.subtle"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                                Controles herdados da categoria:
                              </Text>
                              <HStack gap={1.5} flexWrap="wrap">
                                {controlesHerdados.is_antimicrobiano && (
                                  <Badge variant="subtle" colorPalette="purple" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                                    Antimicrobiano
                                  </Badge>
                                )}
                                {controlesHerdados.is_psicotropico && (
                                  <Badge variant="subtle" colorPalette="orange" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                                    Psicotrópico
                                  </Badge>
                                )}
                                {controlesHerdados.rastreia_lote_validade && (
                                  <Badge variant="subtle" colorPalette="brand" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                                    Rastreia lote e validade
                                  </Badge>
                                )}
                              </HStack>
                            </Flex>
                          </GridItem>
                        )}

                      <GridItem colSpan={{ base: 1, sm: 7 }}>
                        <Flex align="center" justify="space-between" mb={1.5}>
                          <chakra.label htmlFor="prod-almoxarifado" fontSize="xs" fontWeight="medium" color="fg.secondary">
                            Almoxarifado Padrão <Text as="span" color="rose.500">*</Text>
                          </chakra.label>
                          <Can permission="estoque:criar">
                            <chakra.button
                              type="button"
                              onClick={() => setIsEstoqueModalOpen(true)}
                              display="inline-flex"
                              alignItems="center"
                              gap={1}
                              fontSize="xs"
                              fontWeight="semibold"
                              color={{ base: 'brand.600', _dark: 'brand.400' }}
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
                            <Select.Trigger aria-required="true" h="42px" px={3.5} fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" color="fg.primary" cursor="pointer">
                              <Select.ValueText placeholder="Selecione o almoxarifado padrão..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {estoquesCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                        <chakra.label htmlFor="prod-unid-arm" {...labelStyles}>
                          Unidade de Armazenamento <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Select.Root
                          collection={unidadesCollection}
                          value={unidadeId ? [unidadeId] : []}
                          onValueChange={(details) => setUnidadeId(details.value[0] ?? '')}
                          disabled={loadingApoio}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="prod-unid-arm" />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h="42px" px={3.5} fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" color="fg.primary" cursor="pointer">
                              <Select.ValueText placeholder="Selecione a unidade..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {unidadesCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <chakra.label htmlFor="prod-unid-disp" {...labelStyles}>
                          Unidade de Dispensação
                        </chakra.label>
                        <Select.Root
                          collection={unidadesDispensacaoCollection}
                          value={[unidadeDispensacaoId]}
                          onValueChange={(details) => setUnidadeDispensacaoId(details.value[0] ?? '')}
                          disabled={loadingApoio}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="prod-unid-disp" />
                          <Select.Control>
                            <Select.Trigger h="42px" px={3.5} fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" color="fg.primary" cursor="pointer">
                              <Select.ValueText placeholder="Mesma do armazenamento" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {unidadesDispensacaoCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <chakra.label htmlFor="prod-fator" {...labelStyles}>
                          Fator de Conversão <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                            <Icon icon="lucide:scale" width={15} height={15} />
                          </Box>
                          <Input
                            id="prod-fator"
                            type="number"
                            min="1"
                            step="1"
                            value={fatorConversao}
                            onChange={(e) => setFatorConversao(e.target.value)}
                            placeholder="1"
                            fontFamily="mono"
                            {...inputStyles}
                          />
                        </Box>
                        <Text mt={1} fontSize="2xs" color="fg.muted">
                          Unidades de dispensação em 1 de armazenamento.
                        </Text>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <chakra.label htmlFor="prod-valor" {...labelStyles}>
                          Custo Inicial / Referência (R$) <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                            {...inputStyles}
                          />
                        </Box>
                        <Text mt={1} fontSize="2xs" color="fg.muted">
                          Atualizado pelo custo médio após entradas.
                        </Text>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 12 }}>
                        <chakra.label
                          w="full"
                          display="flex"
                          alignItems="center"
                          gap={3}
                          p={3.5}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor={isAltoCusto ? 'brand.500' : 'border.subtle'}
                          bg={isAltoCusto ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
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
                            <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                              Produto de alto custo
                            </Text>
                            <Text fontSize="2xs" color="fg.muted">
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
                        <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                          Gestão Especializada (Opcional)
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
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
                              rounded="xl"
                              borderWidth="1px"
                              cursor="pointer"
                              transition="all 0.15s ease"
                              bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                              borderColor={selecionado ? 'brand.500' : 'border.subtle'}
                              _hover={{ borderColor: selecionado ? 'brand.500' : 'border.strong' }}
                            >
                              <Stack gap={2.5}>
                                <Flex align="center" justify="space-between" gap={2}>
                                  <HStack gap={2}>
                                    <Box color={selecionado ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'} display="inline-flex">
                                      <Icon icon={card.icone} width={16} height={16} />
                                    </Box>
                                    <Text fontSize="xs" fontWeight="bold" color="fg.primary">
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
                                <Text fontSize="xs" color="fg.muted" lineHeight="relaxed">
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

            {/* RODAPÉ COM NAVEGAÇÃO ENTRE ETAPAS + SALVAR */}
            <Flex
              px={6}
              py={4}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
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
                    size="sm"
                    h="38px"
                    px={3.5}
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
                    variant="ghost"
                    size="sm"
                    h="38px"
                    px={3.5}
                    rounded="xl"
                    color="fg.muted"
                    fontSize="xs"
                    fontWeight="semibold"
                    cursor="pointer"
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
                    variant="subtle"
                    colorPalette="brand"
                    size="sm"
                    h="38px"
                    px={4}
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
                  form="produto-form"
                  disabled={
                    loadingForm ||
                    !nome.trim() ||
                    !categoriaId ||
                    !unidadeId ||
                    valorUnitario === '' ||
                    !estoquePadraoId
                  }
                  size="sm"
                  h="38px"
                  px={5}
                  rounded="xl"
                  colorPalette="brand"
                  fontWeight="semibold"
                  fontSize="xs"
                  shadow="xs"
                  bg="brand.600"
                  _hover={{ bg: 'brand.700' }}
                  color="white"
                  cursor="pointer"
                >
                  {loadingForm ? (
                    <Spinner size="xs" color="white" />
                  ) : (
                    <Icon icon="lucide:check" width={15} height={15} />
                  )}
                  {produtoParaEditar ? 'Atualizar Produto' : 'Finalizar Cadastro'}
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
