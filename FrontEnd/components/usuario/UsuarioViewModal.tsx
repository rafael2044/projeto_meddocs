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
        maxW="3xl"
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
              w={10}
              h={10}
              rounded="xl"
              bg="brand.600"
              color="white"
              align="center"
              justify="center"
              fontWeight="bold"
              fontSize="sm"
              flexShrink={0}
            >
              {obterIniciais(usuario.nome)}
            </Flex>
            <Box minW={0}>
              <HStack gap={2} flexWrap="wrap">
                <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" truncate>
                  {usuario.nome}
                </Heading>
                <Badge
                  px={2}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  bg={
                    usuario.ativo
                      ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' }
                      : { base: 'red.50', _dark: 'rgba(239, 68, 68, 0.16)' }
                  }
                  color={
                    usuario.ativo
                      ? { base: 'emerald.700', _dark: 'emerald.400' }
                      : { base: 'red.700', _dark: 'red.400' }
                  }
                >
                  {usuario.ativo ? 'Ativo' : 'Inativo'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted" truncate>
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
            size="sm"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={5}>
            {/* Resumo */}
            <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3}>
              <Box p={3.5} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Cargo
                </Text>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                  {roleName}
                </Text>
              </Box>
              <Box p={3.5} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Permissões efetivas
                </Text>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
                  {permissoes.length} ações em {entidadesOrdenadas.length} módulos
                </Text>
              </Box>
              <Box p={3.5} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted">
                  Vínculo clínico
                </Text>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mt={0.5}>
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
                <Heading as="h3" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Matriz de permissões por módulo
                </Heading>
                <Box position="relative" w={{ base: 'full', sm: '240px' }}>
                  <Box
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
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
                    rounded="lg"
                    bg="bg.subtle"
                    borderColor="border.input"
                  />
                </Box>
              </Flex>

              {entidadesOrdenadas.length === 0 ? (
                <Box
                  py={10}
                  textAlign="center"
                  bg="bg.subtle"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Text fontSize="xs" color="fg.muted">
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
                        borderColor="border.subtle"
                        rounded="xl"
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
                              {itens.length}
                            </Badge>
                            <Icon
                              icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                              width={15}
                              height={15}
                            />
                          </HStack>
                        </Button>
                        {isExpanded && (
                          <Box p={3} borderTopWidth="1px" borderColor="border.subtle">
                            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2}>
                              {itens.sort().map((acao, idx) => (
                                <HStack
                                  key={idx}
                                  gap={2}
                                  px={2.5}
                                  py={1.5}
                                  rounded="lg"
                                  bg="bg.subtle"
                                  fontSize="xs"
                                  color="fg.secondary"
                                >
                                  <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                                    <Icon icon="lucide:check" width={13} height={13} />
                                  </Box>
                                  <Text fontFamily="mono" truncate>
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

        {/* Rodapé */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <Text fontSize="xs" color="fg.muted">
            Criado em {formatarDataHora(usuario.criado_em)}
          </Text>
          <Button
            type="button"
            onClick={onClose}
            h="36px"
            px={5}
            rounded="lg"
            bg="brand.600"
            color="white"
            fontSize="xs"
            fontWeight="semibold"
            _hover={{ bg: 'brand.700' }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
