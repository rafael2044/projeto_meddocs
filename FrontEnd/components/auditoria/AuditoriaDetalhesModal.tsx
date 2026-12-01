'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { AuditoriaLog } from '@/types/core/auditoria';

interface AuditoriaDetalhesModalProps {
  isOpen: boolean;
  onClose: () => void;
  log: AuditoriaLog | null;
}

function formatarValor(valor: unknown): string {
  if (valor === null || valor === undefined) return '—';
  if (typeof valor === 'object') return JSON.stringify(valor, null, 2);
  return String(valor);
}

function renderBadgeAcao(acao: string) {
  const map: Record<
    string,
    { label: string; bg: { base: string; _dark: string }; color: { base: string; _dark: string } }
  > = {
    CREATE: {
      label: 'Criação',
      bg: { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' },
      color: { base: 'emerald.700', _dark: 'emerald.400' },
    },
    UPDATE: {
      label: 'Atualização',
      bg: { base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.16)' },
      color: { base: 'amber.700', _dark: 'amber.400' },
    },
    DELETE: {
      label: 'Exclusão',
      bg: { base: 'red.50', _dark: 'rgba(239, 68, 68, 0.16)' },
      color: { base: 'red.700', _dark: 'red.400' },
    },
  };
  const item = map[acao] || {
    label: acao,
    bg: { base: 'bg.subtle', _dark: 'bg.subtle' },
    color: { base: 'fg.secondary', _dark: 'fg.secondary' },
  };
  return (
    <Badge px={2.5} py={0.5} rounded="full" fontSize="xs" fontWeight="semibold" bg={item.bg} color={item.color} textTransform="none">
      {item.label}
    </Badge>
  );
}

export function AuditoriaDetalhesModal({ isOpen, onClose, log }: AuditoriaDetalhesModalProps) {
  if (!isOpen || !log) return null;

  const dadosAntes = log.dados_antes || {};
  const dadosDepois = log.dados_depois || {};
  const camposAlterados = log.campos_alterados || [];
  const todosCampos = [...new Set([...Object.keys(dadosAntes), ...Object.keys(dadosDepois)])];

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
        maxW="3xl"
        maxH="88vh"
        overflow="hidden"
      >
        <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" align="center" justify="space-between" flexShrink={0}>
          <HStack gap={3}>
            <Flex
              w={9}
              h={9}
              rounded="lg"
              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:file-search" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Detalhes da Auditoria
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Entidade: {log.entidade} • Registro #{log.entidade_id}
              </Text>
            </Box>
          </HStack>
          <IconButton type="button" variant="ghost" size="sm" aria-label="Fechar" onClick={onClose} color="fg.muted">
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={5}>
            <SimpleGrid columns={{ base: 2, sm: 4 }} gap={3}>
              <Box bg="bg.subtle" rounded="xl" p={3} borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted" mb={1}>
                  Ação
                </Text>
                {renderBadgeAcao(log.acao)}
              </Box>
              <Box bg="bg.subtle" rounded="xl" p={3} borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted" mb={1}>
                  Usuário
                </Text>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                  {log.usuario?.nome || 'Sistema'}
                </Text>
              </Box>
              <Box bg="bg.subtle" rounded="xl" p={3} borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted" mb={1}>
                  IP
                </Text>
                <Text fontSize="sm" fontFamily="mono" fontWeight="medium" color="fg.primary">
                  {log.ip_address || '—'}
                </Text>
              </Box>
              <Box bg="bg.subtle" rounded="xl" p={3} borderWidth="1px" borderColor="border.subtle">
                <Text fontSize="xs" color="fg.muted" mb={1}>
                  Data / Hora
                </Text>
                <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                  {new Date(log.criado_em).toLocaleString('pt-BR')}
                </Text>
              </Box>
            </SimpleGrid>

            {camposAlterados.length > 0 && (
              <Box>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
                  Campos alterados ({camposAlterados.length})
                </Text>
                <Flex wrap="wrap" gap={1.5}>
                  {camposAlterados.map((campo) => (
                    <Badge
                      key={campo}
                      px={2.5}
                      py={1}
                      rounded="md"
                      fontFamily="mono"
                      fontSize="xs"
                      bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                      color={{ base: 'brand.700', _dark: 'brand.300' }}
                      textTransform="none"
                    >
                      {campo}
                    </Badge>
                  ))}
                </Flex>
              </Box>
            )}

            {log.acao === 'UPDATE' && todosCampos.length > 0 && (
              <Box borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
                <Table.Root size="sm" w="full">
                  <Table.Header bg="bg.subtle">
                    <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                      <Table.ColumnHeader px={4} py={2.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Campo
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={2.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Antes
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={2.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Depois
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {todosCampos.map((campo) => {
                      const alterado = camposAlterados.includes(campo);
                      return (
                        <Table.Row
                          key={campo}
                          bg={alterado ? { base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.08)' } : undefined}
                          borderBottomWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Table.Cell px={4} py={2.5} fontSize="xs" fontFamily="mono" fontWeight="semibold" color="fg.primary">
                            {campo}
                          </Table.Cell>
                          <Table.Cell px={4} py={2.5} fontSize="xs" fontFamily="mono" color={{ base: 'red.600', _dark: 'red.400' }} wordBreak="break-all">
                            {formatarValor(dadosAntes[campo])}
                          </Table.Cell>
                          <Table.Cell px={4} py={2.5} fontSize="xs" fontFamily="mono" color={{ base: 'emerald.600', _dark: 'emerald.400' }} wordBreak="break-all">
                            {formatarValor(dadosDepois[campo])}
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>
              </Box>
            )}

            {log.acao === 'CREATE' && Object.keys(dadosDepois).length > 0 && (
              <Box bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="xl" p={4}>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
                  Dados criados
                </Text>
                <Box as="pre" m={0} fontSize="xs" color="fg.primary" fontFamily="mono" whiteSpace="pre-wrap" overflowWrap="break-word">
                  {JSON.stringify(dadosDepois, null, 2)}
                </Box>
              </Box>
            )}

            {log.acao === 'DELETE' && Object.keys(dadosAntes).length > 0 && (
              <Box bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="xl" p={4}>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
                  Dados excluídos
                </Text>
                <Box as="pre" m={0} fontSize="xs" color="fg.primary" fontFamily="mono" whiteSpace="pre-wrap" overflowWrap="break-word">
                  {JSON.stringify(dadosAntes, null, 2)}
                </Box>
              </Box>
            )}
          </Stack>
        </Box>

        <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end" flexShrink={0}>
          <Button type="button" onClick={onClose} h="36px" px={5} rounded="lg" bg="brand.600" _hover={{ bg: 'brand.700' }} color="white" fontSize="xs" fontWeight="semibold">
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
