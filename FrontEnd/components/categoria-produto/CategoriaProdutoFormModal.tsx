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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="2xl"
        maxH="90vh"
        overflow="hidden"
      >
        {/* Header */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:tags" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {paraEditar ? 'Editar Categoria' : 'Nova Categoria'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Configure os parâmetros e regras de controle da categoria
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box p={6} overflowY="auto">
          <Stack gap={5}>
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
                <Text as="span">{erro}</Text>
              </Flex>
            )}

            <chakra.form
              id="categoria-produto-form"
              onSubmit={handleSubmit}
              display="flex"
              flexDirection="column"
              gap={5}
            >
              <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={4}>
                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Nome da Categoria{' '}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:tag" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                      placeholder="Ex: Medicamentos, Dietas..."
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      h="auto"
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                  </Box>
                </GridItem>

                <GridItem>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Sigla{' '}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </chakra.label>
                  <Input
                    type="text"
                    value={sigla}
                    onChange={(e) => setSigla(e.target.value.toUpperCase())}
                    required
                    placeholder="Ex: MED"
                    px={3.5}
                    py={2.5}
                    h="auto"
                    fontSize="sm"
                    fontFamily="mono"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                  />
                </GridItem>
              </Grid>

              <Box>
                <chakra.label
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Descrição{' '}
                  <Text as="span" color="fg.muted" fontWeight="normal">
                    (Opcional)
                  </Text>
                </chakra.label>
                <Textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={2}
                  placeholder="Detalhes sobre a categoria..."
                  px={3.5}
                  py={2.5}
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                  resize="none"
                />
              </Box>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Categoria Pai
                  </chakra.label>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: '', label: "Nenhuma (categoria raiz)" }, ...categoriasDisponiveis.map((categoria) => ({ value: String(categoria.id), label: String(categoria.nome) }))] });
                    return (
                      <Select.Root collection={_col1} value={[String((categoriaPaiId) ?? '')]} onValueChange={(details) => setCategoriaPaiId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger px={3.5} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }} color="fg.primary">
                            <Select.ValueText placeholder="Nenhuma (categoria raiz)" truncate />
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
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Almoxarifado Padrão
                  </chakra.label>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Nenhum" }, ...estoques.map((estoque) => ({ value: String(estoque.id), label: String(estoque.nome) }))] });
                    return (
                      <Select.Root collection={_col2} value={[String((almoxarifadoPadraoId) ?? '')]} onValueChange={(details) => setAlmoxarifadoPadraoId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger px={3.5} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }} color="fg.primary">
                            <Select.ValueText placeholder="Nenhum" truncate />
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
              </SimpleGrid>

              {/* Regras de Controle em Cards Interativos */}
              <Box pt={1}>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2.5}>
                  Parâmetros e Controles Especiais
                </Text>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                    _hover={{ borderColor: { base: 'brand.300', _dark: 'brand.700' } }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(rastreiaLoteValidade)} onCheckedChange={(details) => setRastreiaLoteValidade(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="medium" color="fg.secondary">
                      Rastreia lote e validade
                    </Text>
                  </chakra.label>

                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                    _hover={{ borderColor: { base: 'brand.300', _dark: 'brand.700' } }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(isAntimicrobiano)} onCheckedChange={(details) => setIsAntimicrobiano(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="medium" color="fg.secondary">
                      Controle Restrito (Antimicrobiano)
                    </Text>
                  </chakra.label>

                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                    _hover={{ borderColor: { base: 'brand.300', _dark: 'brand.700' } }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(isPsicotropico)} onCheckedChange={(details) => setIsPsicotropico(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="medium" color="fg.secondary">
                      Controle Restrito (Psicotrópico)
                    </Text>
                  </chakra.label>

                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                    _hover={{ borderColor: { base: 'brand.300', _dark: 'brand.700' } }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(exigeCadastroCompleto)} onCheckedChange={(details) => setExigeCadastroCompleto(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text as="span" fontSize="xs" fontWeight="medium" color="fg.secondary">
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
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                      _hover={{ borderColor: { base: 'brand.300', _dark: 'brand.700' } }}
                      transition="border-color 0.15s"
                      cursor="pointer"
                    >
                      <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(ativo)} onCheckedChange={(details) => setAtivo(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                      <Text as="span" fontSize="xs" fontWeight="medium" color="fg.secondary">
                        Categoria ativa no sistema
                      </Text>
                    </chakra.label>
                  )}
                </SimpleGrid>
              </Box>
            </chakra.form>
          </Stack>
        </Box>

        {/* Footer */}
        <HStack
          px={6}
          py={4}
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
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
            form="categoria-produto-form"
            disabled={loading || !nome.trim() || !sigla.trim()}
            px={5}
            py={2.5}
            h="auto"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="md"
            _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
            {paraEditar ? 'Salvar Alterações' : 'Cadastrar Categoria'}
          </Button>
        </HStack>
      </Flex>
    </Flex>
  );
}
