import {
  Badge,
  Box,
  Flex,
  HStack,
  IconButton,
  SimpleGrid,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { EmptyState } from '@/components/Skeleton';
import type { RegistroBalanco, RegistroBalancoCreate } from '@/services/balancoHidricoService';
import type { TipoRegistroBalanco } from '@/types/internacao/balancoHidrico';

export type RegistroPendente = Pick<RegistroBalanco, 'item' | 'via'> & {
  idLocal: number;
  dados: RegistroBalancoCreate;
};

export const tipos = {
  GANHO: {
    rotulo: 'Entrada',
    icone: 'lucide:arrow-down-left',
    palette: 'sky' as const,
    bg: { base: 'sky.50', _dark: 'rgba(12, 74, 110, 0.3)' },
    color: { base: 'sky.700', _dark: 'sky.300' },
    borderColor: { base: 'sky.200', _dark: 'rgba(7, 89, 133, 0.6)' },
    dotBg: 'sky.500',
    checkedBg: { base: 'sky.50', _dark: 'rgba(8, 47, 73, 0.5)' },
    checkedColor: { base: 'sky.800', _dark: 'sky.200' },
    checkedBorderColor: 'sky.500',
  },
  PERDA: {
    rotulo: 'Saída',
    icone: 'lucide:arrow-up-right',
    palette: 'rose' as const,
    bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' },
    color: { base: 'rose.700', _dark: 'rose.300' },
    borderColor: { base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' },
    dotBg: 'rose.500',
    checkedBg: { base: 'rose.50', _dark: 'rgba(76, 5, 25, 0.5)' },
    checkedColor: { base: 'rose.800', _dark: 'rose.200' },
    checkedBorderColor: 'rose.500',
  },
} satisfies Record<TipoRegistroBalanco, Record<string, unknown>>;

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const medida = (valor: string | null) =>
  valor === null ? '—' : decimal.format(Number(valor));

export function BalancoTotais({
  ganhos,
  perdas,
  saldo,
}: {
  ganhos: number | string;
  perdas: number | string;
  saldo: number | string;
}) {
  const saldoNum = Number(saldo);
  const saldoStyle =
    saldoNum > 0
      ? {
          bg: { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.3)' },
          color: { base: 'emerald.700', _dark: 'emerald.300' },
          borderColor: { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' },
          dotBg: 'emerald.500',
          valorColor: { base: 'emerald.700', _dark: 'emerald.300' },
        }
      : saldoNum < 0
        ? {
            bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.3)' },
            color: { base: 'amber.700', _dark: 'amber.300' },
            borderColor: { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' },
            dotBg: 'amber.500',
            valorColor: { base: 'amber.700', _dark: 'amber.300' },
          }
        : {
            bg: { base: 'slate.100', _dark: 'slate.800' },
            color: { base: 'slate.700', _dark: 'slate.200' },
            borderColor: { base: 'slate.200', _dark: 'slate.700' },
            dotBg: 'slate.400',
            valorColor: 'fg.primary',
          };

  const cards = [
    {
      rotulo: 'Total de entradas',
      subtitulo: 'Infusões, dieta e ingesta',
      valor: ganhos,
      sinal: '+',
      bg: tipos.GANHO.bg,
      color: tipos.GANHO.color,
      borderColor: tipos.GANHO.borderColor,
      dotBg: tipos.GANHO.dotBg,
      icone: tipos.GANHO.icone,
      valorColor: { base: 'sky.700', _dark: 'sky.300' },
    },
    {
      rotulo: 'Total de saídas',
      subtitulo: 'Diurese, drenos e perdas',
      valor: perdas,
      sinal: '−',
      bg: tipos.PERDA.bg,
      color: tipos.PERDA.color,
      borderColor: tipos.PERDA.borderColor,
      dotBg: tipos.PERDA.dotBg,
      icone: tipos.PERDA.icone,
      valorColor: { base: 'rose.700', _dark: 'rose.300' },
    },
    {
      rotulo: 'Saldo hídrico',
      subtitulo:
        saldoNum > 0
          ? 'Balanço positivo'
          : saldoNum < 0
            ? 'Balanço negativo'
            : 'Balanço neutro',
      valor: saldo,
      sinal: saldoNum > 0 ? '+' : '',
      icone: 'lucide:scale',
      bg: saldoStyle.bg,
      color: saldoStyle.color,
      borderColor: saldoStyle.borderColor,
      dotBg: saldoStyle.dotBg,
      valorColor: saldoStyle.valorColor,
    },
  ];

  return (
    <SimpleGrid as="dl" columns={{ base: 1, sm: 3 }} gap={3}>
      {cards.map(({ rotulo, subtitulo, valor, sinal, bg, color, borderColor, dotBg, icone, valorColor }) => (
        <Flex
          key={rotulo}
          align="center"
          justify="space-between"
          gap={3}
          rounded="xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          p={3.5}
          shadow="xs"
        >
          <Flex align="center" gap={3} minW={0}>
            <Flex
              h={10}
              w={10}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              borderWidth="1px"
              bg={bg}
              color={color}
              borderColor={borderColor}
            >
              <Icon icon={icone} width={20} height={20} />
            </Flex>
            <Box minW={0}>
              <HStack gap={1.5}>
                <Box h={2} w={2} rounded="full" flexShrink={0} bg={dotBg} />
                <Box
                  as="dt"
                  truncate
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                >
                  {rotulo}
                </Box>
              </HStack>
              <Box
                as="dd"
                mt={0.5}
                fontSize="md"
                fontWeight="bold"
                fontVariantNumeric="tabular-nums"
                color={valorColor}
              >
                {sinal && Number(valor) > 0 ? sinal : ''}
                {decimal.format(Number(valor))}{' '}
                <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.muted">
                  mL
                </Text>
              </Box>
              <Text truncate fontSize="2xs" color="fg.muted">
                {subtitulo}
              </Text>
            </Box>
          </Flex>
        </Flex>
      ))}
    </SimpleGrid>
  );
}

export function BalancoTabela({
  registros,
  onRemover,
  bloqueado,
}: {
  registros: (RegistroBalanco | RegistroPendente)[];
  onRemover?: (id: number) => void;
  bloqueado?: boolean;
}) {
  if (registros.length === 0) {
    return (
      <EmptyState
        title={onRemover ? 'Nenhum item no lote' : 'Nenhum registro de balanço hídrico'}
        description={
          onRemover
            ? 'Use Adicionar para incluir o primeiro item.'
            : 'Os registros desta internação aparecerão aqui.'
        }
        icon={<Icon icon="lucide:droplets" width={28} height={28} />}
      />
    );
  }

  return (
    <Box overflowX="auto">
      <Table.Root size="sm" w="full" textAlign="left">
        <Table.Header
          position="sticky"
          top={0}
          zIndex={10}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
          backdropFilter="blur(4px)"
        >
          <Table.Row bg="transparent">
            {[
              'Data e hora',
              'Tipo',
              'Item',
              'Via',
              'Volume (mL)',
              'Peso (g)',
              'Ocorrências',
              'Observações',
              onRemover ? 'Ações' : 'Profissional',
            ].map((coluna) => (
              <Table.ColumnHeader
                key={coluna}
                whiteSpace="nowrap"
                px={4}
                py={3.5}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.muted"
                textTransform="none"
              >
                {coluna}
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {registros.map((registro) => {
            const dados = 'idLocal' in registro ? registro.dados : registro;
            const tipo = tipos[dados.tipo_registro];
            return (
              <Table.Row
                key={'idLocal' in registro ? registro.idLocal : registro.id}
                borderBottomWidth="1px"
                borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.6)' }}
                transition="background 0.15s"
                _hover={{ bg: { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
              >
                <Table.Cell
                  whiteSpace="nowrap"
                  px={4}
                  py={3.5}
                  fontWeight="medium"
                  fontVariantNumeric="tabular-nums"
                  color="fg.primary"
                >
                  <HStack gap={1.5} display="inline-flex">
                    <Box color="slate.400" flexShrink={0}>
                      <Icon icon="lucide:clock" width={14} height={14} />
                    </Box>
                    <Text as="span">
                      {dados.data_registro.split('-').reverse().join('/')}{' '}
                      {dados.hora_registro.slice(0, 5)}
                    </Text>
                  </HStack>
                </Table.Cell>
                <Table.Cell px={4} py={3.5}>
                  <Flex
                    as="span"
                    display="inline-flex"
                    align="center"
                    gap={1.5}
                    rounded="lg"
                    borderWidth="1px"
                    px={2.5}
                    py={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={tipo.bg}
                    color={tipo.color}
                    borderColor={tipo.borderColor}
                  >
                    <Icon icon={tipo.icone} width={14} height={14} /> {tipo.rotulo}
                  </Flex>
                </Table.Cell>
                <Table.Cell
                  minW="128px"
                  wordBreak="break-word"
                  px={4}
                  py={3.5}
                  fontWeight="semibold"
                  color="fg.primary"
                >
                  {registro.item.descricao}
                </Table.Cell>
                <Table.Cell minW="96px" wordBreak="break-word" px={4} py={3.5}>
                  <Badge
                    variant="subtle"
                    colorPalette="slate"
                    rounded="md"
                    px={2}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="medium"
                    textTransform="none"
                  >
                    {registro.via.nome}
                  </Badge>
                </Table.Cell>
                <Table.Cell
                  px={4}
                  py={3.5}
                  fontWeight="semibold"
                  fontVariantNumeric="tabular-nums"
                  color="fg.primary"
                >
                  {medida(dados.volume_ml)}
                </Table.Cell>
                <Table.Cell
                  px={4}
                  py={3.5}
                  fontWeight="semibold"
                  fontVariantNumeric="tabular-nums"
                  color="fg.primary"
                >
                  {medida(dados.peso_g)}
                </Table.Cell>
                <Table.Cell
                  px={4}
                  py={3.5}
                  fontVariantNumeric="tabular-nums"
                  color="fg.secondary"
                >
                  {dados.ocorrencias ?? '—'}
                </Table.Cell>
                <Table.Cell
                  minW="128px"
                  maxW="xs"
                  whiteSpace="pre-wrap"
                  wordBreak="break-word"
                  px={4}
                  py={3.5}
                  fontSize="xs"
                  color="fg.muted"
                >
                  {dados.observacoes || '—'}
                </Table.Cell>
                <Table.Cell px={4} py={3.5} fontSize="xs" fontWeight="medium" color="fg.secondary">
                  {'idLocal' in registro ? (
                    <IconButton
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={bloqueado}
                      onClick={() => onRemover?.(registro.idLocal)}
                      aria-label={`Remover ${registro.item.descricao} do lote`}
                      rounded="xl"
                      borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                      bg={{ base: 'rgba(255, 241, 242, 0.7)', _dark: 'rgba(136, 19, 55, 0.2)' }}
                      color={{ base: 'rose.600', _dark: 'rose.400' }}
                      _hover={{ bg: { base: 'rose.100', _dark: 'rgba(136, 19, 55, 0.4)' } }}
                    >
                      <Icon icon="lucide:trash-2" width={16} height={16} />
                    </IconButton>
                  ) : (
                    registro.profissional.nome
                  )}
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}
