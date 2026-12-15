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
  chakra,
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
        maxH="88vh"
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
          <Box minW={0}>
            <HStack gap={2.5} mb={1} flexWrap="wrap">
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
              >
                VÍNCULO DE EXAMES • MEDDOCS
              </Text>
              <Badge
                px={2}
                py={0.5}
                rounded="sm"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                fontVariantNumeric="tabular-nums"
                letterSpacing="0.06em"
                textTransform="uppercase"
                bg={{ base: 'brand.50', _dark: 'brand.900/40' }}
                color={swissAccent}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              >
                {examesAssociados.length} {examesAssociados.length === 1 ? 'exame' : 'exames'}
              </Badge>
            </HStack>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Exames do Tipo
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5} truncate>
              {tipoExame.nome}
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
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

        {/* Área de Associação e Criação */}
        <Box px={6} py={4} bg={swissSubtle} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          <Stack gap={3}>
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
                Associar exame existente
              </chakra.label>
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
                    <Text fontWeight="600" fontSize="sm" color={swissFgPrimary}>
                      {item.nome}
                    </Text>
                    {item.descricao && (
                      <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                        {item.descricao}
                      </Text>
                    )}
                  </Box>
                )}
              />
            </Box>

            <Box>
              <chakra.button
                type="button"
                display="inline-flex"
                alignItems="center"
                gap={1.5}
                bg="transparent"
                p={0}
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                color={swissAccent}
                cursor="pointer"
                _hover={{ color: swissInkHover }}
                onClick={() => setMostrarFormCriar(!mostrarFormCriar)}
              >
                <Icon icon={mostrarFormCriar ? 'lucide:chevron-up' : 'lucide:plus-circle'} width={14} height={14} />
                <span>Criar novo exame e associar a este tipo</span>
              </chakra.button>

              {mostrarFormCriar && (
                <HStack mt={2.5} gap={2}>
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
                    flex={1}
                    h="36px"
                    px={3}
                    fontSize="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    rounded="sm"
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
                    _disabled={{ opacity: 0.5 }}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                  <Button
                    type="button"
                    onClick={handleCriarEAssociar}
                    disabled={isSalvando || novoExameNome.trim().length < 2}
                    h="36px"
                    px={4}
                    bg={swissInk}
                    _hover={{ bg: swissInkHover }}
                    _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                    color="white"
                    rounded="sm"
                    fontWeight="600"
                    fontSize="xs"
                    gap={1.5}
                    cursor="pointer"
                    flexShrink={0}
                  >
                    {isSalvando ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:plus" width={14} height={14} />}
                    Criar
                  </Button>
                </HStack>
              )}
            </Box>
          </Stack>
        </Box>

        {/* Lista de Exames Associados */}
        <Box flex="1" overflowY="auto" px={6} py={4}>
          <Flex align="center" justify="space-between" gap={3} mb={3}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              textTransform="uppercase"
              letterSpacing="0.14em"
              color={swissFgMuted}
            >
              Exames associados
            </Text>
            {examesAssociados.length > 3 && (
              <Box position="relative">
                <Flex
                  position="absolute"
                  left={2.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color={swissFgMuted}
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={13} height={13} />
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
                  h="32px"
                  fontSize="xs"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  rounded="sm"
                  w={48}
                  color={swissFgPrimary}
                  _placeholder={{ color: swissFgMuted }}
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>
            )}
          </Flex>

          {loading ? (
            <VStack justify="center" py={12} gap={2.5}>
              <Spinner size="md" color={swissAccent} />
              <Text fontSize="11px" fontFamily="mono" textTransform="uppercase" letterSpacing="0.1em" color={swissFgMuted}>
                Carregando exames...
              </Text>
            </VStack>
          ) : examesAssociados.length === 0 ? (
            <VStack textAlign="center" py={12} gap={2} color={swissFgMuted}>
              <Flex
                w={10}
                h={10}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                align="center"
                justify="center"
                mb={1}
              >
                <Icon icon="lucide:inbox" width={20} height={20} />
              </Flex>
              <Text fontSize="sm" fontWeight="600" color={swissFgSecondary}>
                Nenhum exame associado a este tipo
              </Text>
              <Text fontSize="xs" color={swissFgMuted}>
                Use o buscador acima para adicionar exames existentes ou crie um novo.
              </Text>
            </VStack>
          ) : examesFiltrados.length === 0 ? (
            <VStack textAlign="center" py={8} gap={2} color={swissFgMuted}>
              <Box opacity={0.5}>
                <Icon icon="lucide:search-x" width={28} height={28} />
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
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  rounded="sm"
                  px={3.5}
                  py={2.5}
                  _hover={{ borderColor: swissBorderStrong }}
                  transition="border-color 0.15s ease"
                >
                  <Box minW={0} flex={1}>
                    <Text fontWeight="600" fontSize="sm" color={swissFgPrimary} truncate>
                      {exame.nome}
                    </Text>
                    {exame.descricao && (
                      <Text fontSize="xs" color={swissFgMuted} truncate mt={0.5}>
                        {exame.descricao}
                      </Text>
                    )}
                  </Box>
                  <IconButton
                    type="button"
                    aria-label="Remover associação"
                    title="Remover associação"
                    size="xs"
                    h="28px"
                    w="28px"
                    variant="ghost"
                    rounded="sm"
                    color={swissFgMuted}
                    disabled={processando === exame.id}
                    flexShrink={0}
                    cursor="pointer"
                    _hover={{ color: { base: 'rose.600', _dark: 'rose.400' }, bg: swissSurface }}
                    _disabled={{ opacity: 0.5 }}
                    onClick={() => handleRemoverExame(exame.id)}
                  >
                    {processando === exame.id ? (
                      <Spinner size="xs" color="rose.500" />
                    ) : (
                      <Icon icon="lucide:unlink" width={15} height={15} />
                    )}
                  </IconButton>
                </Flex>
              ))}
            </Stack>
          )}
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify={!loading && examesFiltrados.length > 0 ? 'space-between' : 'flex-end'}
          gap={3}
          flexShrink={0}
          flexWrap="wrap"
        >
          {!loading && examesFiltrados.length > 0 && (
            <Pagination
              paginaAtual={paginaAssociados}
              totalPaginas={totalPaginas}
              totalRegistros={examesFiltrados.length}
              onPageChange={setPaginaAssociados}
            />
          )}
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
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
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
