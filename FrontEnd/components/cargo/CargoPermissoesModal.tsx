'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  Checkbox,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { roleService } from '@/services/roleService';
import { permissaoService } from '@/services/permissaoService';
import { Role } from '@/types/accounts/auth';
import { Icon } from '@iconify/react';

export interface CargoPermissoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: Role | null;
  onSuccess: () => void;
}

export function CargoPermissoesModal({
  isOpen,
  onClose,
  role,
  onSuccess,
}: CargoPermissoesModalProps) {
  const [todasPermissoes, setTodasPermissoes] = useState<any[]>([]);
  const [permissoesSelecionadasIds, setPermissoesSelecionadasIds] = useState<number[]>([]);
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'TODAS' | 'ATIVAS'>('TODAS');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && role) {
      setBusca('');
      setFiltroStatus('TODAS');
      carregarDados();
    }
  }, [isOpen, role]);

  const carregarDados = async () => {
    setIsLoading(true);
    try {
      const resPermissoes = await permissaoService.listar(0, 500);
      setTodasPermissoes(resPermissoes.dados || resPermissoes);

      const selecionadas = (role?.permissoes || [])
        .map((p: any) => p.id)
        .filter((id: any) => typeof id === 'number');

      setPermissoesSelecionadasIds(selecionadas);
    } catch {
      toast.error('Erro ao carregar os dados.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !role) return null;

  const termoBusca = busca.trim().toLowerCase();

  const permissoesFiltradas = todasPermissoes.filter((perm: any) => {
    const matchBusca =
      !termoBusca ||
      perm.nome?.toLowerCase().includes(termoBusca) ||
      perm.descricao?.toLowerCase().includes(termoBusca);
    const matchStatus =
      filtroStatus === 'TODAS' || permissoesSelecionadasIds.includes(perm.id);
    return matchBusca && matchStatus;
  });

  const permissoesAgrupadas = permissoesFiltradas.reduce((acc: Record<string, any[]>, perm: any) => {
    const entidade = perm.nome.includes(':') ? perm.nome.split(':')[0] : 'Geral';
    if (!acc[entidade]) acc[entidade] = [];
    acc[entidade].push(perm);
    return acc;
  }, {});

  const entidadesOrdenadas = Object.keys(permissoesAgrupadas).sort();

  const toggleFolder = (entidade: string) =>
    setOpenFolders((prev) => ({ ...prev, [entidade]: !prev[entidade] }));

  const expandirTodas = () => {
    const todasAbertas = entidadesOrdenadas.every((e) => openFolders[e]);
    const novoEstado: Record<string, boolean> = {};
    entidadesOrdenadas.forEach((e) => {
      novoEstado[e] = !todasAbertas;
    });
    setOpenFolders(novoEstado);
  };

  const handleCheckboxChange = (permId: number) => {
    setPermissoesSelecionadasIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId],
    );
  };

  const toggleModuloInteiro = (permissoesDoModulo: any[]) => {
    const idsModulo = permissoesDoModulo.map((p) => p.id);
    const todasMarcadas = idsModulo.every((id) => permissoesSelecionadasIds.includes(id));

    if (todasMarcadas) {
      setPermissoesSelecionadasIds((prev) => prev.filter((id) => !idsModulo.includes(id)));
    } else {
      setPermissoesSelecionadasIds((prev) => Array.from(new Set([...prev, ...idsModulo])));
    }
  };

  const handleSalvar = async () => {
    setIsSaving(true);
    try {
      const payloadLimpo = permissoesSelecionadasIds.filter((id) => typeof id === 'number');
      await roleService.atualizarPermissoes(role.id, payloadLimpo);
      toast.success('Permissões do cargo atualizadas!');
      onSuccess();
      onClose();
    } catch {
      toast.error('Erro ao salvar.');
    } finally {
      setIsSaving(false);
    }
  };

  const todasExpandidas =
    entidadesOrdenadas.length > 0 && entidadesOrdenadas.every((e) => openFolders[e]);

  const totalModulos = Object.keys(
    todasPermissoes.reduce((acc: Record<string, boolean>, p: any) => {
      const ent = p.nome.includes(':') ? p.nome.split(':')[0] : 'Geral';
      acc[ent] = true;
      return acc;
    }, {}),
  ).length;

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
        direction="column"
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
              MATRIZ RBAC • HERANÇA DE CARGO
            </Text>
            <HStack gap={2.5} flexWrap="wrap" align="center">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Permissões do Cargo
              </Heading>
              <Badge
                px={2}
                py={0.5}
                rounded="sm"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.35)' }}
                bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.14)' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
              >
                {role.nome}
              </Badge>
            </HStack>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Herdadas automaticamente por todos os usuários deste cargo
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
              columns={{ base: 1, sm: 3 }}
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
                  Módulos
                </Text>
                <Text
                  fontSize="xl"
                  fontWeight="700"
                  color={swissFgPrimary}
                  fontVariantNumeric="tabular-nums"
                  mt={0.5}
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {totalModulos}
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
                  Catálogo total
                </Text>
                <Text
                  fontSize="xl"
                  fontWeight="700"
                  color={swissFgPrimary}
                  fontVariantNumeric="tabular-nums"
                  mt={0.5}
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {todasPermissoes.length}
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
                  Ativas no cargo
                </Text>
                <Text
                  fontSize="xl"
                  fontWeight="700"
                  color={swissAccent}
                  fontVariantNumeric="tabular-nums"
                  mt={0.5}
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {permissoesSelecionadasIds.length}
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

                  <HStack gap={2}>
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
                          { id: 'ATIVAS', label: `Ativas (${permissoesSelecionadasIds.length})` },
                        ] as const
                      ).map((opt) => (
                        <chakra.button
                          key={opt.id}
                          type="button"
                          onClick={() => setFiltroStatus(opt.id)}
                          px={2.5}
                          py={1}
                          rounded="xs"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          textTransform="uppercase"
                          bg={filtroStatus === opt.id ? swissInk : 'transparent'}
                          color={filtroStatus === opt.id ? 'white' : swissFgMuted}
                          cursor="pointer"
                          transition="all 0.15s ease"
                          _hover={filtroStatus === opt.id ? undefined : { color: swissFgPrimary }}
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
                      const ativasNaPasta = permissoesDestaEntidade.filter((p: any) =>
                        permissoesSelecionadasIds.includes(p.id),
                      ).length;
                      const todasDaPastaAtivas =
                        permissoesDestaEntidade.length > 0 &&
                        ativasNaPasta === permissoesDestaEntidade.length;

                      return (
                        <Box
                          key={entidade}
                          borderWidth="1px"
                          borderColor={swissBorder}
                          rounded="sm"
                          overflow="hidden"
                        >
                          <Flex
                            px={4}
                            py={2.5}
                            align="center"
                            justify="space-between"
                            gap={2}
                            bg={isExpanded ? swissSubtle : swissSurface}
                          >
                            <chakra.button
                              type="button"
                              onClick={() => toggleFolder(entidade)}
                              display="flex"
                              flex={1}
                              alignItems="center"
                              gap={2.5}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              textAlign="left"
                            >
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
                            </chakra.button>

                            <HStack gap={2}>
                              {isExpanded && (
                                <Button
                                  type="button"
                                  size="2xs"
                                  variant="outline"
                                  onClick={() => toggleModuloInteiro(permissoesDestaEntidade)}
                                  rounded="sm"
                                  bg={swissSurface}
                                  borderColor={swissBorder}
                                  color={swissFgSecondary}
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  textTransform="uppercase"
                                  letterSpacing="0.05em"
                                  cursor="pointer"
                                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                                >
                                  {todasDaPastaAtivas ? 'Desmarcar' : 'Marcar tudo'}
                                </Button>
                              )}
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
                              <IconButton
                                type="button"
                                variant="ghost"
                                size="2xs"
                                rounded="sm"
                                color={swissFgMuted}
                                cursor="pointer"
                                aria-label="Alternar"
                                onClick={() => toggleFolder(entidade)}
                              >
                                <Icon
                                  icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                                  width={15}
                                  height={15}
                                />
                              </IconButton>
                            </HStack>
                          </Flex>

                          {isExpanded && (
                            <Box p={3} borderTopWidth="1px" borderColor={swissBorder} bg={swissSurface}>
                              <SimpleGrid columns={{ base: 1, md: 2 }} gap={2}>
                                {permissoesDestaEntidade.map((perm: any) => {
                                  const isChecked = permissoesSelecionadasIds.includes(perm.id);
                                  const nomeExibicao = perm.nome.includes(':')
                                    ? perm.nome.split(':').slice(1).join(':')
                                    : perm.nome;

                                  return (
                                    <chakra.label
                                      key={perm.id}
                                      display="flex"
                                      alignItems="flex-start"
                                      gap={2.5}
                                      p={2.5}
                                      rounded="sm"
                                      borderWidth="1px"
                                      cursor="pointer"
                                      bg={
                                        isChecked
                                          ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.1)' }
                                          : swissSurface
                                      }
                                      borderColor={
                                        isChecked
                                          ? { base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.35)' }
                                          : swissBorder
                                      }
                                    >
                                      <Checkbox.Root
                                        colorPalette="brand"
                                        size="sm"
                                        as="span"
                                        checked={Boolean(isChecked)}
                                        onCheckedChange={() => handleCheckboxChange(perm.id)}
                                        mt={0.5}
                                      >
                                        <Checkbox.HiddenInput />
                                        <Checkbox.Control cursor="pointer" />
                                      </Checkbox.Root>
                                      <Box minW={0} flex={1}>
                                        <HStack gap={1.5} align="center">
                                          <Text
                                            fontSize="xs"
                                            fontWeight="600"
                                            fontFamily="mono"
                                            color={swissFgPrimary}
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
            {permissoesSelecionadasIds.length} permissões selecionadas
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
              {isSaving ? 'Salvando...' : 'Salvar permissões'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
