'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';

import { exameService } from '@/services/exameService';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { Pagination } from '@/components/Pagination';

import { TipoExame } from '@/types/assistencial/fichaExame';
import { Exame } from '@/types/assistencial/clinico';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface ExamesTipoExameModalProps {
  isOpen: boolean;
  onClose: () => void;
  tipoExame: TipoExame | null;
}

function extrairMensagemErro(error: unknown): string {
  const detail = (error as AxiosError<ErrorResponse>).response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((e) => e.msg).join(', ');
  if (typeof detail === 'string') return detail;
  return 'Erro inesperado.';
}

const ITENS_POR_PAGINA = 10;

export function ExamesTipoExameModal({ isOpen, onClose, tipoExame }: ExamesTipoExameModalProps) {
  const [examesAssociados, setExamesAssociados] = useState<Exame[]>([]);
  const [todosExames, setTodosExames] = useState<Exame[]>([]);
  const [loading, setLoading] = useState(true);
  const [processando, setProcessando] = useState<number | null>(null);

  const [mostrarFormCriar, setMostrarFormCriar] = useState(false);
  const [isSalvando, setIsSalvando] = useState(false);
  const [novoExameNome, setNovoExameNome] = useState('');
  const [filtroAssociados, setFiltroAssociados] = useState('');
  const [paginaAssociados, setPaginaAssociados] = useState(1);

  const carregarExamesAssociados = useCallback(async () => {
    if (!tipoExame) return;
    try {
      setLoading(true);
      const res = await exameService.listar(0, 3000, undefined, undefined, tipoExame.id);
      setExamesAssociados(res.dados);
    } catch {
      toast.error('Erro ao carregar exames associados.');
    } finally {
      setLoading(false);
    }
  }, [tipoExame]);

  const carregarTodosExames = useCallback(async () => {
    try {
      const res = await exameService.listar(0, 1000, undefined, true);
      setTodosExames(res.dados);
    } catch {
      console.error('Erro ao carregar exames.');
    }
  }, []);

  useEffect(() => {
    if (isOpen && tipoExame) {
      setFiltroAssociados('');
      setNovoExameNome('');
      setMostrarFormCriar(false);
      setIsSalvando(false);
      setPaginaAssociados(1);
      carregarExamesAssociados();
      carregarTodosExames();
    }
  }, [isOpen, tipoExame, carregarExamesAssociados, carregarTodosExames]);

  const handleAdicionarExame = async (exameId: string) => {
    if (!tipoExame) return;
    const id = Number(exameId);
    setProcessando(id);
    try {
      await exameService.atualizar(id, { tipo_exame_id: tipoExame.id });
      toast.success('Exame associado!');
      await Promise.all([carregarExamesAssociados(), carregarTodosExames()]);
    } catch (error) {
      toast.error(extrairMensagemErro(error));
    } finally {
      setProcessando(null);
    }
  };

  const handleRemoverExame = async (exameId: number) => {
    setProcessando(exameId);
    try {
      await exameService.atualizar(exameId, { tipo_exame_id: null });
      toast.success('Exame desassociado!');
      await Promise.all([carregarExamesAssociados(), carregarTodosExames()]);
    } catch (error) {
      toast.error(extrairMensagemErro(error));
    } finally {
      setProcessando(null);
    }
  };

  const handleCriarEAssociar = async () => {
    if (!tipoExame) return;
    const nome = novoExameNome.trim();
    if (nome.length < 2) {
      toast.error('Nome deve ter pelo menos 2 caracteres.');
      return;
    }

    setIsSalvando(true);
    try {
      const novoExame = await exameService.criar({
        nome,
        tipo_exame_id: tipoExame.id,
      });
      toast.success(`Exame "${novoExame.nome}" criado e associado!`);
      setNovoExameNome('');
      await Promise.all([carregarExamesAssociados(), carregarTodosExames()]);
    } catch (error) {
      toast.error(extrairMensagemErro(error));
    } finally {
      setIsSalvando(false);
    }
  };

  const examesDisponiveis = todosExames.filter(
    (e) => !examesAssociados.some((a) => a.id === e.id)
  );

  const examesFiltrados = filtroAssociados.trim()
    ? examesAssociados.filter((e) =>
        e.nome
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .includes(
            filtroAssociados
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
          )
      )
    : examesAssociados;

  const totalPaginas = Math.max(1, Math.ceil(examesFiltrados.length / ITENS_POR_PAGINA));
  const examesPaginados = examesFiltrados.slice(
    (paginaAssociados - 1) * ITENS_POR_PAGINA,
    paginaAssociados * ITENS_POR_PAGINA
  );

  useEffect(() => {
    if (paginaAssociados > totalPaginas) {
      setPaginaAssociados(totalPaginas);
    }
  }, [paginaAssociados, totalPaginas]);

  if (!isOpen || !tipoExame) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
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
        maxH="85vh"
        overflow="hidden"
      >
        {/* Cabeçalho */}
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
              <Icon icon="material-symbols:radiology-outline" width={24} height={24} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Exames do Tipo
                </Heading>
                <Badge
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  textTransform="none"
                >
                  <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                  {examesAssociados.length} {examesAssociados.length === 1 ? 'exame' : 'exames'}
                </Badge>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5} fontWeight="medium">
                {tipoExame.nome}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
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

        {/* Área de Associação e Criação */}
        <Box px={6} pt={5} pb={4} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
          <Stack gap={3.5}>
            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Associar Exame Existente
              </Text>
              <BuscadorAutocomplete
                items={examesDisponiveis}
                placeholder={
                  examesDisponiveis.length === 0
                    ? 'Todos os exames já foram associados'
                    : 'Buscar exame cadastrado para associar...'
                }
                onSelect={handleAdicionarExame}
                renderItem={(item: Exame) => item.nome}
                renderOption={(item: Exame) => (
                  <Box>
                    <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                      {item.nome}
                    </Text>
                    {item.descricao && (
                      <Text fontSize="xs" color="fg.muted" mt={0.5}>
                        {item.descricao}
                      </Text>
                    )}
                  </Box>
                )}
              />
            </Box>

            <Box pt={1}>
              <Button
                type="button"
                variant="plain"
                p={0}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                _hover={{ color: { base: 'brand.700', _dark: 'brand.300' } }}
                onClick={() => setMostrarFormCriar(!mostrarFormCriar)}
              >
                <HStack gap={1.5}>
                  <Icon icon={mostrarFormCriar ? 'lucide:chevron-up' : 'lucide:plus-circle'} width={16} height={16} />
                  <Text>Criar novo exame e associar a este tipo</Text>
                </HStack>
              </Button>

              {mostrarFormCriar && (
                <HStack mt={3} gap={2}>
                  <Box position="relative" flex="1">
                    <Flex
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:flask-conical" width={16} height={16} />
                    </Flex>
                    <Input
                      type="text"
                      value={novoExameNome}
                      onChange={(e) => setNovoExameNome(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCriarEAssociar();
                        }
                      }}
                      placeholder="Nome do novo exame..."
                      disabled={isSalvando}
                      autoFocus
                      w="full"
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      h="auto"
                      fontSize="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: 'slate.800' }}
                      rounded="xl"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _disabled={{ opacity: 0.5 }}
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                  </Box>
                  <Button
                    type="button"
                    onClick={handleCriarEAssociar}
                    disabled={isSalvando || novoExameNome.trim().length < 2}
                    px={4}
                    py={2.5}
                    h="auto"
                    bg="brand.600"
                    _hover={{ bg: 'brand.700' }}
                    _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                    color="white"
                    rounded="xl"
                    fontWeight="semibold"
                    fontSize="sm"
                    shadow="md"
                    flexShrink={0}
                  >
                    <HStack gap={2}>
                      {isSalvando ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:plus" width={16} height={16} />}
                      <Text>Criar</Text>
                    </HStack>
                  </Button>
                </HStack>
              )}
            </Box>
          </Stack>
        </Box>

        {/* Lista de Exames Associados */}
        <Box flex="1" overflowY="auto" px={6} py={4}>
          <Flex align="center" justify="space-between" mb={3}>
            <Text fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Exames Associados
            </Text>
            {examesAssociados.length > 3 && (
              <Box position="relative">
                <Flex
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={14} height={14} />
                </Flex>
                <Input
                  type="text"
                  value={filtroAssociados}
                  onChange={(e) => {
                    setFiltroAssociados(e.target.value);
                    setPaginaAssociados(1);
                  }}
                  placeholder="Filtrar associados..."
                  pl={8}
                  pr={3}
                  py={1.5}
                  h="auto"
                  fontSize="xs"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  rounded="xl"
                  w={44}
                  color="fg.secondary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                />
              </Box>
            )}
          </Flex>

          {loading ? (
            <VStack justify="center" py={12} gap={2.5}>
              <Spinner size="md" color="brand.600" />
              <Text fontSize="xs" color="fg.muted">
                Carregando exames...
              </Text>
            </VStack>
          ) : examesAssociados.length === 0 ? (
            <VStack textAlign="center" py={12} gap={2} color="fg.muted">
              <Flex w={12} h={12} rounded="2xl" bg="bg.subtle" align="center" justify="center" mb={1}>
                <Icon icon="lucide:inbox" width={24} height={24} />
              </Flex>
              <Text fontSize="sm" fontWeight="semibold" color="fg.secondary">
                Nenhum exame associado a este tipo
              </Text>
              <Text fontSize="xs" color="fg.muted">
                Use o buscador acima para adicionar exames existentes ou crie um novo.
              </Text>
            </VStack>
          ) : examesFiltrados.length === 0 ? (
            <VStack textAlign="center" py={8} gap={2} color="fg.muted">
              <Box opacity={0.5}>
                <Icon icon="lucide:search-x" width={32} height={32} />
              </Box>
              <Text fontSize="xs" fontWeight="medium">
                Nenhum exame encontrado com esse filtro.
              </Text>
            </VStack>
          ) : (
            <Stack gap={2}>
              {examesPaginados.map((exame) => (
                <Flex
                  key={exame.id}
                  align="center"
                  justify="space-between"
                  gap={3}
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  px={4}
                  py={3}
                  _hover={{
                    bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.7)' },
                    borderColor: { base: 'brand.200', _dark: 'slate.700' },
                  }}
                  transition="all 0.15s"
                >
                  <HStack gap={3} minW={0}>
                    <Flex
                      w={8}
                      h={8}
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      rounded="lg"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon="healthicons:clinical-a" width={16} height={16} />
                    </Flex>
                    <Box minW={0}>
                      <Text fontWeight="semibold" fontSize="sm" color="fg.primary" truncate>
                        {exame.nome}
                      </Text>
                      {exame.descricao && (
                        <Text fontSize="xs" color="fg.muted" truncate mt={0.5}>
                          {exame.descricao}
                        </Text>
                      )}
                    </Box>
                  </HStack>
                  <IconButton
                    type="button"
                    aria-label="Remover associação"
                    title="Remover associação"
                    size="xs"
                    variant="ghost"
                    rounded="lg"
                    color="fg.muted"
                    disabled={processando === exame.id}
                    flexShrink={0}
                    _hover={{ color: { base: 'red.600', _dark: 'red.400' }, bg: 'bg.surface' }}
                    _disabled={{ opacity: 0.5 }}
                    onClick={() => handleRemoverExame(exame.id)}
                  >
                    {processando === exame.id ? (
                      <Spinner size="xs" color="red.500" />
                    ) : (
                      <Icon icon="lucide:unlink" width={16} height={16} />
                    )}
                  </IconButton>
                </Flex>
              ))}
            </Stack>
          )}
        </Box>

        {/* Paginação */}
        {!loading && examesFiltrados.length > 0 && (
          <Box px={5} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
            <Pagination
              paginaAtual={paginaAssociados}
              totalPaginas={totalPaginas}
              totalRegistros={examesFiltrados.length}
              onPageChange={setPaginaAssociados}
            />
          </Box>
        )}
      </Flex>
    </Flex>
  );
}
