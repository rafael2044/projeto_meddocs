'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { EmptyState } from '@/components/Skeleton';
import type {
  LiberacaoTratamento,
  TratamentoAtivo,
} from '@/services/tratamentoAntimicrobianoService';

interface TratamentoDispensacoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  tratamento: TratamentoAtivo | null;
  liberacoes: LiberacaoTratamento[];
}

const dataHoraFmt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

function formatarQuantidade(valor: string, unidade?: string | null) {
  const num = Number(valor);
  const texto = Number.isFinite(num)
    ? num.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
    : valor;
  return unidade ? `${texto} ${unidade}` : texto;
}

export function TratamentoDispensacoesModal({
  isOpen,
  onClose,
  tratamento,
  liberacoes,
}: TratamentoDispensacoesModalProps) {
  if (!isOpen || !tratamento) return null;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="4xl"
        maxH="88vh"
        direction="column"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          justify="space-between"
          align="flex-start"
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
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={1}
            >
              RASTREAMENTO ANTIMICROBIANO • FARMÁCIA
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color="fg.primary"
              truncate
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Dispensações do Tratamento
            </Heading>
            <HStack gap={2} mt={1} fontSize="xs" color="fg.muted" wrap="wrap">
              <Text fontWeight="600" color="fg.secondary">
                {tratamento.paciente}
              </Text>
              <Text>•</Text>
              <Text>{tratamento.nome}</Text>
              <Badge
                px={2}
                py={0.5}
                rounded="sm"
                fontSize="10px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontWeight="700"
                bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
              >
                D{tratamento.dia} de {tratamento.duracao}
              </Badge>
            </HStack>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar modal"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            onClick={onClose}
            color="fg.muted"
            rounded="sm"
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex={1} overflowY="auto" overflowX="auto" w="full">
          {liberacoes.length === 0 ? (
            <Box py={10}>
              <EmptyState
                title="Nenhuma dispensação registrada"
                description="Ainda não houve liberação deste antimicrobiano pela farmácia para este tratamento."
                icon={<Icon icon="lucide:package-open" width={28} height={28} />}
              />
            </Box>
          ) : (
            <Table.Root size="sm" variant="line" w="full">
              <Table.Header
                position="sticky"
                top={0}
                zIndex={10}
                bg="bg.subtle"
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Table.Row bg="transparent">
                  <Table.ColumnHeader
                    px={5}
                    py={3}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Data da Dispensação
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    px={5}
                    py={3}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Dia
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    px={5}
                    py={3}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Solicitado por
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    px={5}
                    py={3}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Quantidade
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    px={5}
                    py={3}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Dispensado por
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body fontSize="sm">
                {liberacoes.map((item, index) => (
                  <Table.Row
                    key={`${item.movimentacao_id}-${index}`}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    _hover={{ bg: 'bg.subtle' }}
                  >
                    <Table.Cell
                      px={5}
                      py={3.5}
                      whiteSpace="nowrap"
                      fontSize="xs"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      color="fg.secondary"
                    >
                      {item.data ? dataHoraFmt.format(new Date(item.data)) : '—'}
                      {item.codigo_pedido && (
                        <Text
                          fontSize="10px"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          color="fg.muted"
                          mt={0.5}
                        >
                          {item.codigo_pedido}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      {item.dia_tratamento != null ? (
                        <Badge
                          px={2}
                          py={0.5}
                          rounded="sm"
                          fontSize="11px"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontWeight="700"
                          bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                        >
                          D{item.dia_tratamento}
                        </Badge>
                      ) : (
                        <Text fontSize="xs" color="fg.muted">
                          —
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="500" color="fg.primary">
                      {item.solicitante || '—'}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontWeight="600"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        color="fg.primary"
                      >
                        {formatarQuantidade(item.quantidade, item.unidade)}
                      </Text>
                      {item.lote && (
                        <Text
                          fontSize="10px"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          color="fg.muted"
                          mt={0.5}
                        >
                          Lote: {item.lote}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
                      {item.dispensado_por || item.usuario || '—'}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Text
            fontSize="11px"
            fontFamily="mono"
            fontVariantNumeric="tabular-nums"
            color="fg.muted"
          >
            Total de registros:{' '}
            <Text as="strong" color="fg.primary">
              {liberacoes.length}
            </Text>
          </Text>
          <Button
            type="button"
            variant="outline"
            h="36px"
            px={4}
            rounded="sm"
            bg="bg.surface"
            borderColor="border.subtle"
            fontSize="xs"
            fontWeight="600"
            color="fg.secondary"
            cursor="pointer"
            _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
            onClick={onClose}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
