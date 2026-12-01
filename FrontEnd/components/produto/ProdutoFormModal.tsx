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

export function ProdutoFormModal({
  isOpen,
  onClose,
  onSuccess,
  produtoParaEditar,
}: ProdutoFormModalProps) {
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
      carregarListasApoio();
      if (produtoParaEditar) {
        setNome(produtoParaEditar.nome);
        setUnidadeId(produtoParaEditar.unidade?.id ? String(produtoParaEditar.unidade.id) : '');
        setUnidadeDispensacaoId(
          produtoParaEditar.unidade_dispensacao?.id ? String(produtoParaEditar.unidade_dispensacao.id) : ''
        );
        setFatorConversao(produtoParaEditar.fator_conversao || 1);
        setValorUnitario(produtoParaEditar.valor_unitario ? Number(produtoParaEditar.valor_unitario) : '');
        setEstoquePadraoId(
          produtoParaEditar.estoque_padrao_id ? String(produtoParaEditar.estoque_padrao_id) : ''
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
  };

  const categoriasRaiz = useMemo(() => categorias.filter((c) => !c.categoria_pai_id), [categorias]);
  const subcategorias = useMemo(
    () => (categoriaId ? categorias.filter((c) => c.categoria_pai_id === Number(categoriaId)) : []),
    [categorias, categoriaId]
  );

  const controlesHerdados = useMemo(() => {
    const efetivaId = subcategoriaId || categoriaId;
    if (!efetivaId) return null;
    return resolverControlesCategoria(
      categorias.find((c) => c.id === Number(efetivaId)),
      categorias
    );
  }, [categorias, categoriaId, subcategoriaId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (nome.length < 2 || nome.length > 255) {
      setErro('O nome deve ter entre 2 e 255 caracteres.');
      return;
    }
    if (!categoriaId) {
      setErro('Selecione uma categoria válida.');
      return;
    }
    if (!unidadeId) {
      setErro('Selecione uma unidade de armazenamento.');
      return;
    }
    if (fatorConversao !== '' && Number(fatorConversao) <= 0) {
      setErro('O fator de conversão deve ser maior que zero.');
      return;
    }
    if (valorUnitario !== '' && Number(valorUnitario) < 0) {
      setErro('O valor unitário não pode ser negativo.');
      return;
    }
    if (!estoquePadraoId) {
      setErro('Selecione um almoxarifado padrão válido.');
      return;
    }

    setErro('');
    setLoadingForm(true);

    try {
      const payload = {
        nome: nome.toUpperCase(),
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

  return (
    <>
      <ProtectedModal onClose={onClose} permissions={['produto:criar', 'produto:atualizar']} matchAll={false}>
        <Flex
          position="fixed"
          inset="0"
          zIndex={100}
          align="center"
          justify="center"
          bg="rgba(2, 6, 23, 0.6)"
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
            maxH="92vh"
          >
            {/* Header */}
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              justify="space-between"
              align="center"
              flexShrink={0}
            >
              <HStack gap={3.5}>
                <Flex
                  w={11}
                  h={11}
                  rounded="xl"
                  bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  align="center"
                  justify="center"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:package" width={20} height={20} />
                </Flex>
                <Box>
                  <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    {produtoParaEditar ? 'Editar Produto' : 'Cadastrar Produto'}
                  </Heading>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Classificação, unidade de medida e vínculo de almoxarifado
                  </Text>
                </Box>
              </HStack>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                onClick={onClose}
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                rounded="xl"
              >
                <Icon icon="lucide:x" width={20} height={20} />
              </IconButton>
            </Flex>

            {/* Body */}
            <Box p={6} color="fg.primary" overflowY="auto" flex="1">
              <chakra.form id="produto-form" onSubmit={handleSubmit}>
                <Stack gap={6}>
                  {erro && (
                    <Flex
                      p={3.5}
                      bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                      color={{ base: 'red.600', _dark: 'red.400' }}
                      borderWidth="1px"
                      borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="semibold"
                      align="center"
                      gap={2.5}
                    >
                      <Box flexShrink={0}>
                        <Icon icon="lucide:alert-circle" width={16} height={16} />
                      </Box>
                      <Text>{erro}</Text>
                    </Flex>
                  )}

                  {/* Seção 1: Classificação */}
                  <Stack gap={4}>
                    <Flex align="center" justify="space-between" wrap="wrap" gap={2}>
                      <HStack gap={2}>
                        <Flex
                          w={6}
                          h={6}
                          rounded="md"
                          bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          align="center"
                          justify="center"
                          fontSize="xs"
                          fontWeight="bold"
                        >
                          1
                        </Flex>
                        <Heading
                          as="h3"
                          fontSize="xs"
                          fontWeight="bold"
                          color="fg.secondary"
                          textTransform="uppercase"
                          letterSpacing="wider"
                        >
                          Classificação do Produto
                        </Heading>
                      </HStack>

                      {controlesHerdados && (
                        <Flex align="center" gap={1.5} wrap="wrap">
                          {controlesHerdados.is_antimicrobiano && (
                            <Badge
                              title="Herdado da categoria"
                              px={2}
                              py={0.5}
                              bg={{ base: 'purple.50', _dark: 'rgba(88, 28, 135, 0.3)' }}
                              color={{ base: 'purple.700', _dark: 'purple.300' }}
                              fontSize="2xs"
                              fontWeight="semibold"
                              textTransform="uppercase"
                              rounded="md"
                              borderWidth="1px"
                              borderColor={{ base: 'purple.200', _dark: 'rgba(107, 33, 168, 0.5)' }}
                            >
                              Antimicrobiano
                            </Badge>
                          )}
                          {controlesHerdados.is_psicotropico && (
                            <Badge
                              title="Herdado da categoria"
                              px={2}
                              py={0.5}
                              bg={{ base: 'orange.50', _dark: 'rgba(120, 53, 15, 0.3)' }}
                              color={{ base: 'orange.700', _dark: 'orange.300' }}
                              fontSize="2xs"
                              fontWeight="semibold"
                              textTransform="uppercase"
                              rounded="md"
                              borderWidth="1px"
                              borderColor={{ base: 'orange.200', _dark: 'rgba(146, 64, 14, 0.5)' }}
                            >
                              Psicotrópico
                            </Badge>
                          )}
                          {controlesHerdados.rastreia_lote_validade && (
                            <Badge
                              title="Herdado da categoria"
                              px={2}
                              py={0.5}
                              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              color={{ base: 'brand.600', _dark: 'brand.400' }}
                              fontSize="2xs"
                              fontWeight="semibold"
                              textTransform="uppercase"
                              rounded="md"
                              borderWidth="1px"
                              borderColor={{ base: 'brand.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                            >
                              Rastreia lote e validade
                            </Badge>
                          )}
                        </Flex>
                      )}
                    </Flex>

                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={4}>
                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Categoria <Text as="span" color="red.500">*</Text>
                        </Text>
                        {(() => {
                          const _col1 = createListCollection({ items: [...categoriasRaiz.map((cat) => ({ value: String(cat.id), label: String(cat.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={String((categoriaId) ?? '') !== '' ? [String(categoriaId)] : []} onValueChange={(details) => {
                              setCategoriaId((details.value[0] ?? ''));
                              setSubcategoriaId('');
                            }} disabled={loadingApoio} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione a categoria..." truncate />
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
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Subcategoria
                        </Text>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: '', label: "Sem subcategoria" }, ...subcategorias.map((cat) => ({ value: String(cat.id), label: String(cat.nome) }))] });
                          return (
                            <Select.Root collection={_col2} value={[String((subcategoriaId) ?? '')]} onValueChange={(details) => setSubcategoriaId((details.value[0] ?? ''))} disabled={!categoriaId || subcategorias.length === 0} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Sem subcategoria" truncate />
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
                    </Grid>
                  </Stack>

                  {/* Seção 2: Informações Gerais */}
                  <Stack gap={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
                    <HStack gap={2}>
                      <Flex
                        w={6}
                        h={6}
                        rounded="md"
                        bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                        fontSize="xs"
                        fontWeight="bold"
                      >
                        2
                      </Flex>
                      <Heading
                        as="h3"
                        fontSize="xs"
                        fontWeight="bold"
                        color="fg.secondary"
                        textTransform="uppercase"
                        letterSpacing="wider"
                      >
                        Informações Gerais
                      </Heading>
                    </HStack>

                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={4}>
                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <Flex align="center" justify="space-between" mb={1.5}>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                            Almoxarifado Padrão (Vínculo Setorial) <Text as="span" color="red.500">*</Text>
                          </Text>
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
                              _hover={{ color: { base: 'brand.700', _dark: 'brand.300' } }}
                              cursor="pointer"
                              bg="transparent"
                            >
                              <Icon icon="lucide:plus" width={14} height={14} />
                              Novo Almoxarifado
                            </chakra.button>
                          </Can>
                        </Flex>
                        {(() => {
                          const _col3 = createListCollection({ items: [...estoques.map((est) => ({ value: String(est.id), label: String(est.nome) }))] });
                          return (
                            <Select.Root collection={_col3} value={String((estoquePadraoId) ?? '') !== '' ? [String(estoquePadraoId)] : []} onValueChange={(details) => setEstoquePadraoId((details.value[0] ?? ''))} disabled={loadingApoio} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione o almoxarifado padrão..." truncate />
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
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Nome do Item / Produto <Text as="span" color="red.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:package" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={nome}
                            onChange={(e) => setNome(e.target.value.toUpperCase())}
                            required
                            placeholder="EX: SERINGA 5ML, DIPIRONA 500MG..."
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            h="auto"
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                            _placeholder={{ color: 'fg.muted' }}
                            _focus={{
                              borderColor: 'brand.500',
                              boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                            }}
                          />
                        </Box>
                      </GridItem>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Código de Procedimento SUS
                        </Text>
                        <Input
                          type="text"
                          value={codigoProcedimentoSus}
                          onChange={(e) =>
                            setCodigoProcedimentoSus(e.target.value.replace(/\D/g, '').slice(0, 20))
                          }
                          inputMode="numeric"
                          placeholder="Ex: 0101010025"
                          px={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          fontFamily="mono"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _focus={{
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                        <Text mt={1} fontSize="2xs" color="fg.muted">
                          Somente números.
                        </Text>
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Unidade de Armazenamento <Text as="span" color="red.500">*</Text>
                        </Text>
                        {(() => {
                          const _col4 = createListCollection({ items: [...unidadesMedida.map((u) => ({ value: String(u.id), label: `${u.nome}(${u.sigla})` }))] });
                          return (
                            <Select.Root collection={_col4} value={String((unidadeId) ?? '') !== '' ? [String(unidadeId)] : []} onValueChange={(details) => setUnidadeId((details.value[0] ?? ''))} disabled={loadingApoio} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione a unidade..." truncate />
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

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Unidade de Dispensação
                        </Text>
                        {(() => {
                          const _col5 = createListCollection({ items: [{ value: '', label: "Mesma do armazenamento" }, ...unidadesMedida.map((u) => ({ value: String(u.id), label: `${u.nome}(${u.sigla})` }))] });
                          return (
                            <Select.Root collection={_col5} value={[String((unidadeDispensacaoId) ?? '')]} onValueChange={(details) => setUnidadeDispensacaoId((details.value[0] ?? ''))} disabled={loadingApoio} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Mesma do armazenamento" truncate />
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
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Fator de Conversão <Text as="span" color="red.500">*</Text>
                        </Text>
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          value={fatorConversao}
                          onChange={(e) => setFatorConversao(e.target.value)}
                          required
                          placeholder="1"
                          px={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _focus={{
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                        <Text mt={1} fontSize="2xs" color="fg.muted">
                          Unidades de dispensação em 1 de armazenamento.
                        </Text>
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Custo Inicial / Referência (R$) <Text as="span" color="red.500">*</Text>
                        </Text>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={valorUnitario}
                          onChange={(e) => setValorUnitario(e.target.value)}
                          required
                          placeholder="0.00"
                          px={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          fontFamily="mono"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _focus={{
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                        <Text mt={1} fontSize="2xs" color="fg.muted">
                          Atualizado pelo custo médio após entradas.
                        </Text>
                      </Box>

                      <Flex align="center" pt={2}>
                        <chakra.label
                          w="full"
                          display="flex"
                          alignItems="center"
                          gap={3}
                          p={3}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.subtle"
                          _hover={{ borderColor: { base: 'brand.300', _dark: 'brand.700' } }}
                          cursor="pointer"
                        >
                          <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(isAltoCusto)} onCheckedChange={(details) => setIsAltoCusto(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                          <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                            Produto de alto custo
                          </Text>
                        </chakra.label>
                      </Flex>
                    </Grid>
                  </Stack>

                  {/* Seção 3: Gestão Especializada */}
                  <Stack gap={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
                    <HStack gap={2}>
                      <Flex
                        w={6}
                        h={6}
                        rounded="md"
                        bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                        fontSize="xs"
                        fontWeight="bold"
                      >
                        3
                      </Flex>
                      <Heading
                        as="h3"
                        fontSize="xs"
                        fontWeight="bold"
                        color="fg.secondary"
                        textTransform="uppercase"
                        letterSpacing="wider"
                      >
                        Gestão Especializada
                      </Heading>
                    </HStack>

                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3.5}>
                      <Box
                        onClick={() =>
                          setGerenciadoPor(gerenciadoPor === 'FARMACIA' ? null : 'FARMACIA')
                        }
                        p={4}
                        rounded="xl"
                        borderWidth="1px"
                        cursor="pointer"
                        transition="all 0.15s"
                        bg={
                          gerenciadoPor === 'FARMACIA'
                            ? { base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : 'bg.subtle'
                        }
                        borderColor={
                          gerenciadoPor === 'FARMACIA'
                            ? { base: 'brand.400', _dark: 'brand.600' }
                            : 'border.subtle'
                        }
                        _hover={{ borderColor: 'brand.300' }}
                      >
                        <Stack gap={2}>
                          <chakra.label
                            display="flex"
                            alignItems="center"
                            gap={2.5}
                            cursor="pointer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(gerenciadoPor === 'FARMACIA')} onCheckedChange={() => setGerenciadoPor(gerenciadoPor === 'FARMACIA' ? null : 'FARMACIA')}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                            <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                              Gerenciado pela Farmácia
                            </Text>
                          </chakra.label>
                          <Text fontSize="2xs" color="fg.muted" lineHeight="relaxed">
                            Marca como &ldquo;Pendente de Cadastro&rdquo; para enriquecimento farmacêutico.
                          </Text>
                        </Stack>
                      </Box>

                      <Box
                        onClick={() =>
                          setGerenciadoPor(gerenciadoPor === 'NUTRICAO' ? null : 'NUTRICAO')
                        }
                        p={4}
                        rounded="xl"
                        borderWidth="1px"
                        cursor="pointer"
                        transition="all 0.15s"
                        bg={
                          gerenciadoPor === 'NUTRICAO'
                            ? { base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : 'bg.subtle'
                        }
                        borderColor={
                          gerenciadoPor === 'NUTRICAO'
                            ? { base: 'brand.400', _dark: 'brand.600' }
                            : 'border.subtle'
                        }
                        _hover={{ borderColor: 'brand.300' }}
                      >
                        <Stack gap={2}>
                          <chakra.label
                            display="flex"
                            alignItems="center"
                            gap={2.5}
                            cursor="pointer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(gerenciadoPor === 'NUTRICAO')} onCheckedChange={() => setGerenciadoPor(gerenciadoPor === 'NUTRICAO' ? null : 'NUTRICAO')}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                            <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                              Gerenciado pela Nutrição
                            </Text>
                          </chakra.label>
                          <Text fontSize="2xs" color="fg.muted" lineHeight="relaxed">
                            Marca como &ldquo;Pendente de Cadastro&rdquo; para enriquecimento nutricional.
                          </Text>
                        </Stack>
                      </Box>
                    </Grid>
                  </Stack>
                </Stack>
              </chakra.form>
            </Box>

            {/* Footer */}
            <Flex
              px={6}
              py={4}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              align="center"
              justify="flex-end"
              gap={3}
              flexShrink={0}
            >
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                px={4}
                py={2.5}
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
                form="produto-form"
                disabled={
                  loadingForm ||
                  !nome.trim() ||
                  !categoriaId ||
                  !unidadeId ||
                  valorUnitario === '' ||
                  !estoquePadraoId
                }
                px={5}
                py={2.5}
                h="auto"
                rounded="xl"
                fontWeight="semibold"
                fontSize="xs"
                shadow="md"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
              >
                <HStack gap={2}>
                  {loadingForm ? (
                    <Spinner size="xs" color="white" />
                  ) : (
                    <Icon icon="lucide:check" width={16} height={16} />
                  )}
                  <Text>{produtoParaEditar ? 'Atualizar Produto' : 'Finalizar Cadastro'}</Text>
                </HStack>
              </Button>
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
