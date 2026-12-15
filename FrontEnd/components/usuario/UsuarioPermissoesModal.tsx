'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { usuarioService } from '@/services/usuarioService';
import { permissaoService } from '@/services/permissaoService';
import toast from 'react-hot-toast';
import { Usuario } from '@/types/accounts/auth';
import { Icon } from '@iconify/react';

interface UsuarioPermissoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  usuario: Usuario | null;
}

export function UsuarioPermissoesModal({
  isOpen,
  onClose,
  usuario,
}: UsuarioPermissoesModalProps) {
  const [todasPermissoesSistema, setTodasPermissoesSistema] = useState<any[]>([]);
  const [permissoesDiretasIds, setPermissoesDiretasIds] = useState<number[]>([]);
  const [permissoesNegadasIds, setPermissoesNegadasIds] = useState<number[]>([]);
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [busca, setBusca] = useState('');
  const [filtroOrigem, setFiltroOrigem] = useState<'TODAS' | 'DIRETAS' | 'HERDADAS' | 'REVOGADAS'>('TODAS');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && usuario) {
      setBusca('');
      setFiltroOrigem('TODAS');
      carregarDados();
    }
  }, [isOpen, usuario]);

  const carregarDados = async () => {
    setIsLoading(true);
    try {
      const permissoes = await permissaoService.listar(0, 500);
      setTodasPermissoesSistema(permissoes.dados);

      const diretas = (usuario?.permissoes_diretas || [])
        .map((p: any) => p.id)
        .filter((id: any) => typeof id === 'number');

      const negadas = (usuario?.permissoes_negadas || [])
        .map((p: any) => p.id)
        .filter((id: any) => typeof id === 'number');

      setPermissoesDiretasIds(diretas);
      setPermissoesNegadasIds(negadas);
    } catch {
      toast.error('Erro ao carregar permissões do sistema.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !usuario) return null;

  const permissoesRoleIds = usuario.role?.permissoes?.map((p: any) => p.id) || [];
  const termoBusca = busca.trim().toLowerCase();

  const permissoesFiltradas = todasPermissoesSistema.filter((perm: any) => {
    const matchBusca =
      !termoBusca ||
      perm.nome?.toLowerCase().includes(termoBusca) ||
      perm.descricao?.toLowerCase().includes(termoBusca);

    const isInherited = permissoesRoleIds.includes(perm.id);
    const isDirect = permissoesDiretasIds.includes(perm.id);
    const isDenied = permissoesNegadasIds.includes(perm.id);

    const matchOrigem =
      filtroOrigem === 'TODAS' ||
      (filtroOrigem === 'DIRETAS' && isDirect) ||
      (filtroOrigem === 'HERDADAS' && isInherited && !isDenied) ||
      (filtroOrigem === 'REVOGADAS' && isDenied);

    return matchBusca && matchOrigem;
  });

  const permissoesAgrupadas = permissoesFiltradas.reduce((acc: Record<string, any[]>, perm: any) => {
    const nome = perm.nome;
    const entidade = nome.includes(':') ? nome.split(':')[0] : 'Geral';
    if (!acc[entidade]) acc[entidade] = [];
    acc[entidade].push(perm);
    return acc;
  }, {});

  const entidadesOrdenadas = Object.keys(permissoesAgrupadas).sort();

  const toggleFolder = (entidade: string) => {
    setOpenFolders((prev) => ({ ...prev, [entidade]: !prev[entidade] }));
  };

  const expandirTodas = () => {
    const todasAbertas = entidadesOrdenadas.every((e) => openFolders[e]);
    const novoEstado: Record<string, boolean> = {};
    entidadesOrdenadas.forEach((e) => {
      novoEstado[e] = !todasAbertas;
    });
    setOpenFolders(novoEstado);
  };

  const handleCheckboxChange = (permId: number, isInherited: boolean) => {
    if (isInherited) {
      setPermissoesNegadasIds((prev) =>
        prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId],
      );
      setPermissoesDiretasIds((prev) => prev.filter((id) => id !== permId));
    } else {
      setPermissoesDiretasIds((prev) =>
        prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId],
      );
      setPermissoesNegadasIds((prev) => prev.filter((id) => id !== permId));
    }
  };

  const handleSalvar = async () => {
    setIsSaving(true);
    try {
      const payloadDiretas = permissoesDiretasIds.filter((id) => typeof id === 'number');
      const payloadNegadas = permissoesNegadasIds.filter((id) => typeof id === 'number');
      await usuarioService.atualizarPermissoesDiretas(usuario.id, payloadDiretas, payloadNegadas);
      toast.success('Permissões atualizadas com sucesso!');
      onClose();
    } catch {
      toast.error('Erro ao salvar as permissões.');
    } finally {
      setIsSaving(false);
    }
  };

  const negadasSet = new Set(permissoesNegadasIds);
  const totalEfetivas = Array.from(new Set([...permissoesRoleIds, ...permissoesDiretasIds])).filter(
    (id) => !negadasSet.has(id),
  ).length;
  const todasExpandidas =
    entidadesOrdenadas.length > 0 && entidadesOrdenadas.every((e) => openFolders[e]);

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
      inset={0}
      zIndex={180}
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
        maxW="4xl"
        maxH="90vh"
        direction="column"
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
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              CONTROLE GRANULAR • ALLOW / DENY
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              truncate
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Permissões de Exceção
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5} truncate>
              {usuario.nome} • Cargo: {usuario.role?.nome || 'Base'}
            </Text>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={4}>
            {/* Faixa de KPIs contínua 1px */}
            <SimpleGrid
              columns={{ base: 2, sm: 4 }}
              gap="1px"
              bg={swissBorder}
              borderWidth="1px"
              borderColor={swissBorder}
              rounded="sm"
              overflow="hidden"
            >
              <Box px={4} py={3} bg={swissSurface}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                >
                  Herdadas do cargo
                </Text>
                <Text
                  fontSize="xl"
                  fontWeight="700"
                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  fontVariantNumeric="tabular-nums"
                  mt={0.5}
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {permissoesRoleIds.length}
                </Text>
              </Box>
              <Box px={4} py={3} bg={swissSurface}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                >
                  Concessões diretas
                </Text>
                <Text
                  fontSize="xl"
                  fontWeight="700"
                  color={swissAccent}
                  fontVariantNumeric="tabular-nums"
                  mt={0.5}
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {permissoesDiretasIds.length}
                </Text>
              </Box>
              <Box px={4} py={3} bg={swissSurface}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                >
                  Revogadas (DENY)
                </Text>
                <Text
                  fontSize="xl"
                  fontWeight="700"
                  color={{ base: 'rose.600', _dark: 'rose.400' }}
                  fontVariantNumeric="tabular-nums"
                  mt={0.5}
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {permissoesNegadasIds.length}
                </Text>
              </Box>
              <Box px={4} py={3} bg={swissSurface}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                >
                  Total efetivo
                </Text>
                <Text
                  fontSize="xl"
                  fontWeight="700"
                  color={swissFgPrimary}
                  fontVariantNumeric="tabular-nums"
                  mt={0.5}
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {totalEfetivas}
                </Text>
              </Box>
            </SimpleGrid>

            {isLoading ? (
              <Flex direction="column" align="center" justify="center" py={12} gap={2}>
                <Spinner size="md" color={swissAccent} />
                <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                  Carregando permissões...
                </Text>
              </Flex>
            ) : (
              <Stack gap={3}>
                <Flex direction={{ base: 'column', sm: 'row' }} gap={2} align={{ sm: 'center' }} justify="space-between">
                  <Box position="relative" flex={1}>
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color={swissFgMuted}
                      pointerEvents="none"
                      display="inline-flex"
                    >
                      <Icon icon="lucide:search" width={14} height={14} />
                    </Box>
                    <Input
                      type="text"
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      placeholder="Buscar módulo ou permissão..."
                      h="36px"
                      pl={8}
                      rounded="sm"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      color={swissFgPrimary}
                      fontSize="xs"
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>

                  <HStack gap={2} flexWrap="wrap">
                    <HStack
                      p={0.5}
                      rounded="sm"
                      bg={swissSubtle}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      gap={0.5}
                    >
                      {(
                        [
                          { id: 'TODAS', label: 'Todas' },
                          { id: 'DIRETAS', label: `Diretas (${permissoesDiretasIds.length})` },
                          {
                            id: 'HERDADAS',
                            label: `Herdadas (${permissoesRoleIds.length - permissoesNegadasIds.filter((id) => permissoesRoleIds.includes(id)).length})`,
                          },
                          { id: 'REVOGADAS', label: `Revogadas (${permissoesNegadasIds.length})` },
                        ] as const
                      ).map((opt) => (
                        <chakra.button
                          key={opt.id}
                          type="button"
                          onClick={() => setFiltroOrigem(opt.id)}
                          px={2.5}
                          py={1}
                          rounded="xs"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          textTransform="uppercase"
                          bg={filtroOrigem === opt.id ? swissInk : 'transparent'}
                          color={filtroOrigem === opt.id ? 'white' : swissFgMuted}
                          cursor="pointer"
                          transition="all 0.15s ease"
                          _hover={filtroOrigem === opt.id ? undefined : { color: swissFgPrimary }}
                        >
                          {opt.label}
                        </chakra.button>
                      ))}
                    </HStack>

                    {entidadesOrdenadas.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        h="34px"
                        px={3}
                        rounded="sm"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        cursor="pointer"
                        _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                        onClick={expandirTodas}
                      >
                        {todasExpandidas ? 'Recolher' : 'Expandir'}
                      </Button>
                    )}
                  </HStack>
                </Flex>

                {entidadesOrdenadas.length === 0 ? (
                  <Box
                    py={10}
                    textAlign="center"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    rounded="sm"
                  >
                    <Text fontSize="xs" color={swissFgMuted}>
                      Nenhuma permissão encontrada.
                    </Text>
                  </Box>
                ) : (
                  <Stack gap={2}>
                    {entidadesOrdenadas.map((entidade) => {
                      const isExpanded = Boolean(openFolders[entidade]) || termoBusca.length > 0;
                      const permissoesDestaEntidade = permissoesAgrupadas[entidade];
                      const ativasNaPasta = permissoesDestaEntidade.filter(
                        (p: any) =>
                          (permissoesRoleIds.includes(p.id) && !negadasSet.has(p.id)) ||
                          permissoesDiretasIds.includes(p.id),
                      ).length;

                      return (
                        <Box
                          key={entidade}
                          borderWidth="1px"
                          borderColor={swissBorder}
                          rounded="sm"
                          overflow="hidden"
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => toggleFolder(entidade)}
                            w="full"
                            px={4}
                            py={2.5}
                            h="auto"
                            rounded="none"
                            justifyContent="space-between"
                            bg={isExpanded ? swissSubtle : swissSurface}
                            _hover={{ bg: swissSubtle }}
                            cursor="pointer"
                          >
                            <HStack gap={2.5}>
                              <Box color={swissAccent} display="inline-flex">
                                <Icon icon="lucide:folder-key" width={15} height={15} />
                              </Box>
                              <Text
                                fontSize="11px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.08em"
                                color={swissFgPrimary}
                                textTransform="uppercase"
                              >
                                {entidade}
                              </Text>
                            </HStack>
                            <HStack gap={2}>
                              <Badge
                                px={2}
                                py={0.5}
                                rounded="sm"
                                fontSize="11px"
                                fontWeight="700"
                                fontVariantNumeric="tabular-nums"
                                bg={swissSurface}
                                borderWidth="1px"
                                borderColor={swissBorder}
                                color={swissFgSecondary}
                                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                              >
                                {ativasNaPasta}/{permissoesDestaEntidade.length}
                              </Badge>
                              <Box color={swissFgMuted} display="inline-flex">
                                <Icon
                                  icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                                  width={15}
                                  height={15}
                                />
                              </Box>
                            </HStack>
                          </Button>

                          {isExpanded && (
                            <Box p={3} borderTopWidth="1px" borderColor={swissBorder} bg={swissSurface}>
                              <SimpleGrid columns={{ base: 1, md: 2 }} gap={2}>
                                {permissoesDestaEntidade.map((perm: any) => {
                                  const isInherited = permissoesRoleIds.includes(perm.id);
                                  const isDirect = permissoesDiretasIds.includes(perm.id);
                                  const isDenied = negadasSet.has(perm.id);
                                  const isEffectivelyActive = (isInherited && !isDenied) || isDirect;
                                  const nomeExibicao = perm.nome.includes(':')
                                    ? perm.nome.split(':').slice(1).join(':')
                                    : perm.nome;

                                  return (
                                    <chakra.label
                                      key={perm.id}
                                      display="flex"
                                      alignItems="flex-start"
                                      justifyContent="space-between"
                                      gap={2.5}
                                      p={2.5}
                                      rounded="sm"
                                      borderWidth="1px"
                                      borderColor={
                                        isDenied
                                          ? { base: 'rose.300', _dark: 'rgba(244, 63, 94, 0.45)' }
                                          : isInherited
                                            ? { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }
                                            : isDirect
                                              ? { base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.35)' }
                                              : swissBorder
                                      }
                                      bg={
                                        isDenied
                                          ? { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.1)' }
                                          : isInherited
                                            ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.1)' }
                                            : isDirect
                                              ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.1)' }
                                              : swissSurface
                                      }
                                      cursor="pointer"
                                      title={
                                        isInherited
                                          ? isDenied
                                            ? 'Clique para restaurar esta permissão herdada do cargo'
                                            : 'Clique para revogar (DENY) esta permissão herdada do cargo'
                                          : 'Clique para conceder ou remover esta permissão direta'
                                      }
                                    >
                                      <Flex align="flex-start" gap={2.5} minW={0}>
                                        <Checkbox.Root
                                          colorPalette={isDenied ? 'rose' : 'brand'}
                                          size="sm"
                                          as="span"
                                          checked={Boolean(isEffectivelyActive)}
                                          onCheckedChange={() => handleCheckboxChange(perm.id, isInherited)}
                                          mt={0.5}
                                        >
                                          <Checkbox.HiddenInput />
                                          <Checkbox.Control cursor="pointer" />
                                        </Checkbox.Root>
                                        <Box minW={0}>
                                          <HStack gap={1.5} align="center">
                                            <Text
                                              fontSize="xs"
                                              fontWeight="600"
                                              fontFamily="mono"
                                              color={isDenied ? swissFgMuted : swissFgPrimary}
                                              textDecoration={isDenied ? 'line-through' : 'none'}
                                              truncate
                                            >
                                              {nomeExibicao}
                                            </Text>
                                            {perm.ativo === false && (
                                              <Badge
                                                px={1.5}
                                                py={0.5}
                                                rounded="sm"
                                                fontSize="9px"
                                                fontFamily="mono"
                                                fontWeight="700"
                                                textTransform="uppercase"
                                                bg={{ base: 'rose.100', _dark: 'rgba(244, 63, 94, 0.2)' }}
                                                color={{ base: 'rose.700', _dark: 'rose.300' }}
                                                flexShrink={0}
                                              >
                                                Inativa
                                              </Badge>
                                            )}
                                          </HStack>
                                          <Text fontSize="11px" color={swissFgMuted} truncate>
                                            {perm.descricao || perm.nome}
                                          </Text>
                                        </Box>
                                      </Flex>
                                      {isDenied && (
                                        <Badge
                                          px={1.5}
                                          py={0.5}
                                          rounded="sm"
                                          fontSize="9px"
                                          fontFamily="mono"
                                          fontWeight="700"
                                          textTransform="uppercase"
                                          bg={{ base: 'rose.100', _dark: 'rgba(244, 63, 94, 0.2)' }}
                                          color={{ base: 'rose.800', _dark: 'rose.300' }}
                                          flexShrink={0}
                                        >
                                          Revogada
                                        </Badge>
                                      )}
                                      {isInherited && !isDenied && (
                                        <Badge
                                          px={1.5}
                                          py={0.5}
                                          rounded="sm"
                                          fontSize="9px"
                                          fontFamily="mono"
                                          fontWeight="700"
                                          textTransform="uppercase"
                                          bg={{ base: 'emerald.100', _dark: 'rgba(16, 185, 129, 0.2)' }}
                                          color={{ base: 'emerald.800', _dark: 'emerald.300' }}
                                          flexShrink={0}
                                        >
                                          Herdada
                                        </Badge>
                                      )}
                                      {isDirect && !isInherited && !isDenied && (
                                        <Badge
                                          px={1.5}
                                          py={0.5}
                                          rounded="sm"
                                          fontSize="9px"
                                          fontFamily="mono"
                                          fontWeight="700"
                                          textTransform="uppercase"
                                          bg={{ base: 'brand.100', _dark: 'rgba(59, 130, 246, 0.2)' }}
                                          color={{ base: 'brand.800', _dark: 'brand.300' }}
                                          flexShrink={0}
                                        >
                                          Direta
                                        </Badge>
                                      )}
                                    </chakra.label>
                                  );
                                })}
                              </SimpleGrid>
                            </Box>
                          )}
                        </Box>
                      );
                    })}
                  </Stack>
                )}
              </Stack>
            )}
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
            Clique em herdadas para revogar (DENY)
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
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
              type="button"
              onClick={handleSalvar}
              disabled={isLoading || isSaving}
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
            >
              {isSaving ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:save" width={14} height={14} />}
              {isSaving ? 'Salvando...' : 'Aplicar alterações'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
