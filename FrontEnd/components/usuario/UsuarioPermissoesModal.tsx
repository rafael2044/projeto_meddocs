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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={180}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.55)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3} minW={0}>
            <Flex
              w={9}
              h={9}
              rounded="lg"
              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:shield-plus" width={18} height={18} />
            </Flex>
            <Box minW={0}>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" truncate>
                Permissões de Exceção
              </Heading>
              <Text fontSize="xs" color="fg.muted" truncate>
                {usuario.nome} • Cargo: {usuario.role?.nome || 'Base'}
              </Text>
            </Box>
          </HStack>
          <IconButton type="button" onClick={onClose} aria-label="Fechar" variant="ghost" size="sm" color="fg.muted">
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={4}>
            <SimpleGrid columns={{ base: 2, sm: 4 }} gap={3}>
              <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Herdadas do cargo
                </Text>
                <Text fontSize="lg" fontWeight="bold" color="emerald.600" fontVariantNumeric="tabular-nums">
                  {permissoesRoleIds.length}
                </Text>
              </Box>
              <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Concessões diretas
                </Text>
                <Text fontSize="lg" fontWeight="bold" color={{ base: 'brand.600', _dark: 'brand.400' }} fontVariantNumeric="tabular-nums">
                  {permissoesDiretasIds.length}
                </Text>
              </Box>
              <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Revogadas (DENY)
                </Text>
                <Text fontSize="lg" fontWeight="bold" color={{ base: 'rose.600', _dark: 'rose.400' }} fontVariantNumeric="tabular-nums">
                  {permissoesNegadasIds.length}
                </Text>
              </Box>
              <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Total efetivo
                </Text>
                <Text fontSize="lg" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
                  {totalEfetivas}
                </Text>
              </Box>
            </SimpleGrid>

            {isLoading ? (
              <Flex direction="column" align="center" justify="center" py={12} gap={2}>
                <Spinner size="md" color="brand.600" />
                <Text fontSize="xs" color="fg.muted">
                  Carregando permissões...
                </Text>
              </Flex>
            ) : (
              <Stack gap={3}>
                <Flex direction={{ base: 'column', sm: 'row' }} gap={2} align={{ sm: 'center' }} justify="space-between">
                  <Box position="relative" flex={1}>
                    <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" display="inline-flex">
                      <Icon icon="lucide:search" width={14} height={14} />
                    </Box>
                    <Input
                      type="text"
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      placeholder="Buscar módulo ou permissão..."
                      h="36px"
                      pl={8}
                      rounded="lg"
                      bg="bg.subtle"
                      borderColor="border.input"
                      fontSize="xs"
                    />
                  </Box>

                  <HStack gap={2} flexWrap="wrap">
                    <HStack p={1} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" gap={0.5}>
                      {(
                        [
                          { id: 'TODAS', label: 'Todas' },
                          { id: 'DIRETAS', label: `Diretas (${permissoesDiretasIds.length})` },
                          { id: 'HERDADAS', label: `Herdadas (${permissoesRoleIds.length - permissoesNegadasIds.filter((id) => permissoesRoleIds.includes(id)).length})` },
                          { id: 'REVOGADAS', label: `Revogadas (${permissoesNegadasIds.length})` },
                        ] as const
                      ).map((opt) => (
                        <chakra.button
                          key={opt.id}
                          type="button"
                          onClick={() => setFiltroOrigem(opt.id)}
                          px={2.5}
                          py={1}
                          rounded="md"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={filtroOrigem === opt.id ? 'bg.surface' : 'transparent'}
                          color={filtroOrigem === opt.id ? 'fg.primary' : 'fg.muted'}
                          cursor="pointer"
                        >
                          {opt.label}
                        </chakra.button>
                      ))}
                    </HStack>

                    {entidadesOrdenadas.length > 0 && (
                      <Button type="button" variant="outline" size="xs" h="34px" onClick={expandirTodas} borderColor="border.input">
                        {todasExpandidas ? 'Recolher' : 'Expandir'}
                      </Button>
                    )}
                  </HStack>
                </Flex>

                {entidadesOrdenadas.length === 0 ? (
                  <Box py={10} textAlign="center" bg="bg.subtle" rounded="xl">
                    <Text fontSize="xs" color="fg.muted">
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
                        <Box key={entidade} borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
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
                            bg={isExpanded ? 'bg.subtle' : 'bg.surface'}
                            _hover={{ bg: 'bg.subtle' }}
                          >
                            <HStack gap={2}>
                              <Icon icon="lucide:folder-key" width={15} height={15} />
                              <Text fontSize="xs" fontWeight="semibold" color="fg.primary" textTransform="uppercase">
                                {entidade}
                              </Text>
                            </HStack>
                            <HStack gap={2}>
                              <Badge px={2} py={0.5} rounded="full" fontSize="xs" bg="bg.muted" color="fg.secondary">
                                {ativasNaPasta}/{permissoesDestaEntidade.length}
                              </Badge>
                              <Icon icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'} width={15} height={15} />
                            </HStack>
                          </Button>

                          {isExpanded && (
                            <Box p={3} borderTopWidth="1px" borderColor="border.subtle">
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
                                      rounded="lg"
                                      borderWidth="1px"
                                      borderColor={
                                        isDenied
                                          ? { base: 'rose.300', _dark: 'rgba(244, 63, 94, 0.45)' }
                                          : isInherited
                                            ? { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }
                                            : isDirect
                                              ? { base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.35)' }
                                              : 'border.subtle'
                                      }
                                      bg={
                                        isDenied
                                          ? { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.1)' }
                                          : isInherited
                                            ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.1)' }
                                            : isDirect
                                              ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.1)' }
                                              : 'bg.surface'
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
                                              fontWeight="semibold"
                                              fontFamily="mono"
                                              color={isDenied ? 'fg.muted' : 'fg.primary'}
                                              textDecoration={isDenied ? 'line-through' : 'none'}
                                              truncate
                                            >
                                              {nomeExibicao}
                                            </Text>
                                            {perm.ativo === false && (
                                              <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" bg="rose.100" color="rose.700" flexShrink={0}>
                                                Inativa
                                              </Badge>
                                            )}
                                          </HStack>
                                          <Text fontSize="11px" color="fg.muted" truncate>
                                            {perm.descricao || perm.nome}
                                          </Text>
                                        </Box>
                                      </Flex>
                                      {isDenied && (
                                        <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" bg="rose.100" color="rose.800" flexShrink={0}>
                                          Revogada
                                        </Badge>
                                      )}
                                      {isInherited && !isDenied && (
                                        <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" bg="emerald.100" color="emerald.800" flexShrink={0}>
                                          Herdada
                                        </Badge>
                                      )}
                                      {isDirect && !isInherited && !isDenied && (
                                        <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" bg="brand.100" color="brand.800" flexShrink={0}>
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

        {/* Rodapé */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={2.5}
          flexShrink={0}
        >
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving} h="38px" px={4} rounded="lg" borderColor="border.input" fontSize="xs" color="fg.secondary">
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSalvar}
            disabled={isLoading || isSaving}
            h="38px"
            px={5}
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            rounded="lg"
            fontWeight="semibold"
            fontSize="xs"
            gap={1.5}
          >
            {isSaving ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:save" width={15} height={15} />}
            {isSaving ? 'Salvando...' : 'Aplicar alterações'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
