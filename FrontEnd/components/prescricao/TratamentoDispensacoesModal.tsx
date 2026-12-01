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
        maxH="88vh"
        direction="column"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3} minW={0}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.35)' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:package-check" width={20} height={20} />
            </Flex>
            <Box minW={0}>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" truncate>
                Dispensações do Tratamento
              </Heading>
              <HStack gap={2} mt={0.5} fontSize="xs" color="fg.muted" wrap="wrap">
                <Text fontWeight="semibold" color="fg.secondary">
                  {tratamento.paciente}
                </Text>
                <Text>•</Text>
                <Text>{tratamento.nome}</Text>
                <Badge
                  px={2}
                  py={0}
                  rounded="full"
                  fontSize="2xs"
                  fontWeight="semibold"
                  bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.35)' }}
                  color={{ base: 'brand.700', _dark: 'brand.300' }}
                >
                  D{tratamento.dia} de {tratamento.duracao}
                </Badge>
              </HStack>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            rounded="xl"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex={1} overflow="auto" w="full">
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
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Data da Dispensação
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Dia
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Solicitado por
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Quantidade
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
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
                    <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
                      {item.data ? dataHoraFmt.format(new Date(item.data)) : '—'}
                      {item.codigo_pedido && (
                        <Text fontSize="2xs" fontFamily="mono" color="fg.muted" mt={0.5}>
                          {item.codigo_pedido}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      {item.dia_tratamento != null ? (
                        <Badge
                          px={2.5}
                          py={0.5}
                          rounded="full"
                          fontSize="xs"
                          fontWeight="bold"
                          bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                        >
                          D{item.dia_tratamento}
                        </Badge>
                      ) : (
                        <Text fontSize="xs" color="fg.muted">—</Text>
                      )}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="medium" color="fg.primary">
                      {item.solicitante || '—'}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      <Text fontSize="xs" fontWeight="semibold" fontFamily="mono" color="fg.primary">
                        {formatarQuantidade(item.quantidade, item.unidade)}
                      </Text>
                      {item.lote && (
                        <Text fontSize="2xs" color="fg.muted" mt={0.5}>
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

        {/* Rodapé */}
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
          <Text fontSize="xs" color="fg.muted">
            Total de registros:{' '}
            <Text as="strong" color="fg.primary">
              {liberacoes.length}
            </Text>
          </Text>
          <Button
            type="button"
            size="sm"
            rounded="xl"
            px={5}
            py={2}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            bg={{ base: 'slate.900', _dark: 'slate.800' }}
            color="white"
            _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
            onClick={onClose}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
