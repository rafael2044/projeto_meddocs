'use client';

import { useState, FormEvent, useEffect } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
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
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { estoqueService } from '@/services/estoqueService';
import { CategoriaProduto, CategoriaProdutoCreate, CategoriaProdutoUpdate } from '@/types/estoque/categoriaProduto';
import { Estoque } from '@/types/estoque/estoque';
import { getApiErrorMessage } from '@/utils/apiError';

interface CategoriaProdutoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  paraEditar?: CategoriaProduto | null;
}

export function CategoriaProdutoFormModal({ isOpen, onClose, onSuccess, paraEditar }: CategoriaProdutoFormModalProps) {
  const [nome, setNome] = useState('');
  const [sigla, setSigla] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoriaPaiId, setCategoriaPaiId] = useState('');
  const [almoxarifadoPadraoId, setAlmoxarifadoPadraoId] = useState('');
  const [rastreiaLoteValidade, setRastreiaLoteValidade] = useState(true);
  const [isAntimicrobiano, setIsAntimicrobiano] = useState(false);
  const [isPsicotropico, setIsPsicotropico] = useState(false);
  const [exigeCadastroCompleto, setExigeCadastroCompleto] = useState(false);
  const [ativo, setAtivo] = useState(true);

  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);
  const [estoques, setEstoques] = useState<Estoque[]>([]);

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNome(paraEditar?.nome || '');
      setSigla(paraEditar?.sigla || '');
      setDescricao(paraEditar?.descricao || '');
      setCategoriaPaiId(paraEditar?.categoria_pai_id ? String(paraEditar.categoria_pai_id) : '');
      setAlmoxarifadoPadraoId(paraEditar?.almoxarifado_padrao_id ? String(paraEditar.almoxarifado_padrao_id) : '');
      setRastreiaLoteValidade(paraEditar ? paraEditar.rastreia_lote_validade : true);
      setIsAntimicrobiano(paraEditar?.is_antimicrobiano || false);
      setIsPsicotropico(paraEditar?.is_psicotropico || false);
      setExigeCadastroCompleto(paraEditar?.exige_cadastro_completo || false);
      setAtivo(paraEditar ? paraEditar.ativo : true);
      setErro('');
      carregarListasApoio();
    }
  }, [isOpen, paraEditar]);

  if (!isOpen) return null;

  async function carregarListasApoio() {
    try {
      const [resCategorias, resEstoques] = await Promise.all([
        categoriaProdutoService.listar(),
        estoqueService.lists(0, 100, undefined, true),
      ]);
      setCategorias(resCategorias);
      setEstoques(resEstoques.dados || resEstoques);
    } catch (error) {
      console.error('Erro ao carregar listas de apoio', error);
    }
  }

  // Guarda de ciclo: exclui a própria categoria e todos os seus descendentes das opções de categoria pai
  const categoriasDisponiveis = (() => {
    if (!paraEditar) return categorias;
    const bloqueados = new Set<number>([paraEditar.id]);
    let mudou = true;
    while (mudou) {
      mudou = false;
      categorias.forEach((categoria) => {
        if (categoria.categoria_pai_id && bloqueados.has(categoria.categoria_pai_id) && !bloqueados.has(categoria.id)) {
          bloqueados.add(categoria.id);
          mudou = true;
        }
      });
    }
    return categorias.filter((categoria) => !bloqueados.has(categoria.id));
  })();

  const resetarFormulario = () => {
    setNome('');
    setSigla('');
    setDescricao('');
    setCategoriaPaiId('');
    setAlmoxarifadoPadraoId('');
    setRastreiaLoteValidade(true);
    setIsAntimicrobiano(false);
    setIsPsicotropico(false);
    setExigeCadastroCompleto(false);
    setAtivo(true);
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 3 || nome.trim().length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }

    if (sigla.trim().length < 2 || sigla.trim().length > 20) {
      setErro('A sigla deve ter entre 2 e 20 caracteres.');
      return;
    }

    if (descricao.trim().length > 255) {
      setErro('A descrição deve ter no máximo 255 caracteres.');
      return;
    }

    setLoading(true);

    try {
      if (paraEditar) {
        const payload: CategoriaProdutoUpdate = {
          nome: nome.trim(),
          sigla: sigla.trim(),
          descricao: descricao.trim() || null,
          categoria_pai_id: categoriaPaiId ? Number(categoriaPaiId) : null,
          almoxarifado_padrao_id: almoxarifadoPadraoId ? Number(almoxarifadoPadraoId) : null,
          rastreia_lote_validade: rastreiaLoteValidade,
          is_antimicrobiano: isAntimicrobiano,
          is_psicotropico: isPsicotropico,
          exige_cadastro_completo: exigeCadastroCompleto,
          ativo,
        };
        await categoriaProdutoService.update(paraEditar.id, payload);
        toast.success('Categoria atualizada!');
        onSuccess();
        onClose();
      } else {
        const payload: CategoriaProdutoCreate = {
          nome: nome.trim(),
          sigla: sigla.trim(),
          descricao: descricao.trim() || undefined,
          categoria_pai_id: categoriaPaiId ? Number(categoriaPaiId) : undefined,
          almoxarifado_padrao_id: almoxarifadoPadraoId ? Number(almoxarifadoPadraoId) : undefined,
          rastreia_lote_validade: rastreiaLoteValidade,
          is_antimicrobiano: isAntimicrobiano,
          is_psicotropico: isPsicotropico,
          exige_cadastro_completo: exigeCadastroCompleto,
          ativo: true,
        };
        await categoriaProdutoService.criar(payload);
        toast.success('Categoria cadastrada!');
        resetarFormulario();
        onSuccess();
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao salvar a categoria.'));
    } finally {
      setLoading(false);
    }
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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="2xl"
        maxH="90vh"
        overflow="hidden"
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
              {paraEditar ? 'Editar Categoria' : 'Nova Categoria'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Configure os parâmetros e regras de controle da categoria
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} p={6} overflowY="auto">
          <Stack gap={4}>
            {erro && (
              <HStack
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
                <Text fontWeight="medium">{erro}</Text>
              </HStack>
            )}

            <chakra.form
              id="categoria-produto-form"
              onSubmit={handleSubmit}
              display="flex"
              flexDirection="column"
              gap={4}
            >
              <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={4}>
                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <chakra.label
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                    mb={1.5}
                  >
                    Nome da Categoria{' '}
                    <Box as="span" color={swissAccent}>
                      *
                    </Box>
                  </chakra.label>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    placeholder="Ex: Medicamentos, Dietas..."
                    h="38px"
                    px={3}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </GridItem>

                <GridItem>
                  <chakra.label
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                    mb={1.5}
                  >
                    Sigla{' '}
                    <Box as="span" color={swissAccent}>
                      *
                    </Box>
                  </chakra.label>
                  <Input
                    type="text"
                    value={sigla}
                    onChange={(e) => setSigla(e.target.value.toUpperCase())}
                    required
                    placeholder="Ex: MED"
                    h="38px"
                    px={3}
                    fontSize="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </GridItem>
              </Grid>

              <Box>
                <chakra.label
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Descrição (Opcional)
                </chakra.label>
                <Textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={2}
                  placeholder="Detalhes sobre a categoria..."
                  px={3}
                  py={2}
                  fontSize="sm"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  _placeholder={{ color: swissFgMuted }}
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  resize="none"
                />
              </Box>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Box>
                  <chakra.label
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                    mb={1.5}
                  >
                    Categoria Pai
                  </chakra.label>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: '', label: "Nenhuma (categoria raiz)" }, ...categoriasDisponiveis.map((categoria) => ({ value: String(categoria.id), label: String(categoria.nome) }))] });
                    return (
                      <Select.Root collection={_col1} value={[String((categoriaPaiId) ?? '')]} onValueChange={(details) => setCategoriaPaiId((details.value[0] ?? ''))} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="38px" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} fontSize="sm">
                            <Select.ValueText placeholder="Nenhuma (categoria raiz)" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                              {_col1.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                  <Select.ItemText>{item.label}</Select.ItemText>
                                  <Select.ItemIndicator color={swissAccent} />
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
                  <chakra.label
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                    mb={1.5}
                  >
                    Almoxarifado Padrão
                  </chakra.label>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Nenhum" }, ...estoques.map((estoque) => ({ value: String(estoque.id), label: String(estoque.nome) }))] });
                    return (
                      <Select.Root collection={_col2} value={[String((almoxarifadoPadraoId) ?? '')]} onValueChange={(details) => setAlmoxarifadoPadraoId((details.value[0] ?? ''))} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="38px" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} fontSize="sm">
                            <Select.ValueText placeholder="Nenhum" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                              {_col2.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                  <Select.ItemText>{item.label}</Select.ItemText>
                                  <Select.ItemIndicator color={swissAccent} />
                                </Select.Item>
                              ))}
                            </Select.Content>
                          </Select.Positioner>
                        </Portal>
                      </Select.Root>
                    );
                  })()}
                </Box>
              </SimpleGrid>

              {/* Regras de Controle em Sub-cards */}
              <Box pt={1}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={2}
                >
                  Parâmetros e Controles Especiais
                </Text>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSubtle}
                    _hover={{ borderColor: swissBorderStrong }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(rastreiaLoteValidade)} onCheckedChange={(details) => setRastreiaLoteValidade(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                      Rastreia lote e validade
                    </Text>
                  </chakra.label>

                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSubtle}
                    _hover={{ borderColor: swissBorderStrong }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(isAntimicrobiano)} onCheckedChange={(details) => setIsAntimicrobiano(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                      Controle Restrito (Antimicrobiano)
                    </Text>
                  </chakra.label>

                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSubtle}
                    _hover={{ borderColor: swissBorderStrong }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(isPsicotropico)} onCheckedChange={(details) => setIsPsicotropico(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                      Controle Restrito (Psicotrópico)
                    </Text>
                  </chakra.label>

                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSubtle}
                    _hover={{ borderColor: swissBorderStrong }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(exigeCadastroCompleto)} onCheckedChange={(details) => setExigeCadastroCompleto(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                      Exige cadastro completo (pendente)
                    </Text>
                  </chakra.label>

                  {paraEditar && (
                    <chakra.label
                      gridColumn={{ sm: 'span 2' }}
                      display="flex"
                      alignItems="center"
                      gap={3}
                      p={3}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSubtle}
                      _hover={{ borderColor: swissBorderStrong }}
                      transition="border-color 0.15s"
                      cursor="pointer"
                    >
                      <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(ativo)} onCheckedChange={(details) => setAtivo(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                      <Text as="span" fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                        Categoria ativa no sistema
                      </Text>
                    </chakra.label>
                  )}
                </SimpleGrid>
              </Box>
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
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="categoria-produto-form"
              disabled={loading || !nome.trim() || !sigla.trim()}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {paraEditar ? 'Salvar alterações' : 'Cadastrar categoria'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
