'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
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
        .filter((id: any) => id !== undefined && id !== null && typeof id === 'number');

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

  const permissoesAgrupadas = permissoesFiltradas.reduce((acc: any, perm: any) => {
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
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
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
      const payloadLimpo = permissoesSelecionadasIds.filter(
        (id) => id !== undefined && id !== null && typeof id === 'number'
      );
      await roleService.atualizarPermissoes(role.id, payloadLimpo);
      toast.success('Permissões do Cargo atualizadas!');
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
    todasPermissoes.reduce((acc: any, p: any) => {
      const ent = p.nome.includes(':') ? p.nome.split(':')[0] : 'Geral';
      acc[ent] = true;
      return acc;
    }, {})
  ).length;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        overflow="hidden"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          gap={4}
          flexShrink={0}
        >
          <Flex align="center" gap={3.5} minW={0}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:shield-check" width={20} height={20} />
            </Flex>
            <Box minW={0}>
              <Flex wrap="wrap" align="center" gap={2}>
                <Heading
                  as="h2"
                  fontSize="md"
                  fontWeight="bold"
                  letterSpacing="tight"
                  color="fg.primary"
                  lineHeight="tight"
                >
                  Matriz de Permissões do Cargo
                </Heading>
                <Badge
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  textTransform="none"
                >
                  <Box
                    as="span"
                    w={1.5}
                    h={1.5}
                    rounded="full"
                    bg={{ base: 'blue.600', _dark: 'blue.400' }}
                  />
                  {role.nome}
                </Badge>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5} truncate>
                Defina as permissões base concedidas a todos os integrantes deste cargo
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="outline"
            w={9}
            h={9}
            minW={9}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            flexShrink={0}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box p={6} overflowY="auto" flex={1} minH={0}>
          <Stack gap={5}>
          {/* SUBCARD DE RESUMO E AVISO DE ESCOPO */}
          <Stack
            p={4}
            rounded="2xl"
            bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
            borderWidth="1px"
            borderColor="border.subtle"
            gap={3.5}
          >
            <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3}>
              <Box
                p={3}
                rounded="xl"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" justify="space-between" gap={1.5}>
                  <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                    Módulos do Sistema
                  </Text>
                  <Box color="fg.muted">
                    <Icon icon="lucide:layers" width={14} height={14} />
                  </Box>
                </Flex>
                <Text
                  fontSize="sm"
                  fontWeight="bold"
                  color="fg.primary"
                  mt={1}
                  fontVariantNumeric="tabular-nums"
                >
                  {totalModulos} módulos
                </Text>
              </Box>

              <Box
                p={3}
                rounded="xl"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" justify="space-between" gap={1.5}>
                  <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                    Catálogo Total
                  </Text>
                  <Box color="fg.muted">
                    <Icon icon="lucide:key-round" width={14} height={14} />
                  </Box>
                </Flex>
                <Text
                  fontSize="sm"
                  fontWeight="bold"
                  color="fg.primary"
                  mt={1}
                  fontVariantNumeric="tabular-nums"
                >
                  {todasPermissoes.length} permissões
                </Text>
              </Box>

              <Box
                p={3}
                rounded="xl"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" justify="space-between" gap={1.5}>
                  <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                    Ativas no Cargo
                  </Text>
                  <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                    <Icon icon="lucide:shield-check" width={14} height={14} />
                  </Box>
                </Flex>
                <Text
                  fontSize="sm"
                  fontWeight="bold"
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  mt={1}
                  fontVariantNumeric="tabular-nums"
                >
                  {permissoesSelecionadasIds.length} selecionadas
                </Text>
              </Box>
            </SimpleGrid>

            <Flex
              align="center"
              justify="space-between"
              gap={3}
              px={3.5}
              py={2.5}
              rounded="xl"
              borderWidth="1px"
              bg={{ base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(23, 37, 84, 0.3)' }}
              borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
              color={{ base: 'blue.800', _dark: 'blue.300' }}
            >
              <Flex align="center" gap={2.5} minW={0}>
                <Box
                  as="span"
                  w={2.5}
                  h={2.5}
                  rounded="full"
                  bg={{ base: 'blue.600', _dark: 'blue.400' }}
                  flexShrink={0}
                />
                <Box minW={0} fontSize="xs">
                  <Text as="span" fontWeight="bold">
                    Efeito de Escopo Global:{' '}
                  </Text>
                  <Text as="span" opacity={0.9}>
                    As permissões marcadas abaixo serão herdadas automaticamente por todos os
                    usuários vinculados ao cargo{' '}
                    <Text as="strong" fontWeight="bold">
                      {role.nome}
                    </Text>
                    .
                  </Text>
                </Box>
              </Flex>
              <Box flexShrink={0} opacity={0.8}>
                <Icon icon="lucide:info" width={16} height={16} />
              </Box>
            </Flex>
          </Stack>

          {isLoading ? (
            <Flex direction="column" align="center" justify="center" py={16} gap={3}>
              <Spinner size="lg" color="blue.600" />
              <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                Carregando catálogo de permissões...
              </Text>
            </Flex>
          ) : (
            <Stack gap={4}>
              {/* BARRA DE BUSCA E CONTROLES RÁPIDOS */}
              <Flex
                direction={{ base: 'column', sm: 'row' }}
                align={{ sm: 'center' }}
                justify="space-between"
                gap={3}
              >
                <Box position="relative" flex={1}>
                  <Flex
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:search" width={16} height={16} />
                  </Flex>
                  <Input
                    type="text"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar módulo ou permissão (ex: paciente, criar, listar)..."
                    w="full"
                    pl={10}
                    pr={8}
                    py={2}
                    h="auto"
                    fontSize="sm"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.5)' }}
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{
                      bg: 'bg.surface',
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}
                    outline="none"
                  />
                  {busca && (
                    <IconButton
                      type="button"
                      onClick={() => setBusca('')}
                      aria-label="Limpar busca"
                      variant="ghost"
                      size="xs"
                      position="absolute"
                      right={2}
                      top="50%"
                      transform="translateY(-50%)"
                      p={1}
                      minW="auto"
                      h="auto"
                      color="fg.muted"
                      _hover={{ color: 'fg.primary' }}
                    >
                      <Icon icon="lucide:x" width={14} height={14} />
                    </IconButton>
                  )}
                </Box>

                <HStack gap={2} flexShrink={0}>
                  <HStack
                    p={1}
                    rounded="xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    gap={1}
                  >
                    <Button
                      type="button"
                      onClick={() => setFiltroStatus('TODAS')}
                      variant="ghost"
                      size="xs"
                      px={3}
                      py={1}
                      h="auto"
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={filtroStatus === 'TODAS' ? 'bg.surface' : 'transparent'}
                      color={filtroStatus === 'TODAS' ? 'fg.primary' : 'fg.muted'}
                      shadow={filtroStatus === 'TODAS' ? 'xs' : 'none'}
                    >
                      Todas
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setFiltroStatus('ATIVAS')}
                      variant="ghost"
                      size="xs"
                      px={3}
                      py={1}
                      h="auto"
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={filtroStatus === 'ATIVAS' ? 'bg.surface' : 'transparent'}
                      color={
                        filtroStatus === 'ATIVAS'
                          ? { base: 'blue.600', _dark: 'blue.400' }
                          : 'fg.muted'
                      }
                      shadow={filtroStatus === 'ATIVAS' ? 'xs' : 'none'}
                    >
                      Ativas ({permissoesSelecionadasIds.length})
                    </Button>
                  </HStack>

                  {entidadesOrdenadas.length > 0 && (
                    <Button
                      type="button"
                      onClick={expandirTodas}
                      variant="outline"
                      px={3}
                      py={2}
                      h="auto"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      _hover={{ bg: 'bg.subtle' }}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      gap={1.5}
                    >
                      <Box color="fg.muted">
                        <Icon
                          icon={
                            todasExpandidas ? 'lucide:chevrons-down-up' : 'lucide:chevrons-up-down'
                          }
                          width={14}
                          height={14}
                        />
                      </Box>
                      {todasExpandidas ? 'Recolher' : 'Expandir'}
                    </Button>
                  )}
                </HStack>
              </Flex>

              {/* LISTA DE MÓDULOS */}
              {entidadesOrdenadas.length === 0 ? (
                <Stack
                  p={8}
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(30, 41, 59, 0.2)' }}
                  align="center"
                  textAlign="center"
                  gap={2}
                >
                  <Flex
                    w={10}
                    h={10}
                    rounded="xl"
                    bg="bg.subtle"
                    color="fg.muted"
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:search-x" width={20} height={20} />
                  </Flex>
                  <Text fontSize="xs" fontWeight="bold" color="fg.secondary">
                    Nenhuma permissão encontrada
                  </Text>
                  <Text fontSize="11px" color="fg.muted">
                    Ajuste os termos da busca ou altere o filtro de visualização.
                  </Text>
                </Stack>
              ) : (
                <Box maxH="420px" overflowY="auto" pr={1}>
                  <Stack gap={2.5}>
                  {entidadesOrdenadas.map((entidade) => {
                    const isExpanded = Boolean(openFolders[entidade]) || termoBusca.length > 0;
                    const permissoesDestaEntidade = permissoesAgrupadas[entidade];
                    const ativasNaPasta = permissoesDestaEntidade.filter((p: any) =>
                      permissoesSelecionadasIds.includes(p.id)
                    ).length;
                    const todasDaPastaAtivas =
                      permissoesDestaEntidade.length > 0 &&
                      ativasNaPasta === permissoesDestaEntidade.length;

                    return (
                      <Box
                        key={entidade}
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        rounded="2xl"
                        overflow="hidden"
                      >
                        <Flex
                          w="full"
                          px={4}
                          py={3}
                          align="center"
                          justify="space-between"
                          gap={3}
                          bg={
                            isExpanded
                              ? { base: 'rgba(248, 250, 252, 0.9)', _dark: 'rgba(30, 41, 59, 0.6)' }
                              : 'transparent'
                          }
                          borderBottomWidth={isExpanded ? '1px' : '0'}
                          borderColor="border.subtle"
                          _hover={
                            isExpanded
                              ? undefined
                              : {
                                  bg: {
                                    base: 'rgba(248, 250, 252, 0.8)',
                                    _dark: 'rgba(30, 41, 59, 0.4)',
                                  },
                                }
                          }
                        >
                          <chakra.button
                            type="button"
                            onClick={() => toggleFolder(entidade)}
                            display="flex"
                            flex={1}
                            alignItems="center"
                            gap={3}
                            textAlign="left"
                            cursor="pointer"
                            minW={0}
                            bg="transparent"
                            border="none"
                            p={0}
                          >
                            <Flex
                              w={8}
                              h={8}
                              rounded="lg"
                              align="center"
                              justify="center"
                              flexShrink={0}
                              bg={
                                ativasNaPasta > 0
                                  ? { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }
                                  : 'bg.subtle'
                              }
                              color={
                                ativasNaPasta > 0
                                  ? { base: 'blue.600', _dark: 'blue.400' }
                                  : 'fg.muted'
                              }
                            >
                              <Icon icon="lucide:folder-key" width={16} height={16} />
                            </Flex>
                            <Box minW={0}>
                              <Text
                                fontWeight="bold"
                                fontSize="xs"
                                color="fg.primary"
                                textTransform="uppercase"
                                letterSpacing="wide"
                                truncate
                              >
                                {entidade}
                              </Text>
                              <Text fontSize="11px" color="fg.muted">
                                {ativasNaPasta} de {permissoesDestaEntidade.length} ativas neste
                                módulo
                              </Text>
                            </Box>
                          </chakra.button>

                          <HStack gap={2} flexShrink={0}>
                            {isExpanded && (
                              <Button
                                type="button"
                                onClick={() => toggleModuloInteiro(permissoesDestaEntidade)}
                                variant="outline"
                                size="xs"
                                px={2.5}
                                py={1}
                                h="auto"
                                rounded="lg"
                                fontSize="11px"
                                fontWeight="semibold"
                                borderColor="border.subtle"
                                bg="bg.surface"
                                color="fg.secondary"
                                _hover={{
                                  borderColor: 'blue.400',
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                }}
                              >
                                {todasDaPastaAtivas ? 'Desmarcar módulo' : 'Marcar módulo'}
                              </Button>
                            )}

                            <Badge
                              fontSize="xs"
                              fontWeight="semibold"
                              px={2.5}
                              py={0.5}
                              rounded="full"
                              fontVariantNumeric="tabular-nums"
                              bg={
                                ativasNaPasta > 0
                                  ? { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }
                                  : 'bg.subtle'
                              }
                              color={
                                ativasNaPasta > 0
                                  ? { base: 'blue.600', _dark: 'blue.400' }
                                  : 'fg.muted'
                              }
                            >
                              {ativasNaPasta}/{permissoesDestaEntidade.length}
                            </Badge>

                            <IconButton
                              type="button"
                              onClick={() => toggleFolder(entidade)}
                              aria-label={`Alternar módulo ${entidade}`}
                              variant="ghost"
                              size="xs"
                              p={1}
                              minW="auto"
                              h="auto"
                              color="fg.muted"
                              _hover={{ color: 'fg.primary' }}
                            >
                              <Icon
                                icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                                width={16}
                                height={16}
                              />
                            </IconButton>
                          </HStack>
                        </Flex>

                        {isExpanded && (
                          <Box
                            p={4}
                            bg={{ base: 'rgba(248, 250, 252, 0.4)', _dark: 'rgba(15, 23, 42, 0.4)' }}
                          >
                            <SimpleGrid columns={{ base: 1, md: 2 }} gap={2.5}>
                              {permissoesDestaEntidade.map((perm: any) => {
                                const isChecked = permissoesSelecionadasIds.includes(perm.id);
                                const nomeExibicao = perm.nome.includes(':')
                                  ? perm.nome.split(':').slice(1).join(':')
                                  : perm.nome;

                                return (
                                  <Flex
                                    as="label"
                                    key={perm.id}
                                    align="flex-start"
                                    justify="space-between"
                                    gap={3}
                                    p={3}
                                    rounded="xl"
                                    borderWidth="1px"
                                    cursor="pointer"
                                    bg={
                                      isChecked
                                        ? {
                                            base: 'rgba(239, 246, 255, 0.7)',
                                            _dark: 'rgba(23, 37, 84, 0.3)',
                                          }
                                        : 'bg.surface'
                                    }
                                    borderColor={
                                      isChecked
                                        ? { base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.7)' }
                                        : 'border.subtle'
                                    }
                                    _hover={
                                      isChecked
                                        ? undefined
                                        : { borderColor: { base: 'blue.300', _dark: 'blue.800' } }
                                    }
                                  >
                                    <Flex align="flex-start" gap={3} minW={0}>
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => handleCheckboxChange(perm.id)}
                                        style={{
                                          width: '16px',
                                          height: '16px',
                                          marginTop: '2px',
                                          accentColor: 'var(--chakra-colors-brand-600)',
                                          cursor: 'pointer',
                                          flexShrink: 0,
                                        }}
                                      />
                                      <Flex direction="column" minW={0}>
                                        <Text
                                          fontSize="xs"
                                          fontWeight="semibold"
                                          fontFamily="mono"
                                          truncate
                                          color={isChecked ? 'fg.primary' : 'fg.secondary'}
                                        >
                                          {nomeExibicao}
                                        </Text>
                                        <Text fontSize="11px" color="fg.muted" truncate mt={0.5}>
                                          {perm.descricao || perm.nome}
                                        </Text>
                                      </Flex>
                                    </Flex>

                                    {isChecked && (
                                      <Badge
                                        display="inline-flex"
                                        alignItems="center"
                                        gap={1}
                                        px={2}
                                        py={0.5}
                                        rounded="md"
                                        fontSize="10px"
                                        fontWeight="semibold"
                                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                                        color={{ base: 'blue.700', _dark: 'blue.300' }}
                                        flexShrink={0}
                                        textTransform="none"
                                      >
                                        <Icon icon="lucide:check" width={12} height={12} />
                                        Ativo
                                      </Badge>
                                    )}
                                  </Flex>
                                );
                              })}
                            </SimpleGrid>
                          </Box>
                        )}
                      </Box>
                    );
                  })}
                  </Stack>
                </Box>
              )}
            </Stack>
          )}
          </Stack>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            variant="outline"
            px={4}
            py={2.5}
            h="auto"
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.subtle' }}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSalvar}
            disabled={isLoading || isSaving}
            colorPalette="blue"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            px={5}
            py={2.5}
            h="auto"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="sm"
            gap={2}
          >
            {isSaving ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:save" width={16} height={16} />
            )}
            {isSaving ? 'Salvando...' : 'Atualizar Matriz'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

export { CargoPermissoesModal as RolePermissoesModal };
