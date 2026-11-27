'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Text,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface UsuarioViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  usuario: any | null;
}

export function UsuarioViewModal({ isOpen, onClose, usuario }: UsuarioViewModalProps) {
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});

  if (!isOpen || !usuario) return null;

  const formatarDataHora = (dataHoraStr?: string) => {
    if (!dataHoraStr) return '-';
    return new Date(dataHoraStr).toLocaleString('pt-BR');
  };

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'U';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const roleName =
    typeof usuario.role === 'string' ? usuario.role : usuario.role?.nome || 'Desconhecido';
  const permissoes: string[] = usuario.todas_permissoes || usuario.permissoes || [];

  const permissoesAgrupadas = permissoes.reduce(
    (acc: Record<string, string[]>, permissao) => {
      if (!permissao.includes(':')) {
        if (!acc['Geral']) acc['Geral'] = [];
        acc['Geral'].push(permissao);
        return acc;
      }

      const [entidade, ...resto] = permissao.split(':');
      const acao = resto.join(':');

      if (!acc[entidade]) {
        acc[entidade] = [];
      }
      acc[entidade].push(acao);

      return acc;
    },
    {}
  );

  const entidadesOrdenadas = Object.keys(permissoesAgrupadas).sort();

  const toggleFolder = (entidade: string) => {
    setOpenFolders((prev) => ({
      ...prev,
      [entidade]: !prev[entidade],
    }));
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="4xl"
        maxH="92vh"
        direction="column"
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
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:user-cog" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Detalhes da Conta de Usuário
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Segurança, credenciais e matriz de permissões ativas
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            p={2}
            h="auto"
            minW="auto"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <VStack align="stretch" p={6} overflowY="auto" gap={6} flex={1}>
          {/* BANNER DO USUÁRIO */}
          <Flex
            rounded="2xl"
            bg={{ base: 'rgba(239, 246, 255, 0.6)', _dark: 'rgba(30, 58, 138, 0.2)' }}
            borderWidth="1px"
            borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
            p={5}
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'center', sm: 'flex-start' }}
            gap={5}
          >
            <Flex
              w={{ base: 16, sm: 20 }}
              h={{ base: 16, sm: 20 }}
              bg="blue.600"
              rounded="2xl"
              align="center"
              justify="center"
              color="white"
              fontSize={{ base: '2xl', sm: '3xl' }}
              fontWeight="bold"
              shadow="lg"
              flexShrink={0}
            >
              {obterIniciais(usuario.nome)}
            </Flex>
            <Box flex={1} textAlign={{ base: 'center', sm: 'left' }} minW={0}>
              <Flex
                wrap="wrap"
                align="center"
                justify={{ base: 'center', sm: 'flex-start' }}
                gap={2}
                mb={1.5}
              >
                <HStack
                  as="span"
                  display="inline-flex"
                  gap={1}
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg="blue.600"
                  color="white"
                >
                  <Icon icon="lucide:shield" width={12} height={12} />
                  <span>{roleName}</span>
                </HStack>
                <Box
                  as="span"
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="medium"
                  bg="bg.surface"
                  color="fg.secondary"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  ID #{usuario.id}
                </Box>
                {usuario.ativo ? (
                  <HStack
                    as="span"
                    display="inline-flex"
                    gap={1.5}
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg="rgba(16, 185, 129, 0.15)"
                    color={{ base: '#047857', _dark: '#6ee7b7' }}
                    borderWidth="1px"
                    borderColor="rgba(16, 185, 129, 0.2)"
                  >
                    <Box as="span" w="6px" h="6px" rounded="full" bg="#10b981" />
                    <span>Ativo</span>
                  </HStack>
                ) : (
                  <HStack
                    as="span"
                    display="inline-flex"
                    gap={1.5}
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg="rgba(239, 68, 68, 0.15)"
                    color={{ base: 'red.700', _dark: 'red.300' }}
                    borderWidth="1px"
                    borderColor="rgba(239, 68, 68, 0.2)"
                  >
                    <Box as="span" w="6px" h="6px" rounded="full" bg="red.500" />
                    <span>Inativo</span>
                  </HStack>
                )}
              </Flex>

              <Heading
                as="h3"
                fontSize={{ base: 'xl', sm: '2xl' }}
                fontWeight="bold"
                color="fg.primary"
                letterSpacing="tight"
                wordBreak="break-word"
              >
                {usuario.nome}
              </Heading>

              <Flex
                wrap="wrap"
                align="center"
                justify={{ base: 'center', sm: 'flex-start' }}
                columnGap={4}
                rowGap={1}
                mt={2}
                fontSize="xs"
                color="fg.secondary"
              >
                <HStack as="span" display="inline-flex" gap={1.5}>
                  <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                    <Icon icon="lucide:mail" width={14} height={14} />
                  </Box>
                  <span>{usuario.email || 'E-mail não informado'}</span>
                </HStack>
                {usuario.cpf && (
                  <HStack as="span" display="inline-flex" gap={1.5} fontFamily="mono">
                    <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                      <Icon icon="lucide:fingerprint" width={14} height={14} />
                    </Box>
                    <span>CPF: {usuario.cpf}</span>
                  </HStack>
                )}
              </Flex>
            </Box>
          </Flex>

          {/* GRID DE INFORMAÇÕES */}
          <Grid templateColumns={{ base: '1fr', lg: 'repeat(12, 1fr)' }} gap={6}>
            {/* COLUNA LATERAL: IDENTIFICAÇÃO */}
            <GridItem colSpan={{ base: 1, lg: 4 }}>
              <VStack
                align="stretch"
                p={5}
                rounded="2xl"
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                gap={3.5}
              >
                <HStack gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                    <Icon icon="lucide:lock-keyhole" width={16} height={16} />
                  </Box>
                  <Heading
                    as="h4"
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="fg.secondary"
                  >
                    Dados da Conta
                  </Heading>
                </HStack>

                <Box bg="bg.surface" p={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                  <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                    Nível de Acesso (Cargo)
                  </Text>
                  <HStack fontSize="sm" fontWeight="bold" color="fg.primary" gap={2} mt={0.5}>
                    <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                      <Icon icon="lucide:shield-check" width={16} height={16} />
                    </Box>
                    <span>{roleName}</span>
                  </HStack>
                </Box>

                <Box bg="bg.surface" p={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                  <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                    Total de Permissões Efetivas
                  </Text>
                  <HStack fontSize="sm" fontWeight="bold" color="fg.primary" gap={2} mt={0.5}>
                    <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                      <Icon icon="lucide:key" width={16} height={16} />
                    </Box>
                    <span>{permissoes.length} ações liberadas</span>
                  </HStack>
                </Box>

                {usuario.profissional_id && (
                  <Box
                    bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                    p={3.5}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                  >
                    <Text fontSize="11px" fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                      Vínculo Assistencial
                    </Text>
                    <HStack
                      fontSize="sm"
                      fontWeight="bold"
                      color={{ base: 'blue.700', _dark: 'blue.300' }}
                      gap={2}
                      mt={0.5}
                    >
                      <Icon icon="lucide:stethoscope" width={16} height={16} />
                      <span>Profissional ID #{usuario.profissional_id}</span>
                    </HStack>
                  </Box>
                )}
              </VStack>
            </GridItem>

            {/* COLUNA PRINCIPAL: MATRIZ DE PERMISSÕES */}
            <GridItem colSpan={{ base: 1, lg: 8 }}>
              <VStack
                align="stretch"
                p={5}
                rounded="2xl"
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                gap={4}
              >
                <Flex align="center" justify="space-between" pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <HStack gap={2}>
                    <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                      <Icon icon="lucide:layers" width={16} height={16} />
                    </Box>
                    <Heading
                      as="h4"
                      fontSize="xs"
                      fontWeight="bold"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      color="fg.secondary"
                    >
                      Matriz de Permissões por Módulo
                    </Heading>
                  </HStack>
                  <Box
                    as="span"
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                  >
                    {entidadesOrdenadas.length} módulos
                  </Box>
                </Flex>

                {permissoes.length === 0 ? (
                  <Flex
                    direction="column"
                    align="center"
                    justify="center"
                    py={12}
                    bg="bg.surface"
                    borderWidth="1px"
                    borderStyle="dashed"
                    borderColor="border.subtle"
                    rounded="xl"
                  >
                    <Box color="fg.muted" mb={2} opacity={0.6}>
                      <Icon icon="lucide:shield-off" width={32} height={32} />
                    </Box>
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      Nenhuma permissão atrelada a este usuário
                    </Text>
                  </Flex>
                ) : (
                  <Box maxH="420px" overflowY="auto" pr={1}>
                    <VStack align="stretch" gap={2.5}>
                    {entidadesOrdenadas.map((entidade) => {
                      const isExpanded = openFolders[entidade];
                      const qtdePermissoes = permissoesAgrupadas[entidade].length;

                      return (
                        <Box
                          key={entidade}
                          bg="bg.surface"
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
                            py={3}
                            h="auto"
                            rounded="none"
                            justifyContent="space-between"
                            bg={isExpanded ? 'bg.subtle' : 'transparent'}
                            borderBottomWidth={isExpanded ? '1px' : 0}
                            borderColor="border.subtle"
                            _hover={{ bg: 'bg.subtle' }}
                          >
                            <HStack gap={3}>
                              <Flex
                                p={1.5}
                                rounded="lg"
                                bg={
                                  isExpanded
                                    ? { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }
                                    : 'bg.subtle'
                                }
                                color={
                                  isExpanded
                                    ? { base: 'blue.600', _dark: 'blue.400' }
                                    : 'fg.muted'
                                }
                              >
                                <Icon icon="lucide:folder-key" width={16} height={16} />
                              </Flex>
                              <Text
                                as="span"
                                fontWeight="semibold"
                                fontSize="xs"
                                color="fg.primary"
                                textTransform="uppercase"
                                letterSpacing="wider"
                              >
                                {entidade}
                              </Text>
                            </HStack>

                            <HStack gap={2.5}>
                              <Box
                                as="span"
                                fontSize="11px"
                                fontWeight="semibold"
                                bg="bg.subtle"
                                color="fg.muted"
                                px={2}
                                py={0.5}
                                rounded="md"
                              >
                                {qtdePermissoes} {qtdePermissoes === 1 ? 'item' : 'itens'}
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
                            <Box p={3.5} bg="bg.surface">
                              <SimpleGrid as="ul" columns={{ base: 1, sm: 2 }} gap={2} listStyleType="none" m={0} p={0}>
                                {permissoesAgrupadas[entidade].sort().map((acao, index) => (
                                  <chakra.li
                                    key={index}
                                    display="flex"
                                    alignItems="center"
                                    gap={2}
                                    fontSize="xs"
                                    fontWeight="medium"
                                    color="fg.secondary"
                                    bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.5)' }}
                                    px={3}
                                    py={2}
                                    rounded="lg"
                                    borderWidth="1px"
                                    borderColor="border.subtle"
                                  >
                                    <Box
                                      as="span"
                                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                                      flexShrink={0}
                                      display="inline-flex"
                                    >
                                      <Icon icon="lucide:check-circle-2" width={14} height={14} />
                                    </Box>
                                    <Text as="span" fontFamily="mono" truncate>
                                      {acao}
                                    </Text>
                                  </chakra.li>
                                ))}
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
            </GridItem>
          </Grid>
        </VStack>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <Flex wrap="wrap" align="center" gap={4} fontSize="xs" color="fg.muted">
            <HStack as="span" display="inline-flex" gap={1.5}>
              <Box as="span" color="blue.500" display="inline-flex">
                <Icon icon="lucide:clock" width={14} height={14} />
              </Box>
              <span>
                Criado em:{' '}
                <Box as="strong" fontWeight="medium" color="fg.secondary">
                  {formatarDataHora(usuario.criado_em)}
                </Box>
              </span>
            </HStack>
            {usuario.atualizado_em && (
              <HStack as="span" display={{ base: 'none', sm: 'inline-flex' }} gap={1.5}>
                <Box as="span" color="#10b981" display="inline-flex">
                  <Icon icon="lucide:activity" width={14} height={14} />
                </Box>
                <span>
                  Modificado em:{' '}
                  <Box as="strong" fontWeight="medium" color="fg.secondary">
                    {formatarDataHora(usuario.atualizado_em)}
                  </Box>
                </span>
              </HStack>
            )}
          </Flex>
          <Button
            type="button"
            onClick={onClose}
            w={{ base: 'full', sm: 'auto' }}
            px={6}
            py={2.5}
            h="auto"
            bg={{ base: '#0f172a', _dark: '#1e293b' }}
            _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
            _active={{ transform: 'scale(0.98)' }}
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            rounded="xl"
          >
            Fechar Detalhes
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
