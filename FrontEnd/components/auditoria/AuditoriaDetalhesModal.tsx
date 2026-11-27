'use client';

import { Box, Button, Flex, Heading, HStack, IconButton, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { AuditoriaLog } from '@/types/core/auditoria';

interface AuditoriaDetalhesModalProps {
  isOpen: boolean;
  onClose: () => void;
  log: AuditoriaLog | null;
}

function formatarValor(valor: unknown): string {
  if (valor === null || valor === undefined) return '-';
  if (typeof valor === 'object') return JSON.stringify(valor, null, 2);
  return String(valor);
}

function renderBadgeAcao(acao: string) {
  const estilos: Record<string, { bg: { base: string; _dark: string }; color: { base: string; _dark: string }; borderColor: { base: string; _dark: string } }> = {
    CREATE: {
      bg: { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.25)' },
      color: { base: 'emerald.700', _dark: 'emerald.400' },
      borderColor: { base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.5)' },
    },
    UPDATE: {
      bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.25)' },
      color: { base: 'amber.700', _dark: 'amber.400' },
      borderColor: { base: 'rgba(253, 230, 138, 0.7)', _dark: 'rgba(146, 64, 14, 0.5)' },
    },
    DELETE: {
      bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' },
      color: { base: 'red.700', _dark: 'red.400' },
      borderColor: { base: 'rgba(254, 202, 202, 0.7)', _dark: 'rgba(153, 27, 27, 0.5)' },
    },
  };
  const icones: Record<string, string> = {
    CREATE: 'lucide:plus-circle',
    UPDATE: 'lucide:refresh-cw',
    DELETE: 'lucide:trash-2',
  };
  const labels: Record<string, string> = {
    CREATE: 'Criação',
    UPDATE: 'Atualização',
    DELETE: 'Exclusão',
  };
  const estilo = estilos[acao] || {
    bg: { base: 'slate.100', _dark: 'slate.800' },
    color: { base: 'slate.700', _dark: 'slate.300' },
    borderColor: { base: 'slate.200', _dark: 'slate.700' },
  };

  return (
    <Flex
      as="span"
      display="inline-flex"
      align="center"
      gap={1.5}
      px={2.5}
      py={1}
      fontSize="xs"
      fontWeight="semibold"
      rounded="lg"
      borderWidth="1px"
      bg={estilo.bg}
      color={estilo.color}
      borderColor={estilo.borderColor}
    >
      <Box flexShrink={0} display="inline-flex">
        <Icon icon={icones[acao] || 'lucide:activity'} width={14} height={14} />
      </Box>
      {labels[acao] || acao}
    </Flex>
  );
}

export function AuditoriaDetalhesModal({ isOpen, onClose, log }: AuditoriaDetalhesModalProps) {
  if (!isOpen || !log) return null;

  const dadosAntes = log.dados_antes || {};
  const dadosDepois = log.dados_depois || {};
  const camposAlterados = log.campos_alterados || [];

  const todosCampos = [
    ...new Set([...Object.keys(dadosAntes), ...Object.keys(dadosDepois)]),
  ];

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg={{ base: 'white', _dark: 'slate.900' }}
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="3xl"
        maxH="88vh"
        overflow="hidden"
      >
        {/* Header */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
          align="center"
          justify="space-between"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:file-search" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2} wrap="wrap">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Detalhes do Registro
                </Heading>
                <Box
                  as="span"
                  px={2}
                  py={0.5}
                  rounded="md"
                  fontSize="xs"
                  fontFamily="mono"
                  fontWeight="semibold"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                >
                  #{log.id}
                </Box>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Entidade:{' '}
                <Box as="span" fontWeight="semibold" color="fg.secondary">
                  {log.entidade}
                </Box>{' '}
                &middot; Registro{' '}
                <Box as="span" fontFamily="mono" fontWeight="semibold">
                  #{log.entidade_id}
                </Box>
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Fechar"
            onClick={onClose}
            color="slate.400"
            _hover={{
              color: { base: 'slate.600', _dark: 'slate.200' },
              bg: { base: 'rgba(226, 232, 240, 0.6)', _dark: 'slate.800' },
            }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box flex="1" overflowY="auto" p={6} className="custom-scrollbar">
          <Stack gap={6}>
            {/* Cards de Metadados */}
            <SimpleGrid columns={{ base: 2, sm: 4 }} gap={3.5}>
              <Box
                bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                rounded="xl"
                p={3.5}
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Text
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color={{ base: 'slate.400', _dark: 'slate.500' }}
                  textTransform="uppercase"
                  letterSpacing="wider"
                  mb={1.5}
                >
                  Ação
                </Text>
                {renderBadgeAcao(log.acao)}
              </Box>

              <Box
                bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                rounded="xl"
                p={3.5}
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Text
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color={{ base: 'slate.400', _dark: 'slate.500' }}
                  textTransform="uppercase"
                  letterSpacing="wider"
                  mb={1}
                >
                  Usuário
                </Text>
                <HStack gap={1.5} fontSize="sm" fontWeight="semibold" color="fg.primary" overflow="hidden">
                  <Box color={{ base: 'blue.600', _dark: 'blue.400' }} flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:user" width={14} height={14} />
                  </Box>
                  <Text truncate>{log.usuario?.nome || 'Sistema'}</Text>
                </HStack>
              </Box>

              <Box
                bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                rounded="xl"
                p={3.5}
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Text
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color={{ base: 'slate.400', _dark: 'slate.500' }}
                  textTransform="uppercase"
                  letterSpacing="wider"
                  mb={1}
                >
                  Endereço IP
                </Text>
                <HStack gap={1.5} fontSize="sm" fontWeight="semibold" color="fg.primary" fontFamily="mono">
                  <Box color="slate.400" flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:globe" width={14} height={14} />
                  </Box>
                  <Text>{log.ip_address || '-'}</Text>
                </HStack>
              </Box>

              <Box
                bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                rounded="xl"
                p={3.5}
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Text
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color={{ base: 'slate.400', _dark: 'slate.500' }}
                  textTransform="uppercase"
                  letterSpacing="wider"
                  mb={1}
                >
                  Data / Hora
                </Text>
                <HStack gap={1.5} fontSize="xs" fontWeight="semibold" color="fg.primary">
                  <Box color="slate.400" flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:calendar-clock" width={14} height={14} />
                  </Box>
                  <Text>{new Date(log.criado_em).toLocaleString('pt-BR')}</Text>
                </HStack>
              </Box>
            </SimpleGrid>

            {/* Campos Alterados */}
            {camposAlterados.length > 0 && (
              <Box>
                <HStack gap={2} mb={2.5}>
                  <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                    <Icon icon="lucide:git-compare" width={16} height={16} />
                  </Box>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.secondary"
                    textTransform="uppercase"
                    letterSpacing="wider"
                  >
                    Campos Alterados ({camposAlterados.length})
                  </Heading>
                </HStack>
                <Flex wrap="wrap" gap={2}>
                  {camposAlterados.map((campo) => (
                    <Flex
                      as="span"
                      key={campo}
                      display="inline-flex"
                      align="center"
                      gap={1.5}
                      px={3}
                      py={1}
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      fontSize="xs"
                      fontFamily="mono"
                      fontWeight="semibold"
                      rounded="lg"
                      borderWidth="1px"
                      borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
                    >
                      <Box as="span" w={1.5} h={1.5} rounded="full" bg="blue.500" />
                      {campo}
                    </Flex>
                  ))}
                </Flex>
              </Box>
            )}

            {/* Comparação UPDATE */}
            {log.acao === 'UPDATE' && todosCampos.length > 0 && (
              <Box>
                <HStack gap={2} mb={2.5}>
                  <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                    <Icon icon="lucide:table-properties" width={16} height={16} />
                  </Box>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.secondary"
                    textTransform="uppercase"
                    letterSpacing="wider"
                  >
                    Comparação de Dados (Antes vs Depois)
                  </Heading>
                </HStack>
                <Box borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
                  <Table.Root size="sm" w="full">
                    <Table.Header bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.6)' }}>
                      <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                        <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                          Campo
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                          Valor Anterior
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                          Novo Valor
                        </Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {todosCampos.map((campo) => {
                        const alterado = camposAlterados.includes(campo);
                        return (
                          <Table.Row
                            key={campo}
                            bg={
                              alterado
                                ? { base: 'rgba(255, 251, 235, 0.4)', _dark: 'rgba(120, 53, 15, 0.1)' }
                                : undefined
                            }
                            _hover={{ bg: { base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                            borderBottomWidth="1px"
                            borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.6)' }}
                            transition="background-color 0.15s"
                          >
                            <Table.Cell px={4} py={3} fontSize="xs" fontFamily="mono" fontWeight="semibold" color="fg.primary">
                              <HStack gap={2}>
                                <Text as="span">{campo}</Text>
                                {alterado && (
                                  <Box
                                    as="span"
                                    px={1.5}
                                    py={0.5}
                                    rounded="sm"
                                    fontSize="0.625rem"
                                    bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.4)' }}
                                    color={{ base: 'amber.700', _dark: 'amber.400' }}
                                    fontFamily="body"
                                    fontWeight="bold"
                                    textTransform="uppercase"
                                  >
                                    alterado
                                  </Box>
                                )}
                              </HStack>
                            </Table.Cell>
                            <Table.Cell
                              px={4}
                              py={3}
                              fontSize="xs"
                              color={{ base: 'red.600', _dark: 'red.400' }}
                              fontFamily="mono"
                              maxW="220px"
                              wordBreak="break-all"
                            >
                              {formatarValor(dadosAntes[campo])}
                            </Table.Cell>
                            <Table.Cell
                              px={4}
                              py={3}
                              fontSize="xs"
                              color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                              fontFamily="mono"
                              maxW="220px"
                              wordBreak="break-all"
                            >
                              {formatarValor(dadosDepois[campo])}
                            </Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table.Body>
                  </Table.Root>
                </Box>
              </Box>
            )}

            {/* Dados Criados CREATE */}
            {log.acao === 'CREATE' && Object.keys(dadosDepois).length > 0 && (
              <Box>
                <HStack gap={2} mb={2.5}>
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                    <Icon icon="lucide:file-plus-2" width={16} height={16} />
                  </Box>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.secondary"
                    textTransform="uppercase"
                    letterSpacing="wider"
                  >
                    Dados Criados
                  </Heading>
                </HStack>
                <Box
                  bg={{ base: 'rgba(236, 253, 245, 0.4)', _dark: 'rgba(6, 78, 59, 0.1)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.5)' }}
                  rounded="xl"
                  p={4}
                >
                  <Box
                    as="pre"
                    m={0}
                    fontSize="xs"
                    color="fg.primary"
                    fontFamily="mono"
                    whiteSpace="pre-wrap"
                    overflowWrap="break-word"
                  >
                    {JSON.stringify(dadosDepois, null, 2)}
                  </Box>
                </Box>
              </Box>
            )}

            {/* Dados Excluídos DELETE */}
            {log.acao === 'DELETE' && Object.keys(dadosAntes).length > 0 && (
              <Box>
                <HStack gap={2} mb={2.5}>
                  <Box color={{ base: 'red.600', _dark: 'red.400' }} display="inline-flex">
                    <Icon icon="lucide:file-minus-2" width={16} height={16} />
                  </Box>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.secondary"
                    textTransform="uppercase"
                    letterSpacing="wider"
                  >
                    Dados Excluídos
                  </Heading>
                </HStack>
                <Box
                  bg={{ base: 'rgba(254, 242, 242, 0.4)', _dark: 'rgba(127, 29, 29, 0.1)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rgba(254, 202, 202, 0.7)', _dark: 'rgba(153, 27, 27, 0.5)' }}
                  rounded="xl"
                  p={4}
                >
                  <Box
                    as="pre"
                    m={0}
                    fontSize="xs"
                    color="fg.primary"
                    fontFamily="mono"
                    whiteSpace="pre-wrap"
                    overflowWrap="break-word"
                  >
                    {JSON.stringify(dadosAntes, null, 2)}
                  </Box>
                </Box>
              </Box>
            )}
          </Stack>
        </Box>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={onClose}
            px={5}
            py={2.5}
            h="auto"
            rounded="xl"
            bg={{ base: 'rgba(226, 232, 240, 0.7)', _dark: 'slate.800' }}
            _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
            color={{ base: 'slate.700', _dark: 'slate.200' }}
            fontSize="xs"
            fontWeight="semibold"
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
