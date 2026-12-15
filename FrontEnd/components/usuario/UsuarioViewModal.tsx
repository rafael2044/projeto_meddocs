'use client';

import { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { maskCPF } from '@/utils/masks';

interface UsuarioViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  usuario: any | null;
}

export function UsuarioViewModal({ isOpen, onClose, usuario }: UsuarioViewModalProps) {
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [busca, setBusca] = useState('');

  const permissoes: string[] = usuario?.todas_permissoes || usuario?.permissoes || [];

  const permissoesAgrupadas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return permissoes
      .filter((p) => !termo || p.toLowerCase().includes(termo))
      .reduce((acc: Record<string, string[]>, permissao) => {
        if (!permissao.includes(':')) {
          if (!acc['Geral']) acc['Geral'] = [];
          acc['Geral'].push(permissao);
          return acc;
        }
        const [entidade, ...resto] = permissao.split(':');
        const acao = resto.join(':');
        if (!acc[entidade]) acc[entidade] = [];
        acc[entidade].push(acao);
        return acc;
      }, {});
  }, [permissoes, busca]);

  if (!isOpen || !usuario) return null;

  const formatarDataHora = (dataHoraStr?: string) => {
    if (!dataHoraStr) return '—';
    return new Date(dataHoraStr).toLocaleString('pt-BR');
  };

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'U';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const roleName =
    typeof usuario.role === 'string' ? usuario.role : usuario.role?.nome || 'Sem cargo';
  const entidadesOrdenadas = Object.keys(permissoesAgrupadas).sort();

  const toggleFolder = (entidade: string) => {
    setOpenFolders((prev) => ({ ...prev, [entidade]: !prev[entidade] }));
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
        maxW="3xl"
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
          <HStack gap={3.5} minW={0} align="flex-start">
            <Flex
              w={10}
              h={10}
              rounded="sm"
              bg={swissInk}
              color="white"
              align="center"
              justify="center"
              fontFamily="mono"
              fontWeight="700"
              fontSize="xs"
              letterSpacing="0.06em"
              flexShrink={0}
              mt={0.5}
            >
              {obterIniciais(usuario.nome)}
            </Flex>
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
                PERFIL DE ACESSO • MEDDOCS
              </Text>
              <HStack gap={2.5} flexWrap="wrap" align="center">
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
                  {usuario.nome}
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
                  borderColor={
                    usuario.ativo
                      ? { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.35)' }
                      : { base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.35)' }
                  }
                  bg={
                    usuario.ativo
                      ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' }
                      : { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' }
                  }
                  color={
                    usuario.ativo
                      ? { base: 'emerald.700', _dark: 'emerald.300' }
                      : { base: 'rose.700', _dark: 'rose.300' }
                  }
                >
                  {usuario.ativo ? 'Ativo' : 'Inativo'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5} truncate>
                {roleName}
                {usuario.email ? ` • ${usuario.email}` : ''}
                {usuario.cpf ? ` • CPF ${maskCPF(usuario.cpf)}` : ''}
              </Text>
            </Box>
          </HStack>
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
          <Stack gap={5}>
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
                  Cargo
                </Text>
                <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} mt={1} truncate>
                  {roleName}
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
                  Permissões efetivas
                </Text>
                <HStack gap={1.5} align="baseline" mt={1}>
                  <Text
                    fontSize="md"
                    fontWeight="700"
                    color={swissAccent}
                    fontVariantNumeric="tabular-nums"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                  >
                    {permissoes.length}
                  </Text>
                  <Text fontSize="xs" color={swissFgMuted}>
                    ações em{' '}
                    <Box
                      as="span"
                      fontWeight="700"
                      color={swissFgPrimary}
                      fontVariantNumeric="tabular-nums"
                      style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                    >
                      {entidadesOrdenadas.length}
                    </Box>{' '}
                    módulos
                  </Text>
                </HStack>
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
                  Vínculo clínico
                </Text>
                <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} mt={1} truncate>
                  {usuario.profissional_id ? 'Profissional vinculado' : 'Apenas administrativo'}
                </Text>
              </Box>
            </SimpleGrid>

            {/* Matriz de Permissões */}
            <Stack gap={3}>
              <Flex
                direction={{ base: 'column', sm: 'row' }}
                align={{ base: 'stretch', sm: 'center' }}
                justify="space-between"
                gap={2}
              >
                <Heading
                  as="h3"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                >
                  Matriz de permissões por módulo
                </Heading>
                <Box position="relative" w={{ base: 'full', sm: '250px' }}>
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
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Filtrar permissão..."
                    pl={8}
                    h="34px"
                    fontSize="xs"
                    rounded="sm"
                    bg={swissSurface}
                    borderColor={swissBorder}
                    color={swissFgPrimary}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>
              </Flex>

              {entidadesOrdenadas.length === 0 ? (
                <Box
                  py={10}
                  textAlign="center"
                  bg={swissSubtle}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                >
                  <Text fontSize="xs" color={swissFgMuted}>
                    Nenhuma permissão encontrada.
                  </Text>
                </Box>
              ) : (
                <Stack gap={2}>
                  {entidadesOrdenadas.map((entidade) => {
                    const isExpanded = Boolean(openFolders[entidade]) || busca.trim().length > 0;
                    const itens = permissoesAgrupadas[entidade];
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
                              {itens.length}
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
                            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2}>
                              {[...itens].sort().map((acao, idx) => (
                                <HStack
                                  key={idx}
                                  gap={2}
                                  px={2.5}
                                  py={1.5}
                                  rounded="sm"
                                  bg={swissSubtle}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  fontSize="xs"
                                  color={swissFgSecondary}
                                >
                                  <Box color={swissAccent} display="inline-flex" flexShrink={0}>
                                    <Icon icon="lucide:check" width={13} height={13} />
                                  </Box>
                                  <Text fontFamily="mono" fontSize="11px" truncate>
                                    {acao}
                                  </Text>
                                </HStack>
                              ))}
                            </SimpleGrid>
                          </Box>
                        )}
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </Stack>
          </Stack>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="center"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            Criado em {formatarDataHora(usuario.criado_em)}
          </Text>
          <Button
            type="button"
            onClick={onClose}
            h="36px"
            px={5}
            rounded="sm"
            bg={swissInk}
            color="white"
            fontSize="xs"
            fontWeight="600"
            letterSpacing="0.02em"
            cursor="pointer"
            _hover={{ bg: swissInkHover }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
