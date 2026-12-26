'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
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
    {
      label: string;
      bg: { base: string; _dark: string };
      color: { base: string; _dark: string };
      borderColor: { base: string; _dark: string };
    }
  > = {
    CREATE: {
      label: 'Criação',
      bg: { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' },
      color: { base: 'emerald.700', _dark: 'emerald.400' },
      borderColor: { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' },
    },
    UPDATE: {
      label: 'Atualização',
      bg: { base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.14)' },
      color: { base: 'amber.700', _dark: 'amber.400' },
      borderColor: { base: 'amber.200', _dark: 'rgba(245, 158, 11, 0.3)' },
    },
    DELETE: {
      label: 'Exclusão',
      bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' },
      color: { base: 'rose.700', _dark: 'rose.400' },
      borderColor: { base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' },
    },
  };
  const item = map[acao] || {
    label: acao,
    bg: { base: 'bg.surface', _dark: 'bg.surface' },
    color: { base: 'fg.secondary', _dark: 'fg.secondary' },
    borderColor: { base: 'border.subtle', _dark: 'border.subtle' },
  };
  return (
    <Badge
      px={2}
      py={0.5}
      rounded="sm"
      borderWidth="1px"
      borderColor={item.borderColor}
      fontSize="10px"
      fontFamily="mono"
      fontWeight="700"
      letterSpacing="0.06em"
      textTransform="uppercase"
      bg={item.bg}
      color={item.color}
    >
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

  const swissBorder = 'border.subtle';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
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
        role="dialog"
        aria-modal="true"
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="3xl"
        maxH="88vh"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          align="flex-start"
          justify="space-between"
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
              REGISTRO DE AUDITORIA • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Detalhes da Auditoria
            </Heading>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} mt={0.5}>
              Entidade: {log.entidade} • Registro #{log.entidade_id}
            </Text>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            aria-label="Fechar"
            onClick={onClose}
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
            <SimpleGrid columns={{ base: 2, sm: 4 }} gap={3}>
              <Box bg={swissSubtle} rounded="sm" p={3} borderWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Ação
                </Text>
                {renderBadgeAcao(log.acao)}
              </Box>
              <Box bg={swissSubtle} rounded="sm" p={3} borderWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Usuário
                </Text>
                <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                  {log.usuario?.nome || 'Sistema'}
                </Text>
                {log.cargo_nome && <Text fontSize="xs" color="fg.muted" mt={1}>Cargo ativo: {log.cargo_nome}</Text>}
              </Box>
              <Box bg={swissSubtle} rounded="sm" p={3} borderWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  IP
                </Text>
                <Text fontSize="sm" fontFamily="mono" fontWeight="500" color={swissFgPrimary}>
                  {log.ip_address || '—'}
                </Text>
              </Box>
              <Box bg={swissSubtle} rounded="sm" p={3} borderWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Data / Hora
                </Text>
                <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={swissFgPrimary}>
                  {new Date(log.criado_em).toLocaleString('pt-BR')}
                </Text>
              </Box>
            </SimpleGrid>

            {camposAlterados.length > 0 && (
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={2}
                >
                  Campos alterados ({camposAlterados.length})
                </Text>
                <Flex wrap="wrap" gap={1.5}>
                  {camposAlterados.map((campo) => (
                    <Badge
                      key={campo}
                      px={2.5}
                      py={1}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.3)' }}
                      fontFamily="mono"
                      fontSize="11px"
                      fontWeight="600"
                      bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.14)' }}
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
              <Box borderWidth="1px" borderColor={swissBorder} rounded="sm" overflow="hidden">
                <Table.Root size="sm" w="full">
                  <Table.Header bg={swissSubtle}>
                    <Table.Row borderBottomWidth="1px" borderColor={swissBorder}>
                      <Table.ColumnHeader
                        px={4}
                        py={2.5}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        Campo
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        px={4}
                        py={2.5}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        Antes
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        px={4}
                        py={2.5}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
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
                          borderColor={swissBorder}
                        >
                          <Table.Cell px={4} py={2.5} fontSize="xs" fontFamily="mono" fontWeight="600" color={swissFgPrimary}>
                            {campo}
                          </Table.Cell>
                          <Table.Cell
                            px={4}
                            py={2.5}
                            fontSize="xs"
                            fontFamily="mono"
                            color={{ base: 'rose.600', _dark: 'rose.400' }}
                            wordBreak="break-all"
                          >
                            {formatarValor(dadosAntes[campo])}
                          </Table.Cell>
                          <Table.Cell
                            px={4}
                            py={2.5}
                            fontSize="xs"
                            fontFamily="mono"
                            color={{ base: 'emerald.600', _dark: 'emerald.400' }}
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
            )}

            {log.acao === 'CREATE' && Object.keys(dadosDepois).length > 0 && (
              <Box
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                rounded="sm"
                p={4}
              >
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={2}
                >
                  Dados criados
                </Text>
                <Box
                  as="pre"
                  m={0}
                  fontSize="xs"
                  color={swissFgPrimary}
                  fontFamily="mono"
                  whiteSpace="pre-wrap"
                  overflowWrap="break-word"
                >
                  {JSON.stringify(dadosDepois, null, 2)}
                </Box>
              </Box>
            )}

            {log.acao === 'DELETE' && Object.keys(dadosAntes).length > 0 && (
              <Box
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                rounded="sm"
                p={4}
              >
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={2}
                >
                  Dados excluídos
                </Text>
                <Box
                  as="pre"
                  m={0}
                  fontSize="xs"
                  color={swissFgPrimary}
                  fontFamily="mono"
                  whiteSpace="pre-wrap"
                  overflowWrap="break-word"
                >
                  {JSON.stringify(dadosAntes, null, 2)}
                </Box>
              </Box>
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
            {log.entidade} #{log.entidade_id}
          </Text>
          <Button
            type="button"
            onClick={onClose}
            h="36px"
            px={5}
            rounded="sm"
            bg={swissInk}
            _hover={{ bg: swissInkHover }}
            color="white"
            fontSize="xs"
            fontWeight="600"
            letterSpacing="0.02em"
            cursor="pointer"
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
