'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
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
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [busca, setBusca] = useState('');
  const [filtroOrigem, setFiltroOrigem] = useState<'TODAS' | 'DIRETAS' | 'HERDADAS'>('TODAS');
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
        .filter((id: any) => id !== undefined && id !== null && typeof id === 'number');

      setPermissoesDiretasIds(diretas);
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

    const matchOrigem =
      filtroOrigem === 'TODAS' ||
      (filtroOrigem === 'DIRETAS' && isDirect) ||
      (filtroOrigem === 'HERDADAS' && isInherited);

    return matchBusca && matchOrigem;
  });

  const permissoesAgrupadas = permissoesFiltradas.reduce((acc: any, perm: any) => {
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

  const handleCheckboxChange = (permId: number) => {
    setPermissoesDiretasIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
    );
  };

  const handleSalvar = async () => {
    setIsSaving(true);
    try {
      const payloadLimpo = permissoesDiretasIds.filter(
        (id) => id !== undefined && id !== null && typeof id === 'number'
      );

      await usuarioService.atualizarPermissoesDiretas(usuario.id, payloadLimpo);

      toast.success('Permissões atualizadas com sucesso!');
      onClose();
    } catch {
      toast.error('Erro ao salvar as permissões.');
    } finally {
      setIsSaving(false);
    }
  };

  const totalEfetivas = Array.from(new Set([...permissoesRoleIds, ...permissoesDiretasIds])).length;
  const todasExpandidas =
    entidadesOrdenadas.length > 0 && entidadesOrdenadas.every((e) => openFolders[e]);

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
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
      >
        {/* CABEÇALHO COM PÍLULAS ESTRUTURADAS */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align={{ base: 'flex-start', sm: 'center' }}
          gap={4}
          flexShrink={0}
        >
          <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5} minW={0}>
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
              <Icon icon="lucide:shield-plus" width={20} height={20} />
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
                  Permissões de Exceção do Usuário
                </Heading>
              </Flex>
              <Flex mt={1.5} wrap="wrap" align="center" gap={1.5}>
                <HStack
                  as="span"
                  display="inline-flex"
                  gap={1}
                  px={2}
                  py={0.5}
                  rounded="md"
                  fontSize="11px"
                  fontWeight="semibold"
                  bg="bg.surface"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  color="fg.secondary"
                >
                  <Box as="span" color="blue.500" display="inline-flex">
                    <Icon icon="lucide:user" width={12} height={12} />
                  </Box>
                  <span>{usuario.nome}</span>
                </HStack>
                <HStack
                  as="span"
                  display="inline-flex"
                  gap={1}
                  px={2}
                  py={0.5}
                  rounded="md"
                  fontSize="11px"
                  fontWeight="semibold"
                  bg={{ base: '#ecfdf5', _dark: 'rgba(6, 78, 59, 0.3)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.6)' }}
                  color={{ base: '#047857', _dark: '#6ee7b7' }}
                >
                  <Icon icon="lucide:shield-check" width={12} height={12} />
                  <span>Cargo: {usuario.role?.nome || 'Base'}</span>
                </HStack>
              </Flex>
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
          <VStack align="stretch" gap={5}>
          {/* SUBCARD DE RESUMO E BANNER DE HEREDITARIEDADE */}
          <VStack
            align="stretch"
            p={4}
            rounded="2xl"
            bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
            borderWidth="1px"
            borderColor="border.subtle"
            gap={3.5}
          >
            <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3}>
              <Box p={3} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
                <Flex align="center" justify="space-between" gap={1.5}>
                  <Text as="span" fontSize="11px" fontWeight="semibold" color="fg.muted">
                    Herdadas do Cargo
                  </Text>
                  <Box as="span" w={2} h={2} rounded="full" bg="#10b981" />
                </Flex>
                <Text
                  fontSize="sm"
                  fontWeight="bold"
                  color={{ base: '#059669', _dark: '#34d399' }}
                  mt={1}
                  fontVariantNumeric="tabular-nums"
                >
                  {permissoesRoleIds.length} permissões
                </Text>
              </Box>

              <Box p={3} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
                <Flex align="center" justify="space-between" gap={1.5}>
                  <Text as="span" fontSize="11px" fontWeight="semibold" color="fg.muted">
                    Concessões Diretas
                  </Text>
                  <Box as="span" w={2} h={2} rounded="full" bg="blue.500" />
                </Flex>
                <Text
                  fontSize="sm"
                  fontWeight="bold"
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  mt={1}
                  fontVariantNumeric="tabular-nums"
                >
                  {permissoesDiretasIds.length} extras
                </Text>
              </Box>

              <Box p={3} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
                <Flex align="center" justify="space-between" gap={1.5}>
                  <Text as="span" fontSize="11px" fontWeight="semibold" color="fg.muted">
                    Total Efetivo
                  </Text>
                  <Box as="span" color="fg.muted" display="inline-flex">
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
                  {totalEfetivas} ativas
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
              bg={{ base: 'rgba(236, 253, 245, 0.7)', _dark: 'rgba(2, 44, 34, 0.2)' }}
              borderColor={{ base: 'rgba(167, 243, 208, 0.8)', _dark: 'rgba(6, 95, 70, 0.6)' }}
              color={{ base: '#064e3b', _dark: '#a7f3d0' }}
            >
              <Flex align="center" gap={2.5} minW={0}>
                <Box as="span" w="10px" h="10px" rounded="full" bg="#10b981" flexShrink={0} />
                <Box minW={0} fontSize="xs">
                  <Box as="span" fontWeight="bold">
                    Regras de Hereditariedade:{' '}
                  </Box>
                  <Box as="span" opacity={0.9}>
                    Permissões herdadas do cargo{' '}
                    <strong>{usuario.role?.nome || 'Base'}</strong> são fixas. Marque caixas adicionais para conceder acessos exclusivos a este usuário.
                  </Box>
                </Box>
              </Flex>
              <Box as="span" flexShrink={0} opacity={0.8} display="inline-flex">
                <Icon icon="lucide:lock" width={16} height={16} />
              </Box>
            </Flex>
          </VStack>

          {isLoading ? (
            <Flex direction="column" align="center" justify="center" py={16} gap={3}>
              <Spinner size="md" color="blue.600" />
              <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                Sincronizando matriz de acesso...
              </Text>
            </Flex>
          ) : (
            <VStack align="stretch" gap={4}>
              {/* BARRA DE BUSCA E FILTROS RÁPIDOS */}
              <Flex
                direction={{ base: 'column', sm: 'row' }}
                align={{ sm: 'center' }}
                justify="space-between"
                gap={3}
              >
                <Box position="relative" flex={1}>
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="lucide:search" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar módulo ou permissão (ex: prescricao, faturamento)..."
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
                      outline: 'none',
                    }}
                  />
                  {busca && (
                    <IconButton
                      type="button"
                      onClick={() => setBusca('')}
                      aria-label="Limpar busca"
                      variant="ghost"
                      size="2xs"
                      position="absolute"
                      right={2}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      _hover={{ color: 'fg.primary' }}
                    >
                      <Icon icon="lucide:x" width={14} height={14} />
                    </IconButton>
                  )}
                </Box>

                <Flex align="center" gap={2} flexShrink={0} wrap="wrap">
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
                      variant="ghost"
                      size="xs"
                      onClick={() => setFiltroOrigem('TODAS')}
                      px={2.5}
                      py={1}
                      h="auto"
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={filtroOrigem === 'TODAS' ? 'bg.surface' : 'transparent'}
                      color={filtroOrigem === 'TODAS' ? 'fg.primary' : 'fg.muted'}
                      shadow={filtroOrigem === 'TODAS' ? 'xs' : 'none'}
                    >
                      Todas
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => setFiltroOrigem('DIRETAS')}
                      px={2.5}
                      py={1}
                      h="auto"
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={filtroOrigem === 'DIRETAS' ? 'bg.surface' : 'transparent'}
                      color={
                        filtroOrigem === 'DIRETAS'
                          ? { base: 'blue.600', _dark: 'blue.400' }
                          : 'fg.muted'
                      }
                      shadow={filtroOrigem === 'DIRETAS' ? 'xs' : 'none'}
                    >
                      Diretas ({permissoesDiretasIds.length})
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => setFiltroOrigem('HERDADAS')}
                      px={2.5}
                      py={1}
                      h="auto"
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={filtroOrigem === 'HERDADAS' ? 'bg.surface' : 'transparent'}
                      color={
                        filtroOrigem === 'HERDADAS'
                          ? { base: '#059669', _dark: '#34d399' }
                          : 'fg.muted'
                      }
                      shadow={filtroOrigem === 'HERDADAS' ? 'xs' : 'none'}
                    >
                      Herdadas ({permissoesRoleIds.length})
                    </Button>
                  </HStack>

                  {entidadesOrdenadas.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={expandirTodas}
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
                      <Box as="span" color="fg.muted" display="inline-flex">
                        <Icon
                          icon={todasExpandidas ? 'lucide:chevrons-down-up' : 'lucide:chevrons-up-down'}
                          width={14}
                          height={14}
                        />
                      </Box>
                      {todasExpandidas ? 'Recolher' : 'Expandir'}
                    </Button>
                  )}
                </Flex>
              </Flex>

              {/* LISTA DE MÓDULOS */}
              {entidadesOrdenadas.length === 0 ? (
                <VStack
                  p={8}
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(30, 41, 59, 0.2)' }}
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
                    Ajuste os termos da busca ou altere o filtro selecionado.
                  </Text>
                </VStack>
              ) : (
                <Box maxH="420px" overflowY="auto" pr={1}>
                  <VStack align="stretch" gap={2.5}>
                  {entidadesOrdenadas.map((entidade) => {
                    const isExpanded = Boolean(openFolders[entidade]) || termoBusca.length > 0;
                    const permissoesDestaEntidade = permissoesAgrupadas[entidade];

                    const ativasNaPasta = permissoesDestaEntidade.filter(
                      (p: any) =>
                        permissoesRoleIds.includes(p.id) || permissoesDiretasIds.includes(p.id)
                    ).length;

                    const diretasNaPasta = permissoesDestaEntidade.filter(
                      (p: any) =>
                        permissoesDiretasIds.includes(p.id) && !permissoesRoleIds.includes(p.id)
                    ).length;

                    return (
                      <Box
                        key={entidade}
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        rounded="2xl"
                        overflow="hidden"
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => toggleFolder(entidade)}
                          w="full"
                          px={4}
                          py={3}
                          h="auto"
                          rounded="none"
                          justifyContent="space-between"
                          gap={3}
                          bg={isExpanded ? 'bg.subtle' : 'transparent'}
                          borderBottomWidth={isExpanded ? '1px' : 0}
                          borderColor="border.subtle"
                          _hover={{ bg: 'bg.subtle' }}
                        >
                          <Flex align="center" gap={3} minW={0} textAlign="left">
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
                                as="span"
                                fontWeight="bold"
                                fontSize="xs"
                                color="fg.primary"
                                textTransform="uppercase"
                                letterSpacing="wide"
                                display="block"
                                truncate
                              >
                                {entidade}
                              </Text>
                              <Text as="span" fontSize="11px" color="fg.muted" fontWeight="normal">
                                {ativasNaPasta} de {permissoesDestaEntidade.length} ativas
                                {diretasNaPasta > 0
                                  ? ` (${diretasNaPasta} direta${diretasNaPasta > 1 ? 's' : ''})`
                                  : ''}
                              </Text>
                            </Box>
                          </Flex>

                          <HStack gap={2} flexShrink={0}>
                            {diretasNaPasta > 0 && (
                              <Box
                                as="span"
                                fontSize="11px"
                                fontWeight="semibold"
                                px={2}
                                py={0.5}
                                rounded="full"
                                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                color={{ base: 'blue.600', _dark: 'blue.400' }}
                              >
                                +{diretasNaPasta} direta{diretasNaPasta > 1 ? 's' : ''}
                              </Box>
                            )}
                            <Box
                              as="span"
                              fontSize="xs"
                              fontWeight="semibold"
                              px={2.5}
                              py={0.5}
                              rounded="full"
                              fontVariantNumeric="tabular-nums"
                              bg={ativasNaPasta > 0 ? 'bg.muted' : 'bg.subtle'}
                              color={ativasNaPasta > 0 ? 'fg.secondary' : 'fg.muted'}
                            >
                              {ativasNaPasta}/{permissoesDestaEntidade.length}
                            </Box>
                            <Box as="span" color="fg.muted" display="inline-flex">
                              <Icon
                                icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                                width={16}
                                height={16}
                              />
                            </Box>
                          </HStack>
                        </Button>

                        {isExpanded && (
                          <Box p={4} bg={{ base: 'rgba(248, 250, 252, 0.4)', _dark: 'rgba(15, 23, 42, 0.4)' }}>
                            <SimpleGrid columns={{ base: 1, md: 2 }} gap={2.5}>
                              {permissoesDestaEntidade.map((perm: any) => {
                                const isInherited = permissoesRoleIds.includes(perm.id);
                                const isDirect = permissoesDiretasIds.includes(perm.id);

                                const nomeExibicao = perm.nome.includes(':')
                                  ? perm.nome.split(':').slice(1).join(':')
                                  : perm.nome;

                                return (
                                  <chakra.label
                                    key={perm.id}
                                    display="flex"
                                    alignItems="flex-start"
                                    justifyContent="space-between"
                                    gap={3}
                                    p={3}
                                    rounded="xl"
                                    borderWidth="1px"
                                    transition="all 0.15s ease"
                                    bg={
                                      isInherited
                                        ? { base: 'rgba(236, 253, 245, 0.4)', _dark: 'rgba(2, 44, 34, 0.15)' }
                                        : isDirect
                                          ? { base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(23, 37, 84, 0.3)' }
                                          : 'bg.surface'
                                    }
                                    borderColor={
                                      isInherited
                                        ? { base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.5)' }
                                        : isDirect
                                          ? { base: 'rgba(191, 219, 254, 0.8)', _dark: 'rgba(30, 64, 175, 0.7)' }
                                          : 'border.subtle'
                                    }
                                    _hover={
                                      !isInherited && !isDirect
                                        ? { borderColor: { base: 'blue.300', _dark: 'blue.800' } }
                                        : undefined
                                    }
                                    cursor={isInherited ? 'not-allowed' : 'pointer'}
                                  >
                                    <Flex align="flex-start" gap={3} minW={0}>
                                      <chakra.input
                                        type="checkbox"
                                        disabled={isInherited}
                                        checked={isInherited || isDirect}
                                        onChange={() => handleCheckboxChange(perm.id)}
                                        w={4}
                                        h={4}
                                        mt={0.5}
                                        accentColor="var(--chakra-colors-brand-600)"
                                        cursor={isInherited ? 'not-allowed' : 'pointer'}
                                        opacity={isInherited ? 0.5 : 1}
                                        flexShrink={0}
                                      />
                                      <Flex direction="column" minW={0}>
                                        <Text
                                          as="span"
                                          fontSize="xs"
                                          fontWeight="semibold"
                                          fontFamily="mono"
                                          truncate
                                          color={isDirect ? 'fg.primary' : 'fg.secondary'}
                                        >
                                          {nomeExibicao}
                                        </Text>
                                        <Text as="span" fontSize="11px" color="fg.muted" truncate mt={0.5}>
                                          {perm.descricao || perm.nome}
                                        </Text>
                                      </Flex>
                                    </Flex>

                                    {isInherited && (
                                      <HStack
                                        as="span"
                                        display="inline-flex"
                                        gap={1}
                                        px={2}
                                        py={0.5}
                                        rounded="md"
                                        fontSize="10px"
                                        fontWeight="semibold"
                                        bg={{ base: '#d1fae5', _dark: 'rgba(6, 78, 59, 0.4)' }}
                                        color={{ base: '#047857', _dark: '#6ee7b7' }}
                                        flexShrink={0}
                                      >
                                        <Icon icon="lucide:shield-check" width={12} height={12} />
                                        <span>Herdada</span>
                                      </HStack>
                                    )}
                                    {isDirect && !isInherited && (
                                      <HStack
                                        as="span"
                                        display="inline-flex"
                                        gap={1}
                                        px={2}
                                        py={0.5}
                                        rounded="md"
                                        fontSize="10px"
                                        fontWeight="semibold"
                                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                                        color={{ base: 'blue.700', _dark: 'blue.300' }}
                                        flexShrink={0}
                                      >
                                        <Icon icon="lucide:key" width={12} height={12} />
                                        <span>Direta</span>
                                      </HStack>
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
                  </VStack>
                </Box>
              )}
            </VStack>
          )}
          </VStack>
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
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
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
            _disabled={{ opacity: 0.5 }}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSalvar}
            disabled={isLoading || isSaving}
            px={5}
            py={2.5}
            h="auto"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            _active={{ transform: 'scale(0.95)' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="sm"
            gap={2}
            _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
          >
            {isSaving ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:save" width={16} height={16} />
            )}
            {isSaving ? 'Salvando...' : 'Aplicar Alterações'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
