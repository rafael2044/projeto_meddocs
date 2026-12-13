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
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" align="center" flexShrink={0}>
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
              <Icon icon="lucide:shield-check" width={18} height={18} />
            </Flex>
            <Box minW={0}>
              <HStack gap={2} flexWrap="wrap">
                <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                  Permissões do Cargo
                </Heading>
                <Badge px={2} py={0.5} rounded="full" fontSize="xs" bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }} color={{ base: 'brand.700', _dark: 'brand.300' }}>
                  {role.nome}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Herdadas automaticamente por todos os usuários deste cargo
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
            <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3}>
              <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Módulos
                </Text>
                <Text fontSize="lg" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
                  {totalModulos}
                </Text>
              </Box>
              <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Catálogo total
                </Text>
                <Text fontSize="lg" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
                  {todasPermissoes.length}
                </Text>
              </Box>
              <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Ativas no cargo
                </Text>
                <Text fontSize="lg" fontWeight="bold" color={{ base: 'brand.600', _dark: 'brand.400' }} fontVariantNumeric="tabular-nums">
                  {permissoesSelecionadasIds.length}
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

                  <HStack gap={2}>
                    <HStack p={1} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" gap={0.5}>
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
                          rounded="md"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={filtroStatus === opt.id ? 'bg.surface' : 'transparent'}
                          color={filtroStatus === opt.id ? 'fg.primary' : 'fg.muted'}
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
                      const ativasNaPasta = permissoesDestaEntidade.filter((p: any) =>
                        permissoesSelecionadasIds.includes(p.id),
                      ).length;
                      const todasDaPastaAtivas =
                        permissoesDestaEntidade.length > 0 &&
                        ativasNaPasta === permissoesDestaEntidade.length;

                      return (
                        <Box key={entidade} borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
                          <Flex
                            px={4}
                            py={2.5}
                            align="center"
                            justify="space-between"
                            gap={2}
                            bg={isExpanded ? 'bg.subtle' : 'bg.surface'}
                          >
                            <chakra.button
                              type="button"
                              onClick={() => toggleFolder(entidade)}
                              display="flex"
                              flex={1}
                              alignItems="center"
                              gap={2}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              textAlign="left"
                            >
                              <Icon icon="lucide:folder-key" width={15} height={15} />
                              <Text fontSize="xs" fontWeight="semibold" color="fg.primary" textTransform="uppercase">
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
                                  borderColor="border.input"
                                  fontSize="xs"
                                >
                                  {todasDaPastaAtivas ? 'Desmarcar' : 'Marcar tudo'}
                                </Button>
                              )}
                              <Badge px={2} py={0.5} rounded="full" fontSize="xs" bg="bg.muted" color="fg.secondary">
                                {ativasNaPasta}/{permissoesDestaEntidade.length}
                              </Badge>
                              <IconButton type="button" variant="ghost" size="2xs" aria-label="Alternar" onClick={() => toggleFolder(entidade)}>
                                <Icon icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'} width={15} height={15} />
                              </IconButton>
                            </HStack>
                          </Flex>

                          {isExpanded && (
                            <Box p={3} borderTopWidth="1px" borderColor="border.subtle">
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
                                      rounded="lg"
                                      borderWidth="1px"
                                      cursor="pointer"
                                      bg={isChecked ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.1)' } : 'bg.surface'}
                                      borderColor={isChecked ? { base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.35)' } : 'border.subtle'}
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
                                          <Text fontSize="xs" fontWeight="semibold" fontFamily="mono" color="fg.primary" truncate>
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
        <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" align="center" justify="flex-end" gap={2.5} flexShrink={0}>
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
            {isSaving ? 'Salvando...' : 'Salvar permissões'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
