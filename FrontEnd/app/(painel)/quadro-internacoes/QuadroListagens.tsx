import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Stack,
  Table,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { AltaHospitalarModal } from '@/components/internacao/AltaHospitalarModal';
import { CancelarAltaHospitalarModal } from '@/components/internacao/CancelarAltaHospitalarModal';
import { CancelarAltaMedicaModal } from '@/components/internacao/CancelarAltaMedicaModal';
import { InternacaoViewModal } from '@/components/internacao/InternacaoViewModal';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { internacaoService } from '@/services/internacaoService';
import { leitoService } from '@/services/leitoService';
import { setorService } from '@/services/setorService';
import {
  CondicaoAlta,
  StatusInternacao,
  type AltaQuadro,
  type Internacao,
  type InternacaoQuadro,
  type TransferenciaQuadro,
} from '@/types/internacao/internacao';
import { StatusLeito, type Leito, type Quarto } from '@/types/internacao/leito';
import type { Setor } from '@/types/estoque/estoque';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

const limite = 20;
const dataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

const colunasTransferencias = ['Data e hora', 'Paciente', 'Origem', 'Destino', 'Motivo', 'Ações'];
const colunasAltas = ['Alta Médica', 'Saída Hospitalar', 'Paciente', 'Enfermaria e leito', 'Situação', 'Condição', 'Ações'];
const colunasLeitos = ['Leito', 'Enfermaria / Quarto', 'Tipo', 'Status', 'Ações'];

const condicoesAlta: Record<string, string> = {
  [CondicaoAlta.MELHORA]: 'Melhora',
  MELHORADO: 'Melhora',
  CURADO: 'Curado',
  [CondicaoAlta.INALTERADO]: 'Inalterado',
  [CondicaoAlta.PIORA]: 'Piora',
  A_PEDIDO: 'A Pedido',
  TRANSFERIDO: 'Transferido',
  EVASAO: 'Evasão',
  [CondicaoAlta.OBITO]: 'Óbito',
};
const tiposLeito: Record<string, string> = {
  ENFERMARIA: 'Enfermaria',
  UTI: 'UTI',
  EMERGENCIA: 'Emergência',
  CIRURGIA: 'Cirurgia',
  ISOLAMENTO: 'Isolamento',
  OBSERVACAO: 'Observação',
  'OBSERVAÇÃO': 'Observação',
};

type AbaListagem = 'transferencias' | 'altas' | 'leitos';
export type SituacaoLeito = {
  nome: string;
  palette: 'emerald' | 'brand' | 'amber' | 'blue';
  pontoBg: string;
  icone: string;
  cardBorderColor: { base: string; _dark: string };
  cardHoverBorderColor: { base: string; _dark: string };
};

function formatarData(data: string | null) {
  return data ? dataHora.format(new Date(data)) : '—';
}

function obterIniciais(nome?: string) {
  if (!nome) return 'PC';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function Paciente({ paciente, num_ficha }: InternacaoQuadro) {
  return (
    <Flex align="center" gap={2.5} minW="180px">
      <Flex
        w={8}
        h={8}
        rounded="sm"
        bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
        color={{ base: 'brand.700', _dark: 'brand.300' }}
        borderWidth="1px"
        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
        align="center"
        justify="center"
        fontFamily="mono"
        fontSize="10px"
        fontWeight="700"
        letterSpacing="0.04em"
        flexShrink={0}
      >
        {obterIniciais(paciente.nome)}
      </Flex>
      <Box minW={0}>
        <Text fontSize="xs" fontWeight="600" color="fg.primary" truncate>
          {paciente.nome}
        </Text>
        <Text fontSize="11px" fontFamily="mono" color="fg.muted" fontVariantNumeric="tabular-nums">
          Ficha #{num_ficha}
        </Text>
      </Box>
    </Flex>
  );
}

function Local({
  enfermaria,
  leito,
  quarto,
}: {
  enfermaria?: string;
  leito?: string;
  quarto?: string;
}) {
  return (
    <Box>
      <Text fontSize="xs" fontWeight="600" color="fg.primary">
        {enfermaria ?? '—'}
      </Text>
      <Flex flexWrap="wrap" align="center" gap={1.5} mt={0.5}>
        {leito && (
          <Badge
            rounded="sm"
            px={1.5}
            py={0.5}
            fontFamily="mono"
            fontSize="10px"
            fontWeight="700"
            letterSpacing="0.04em"
            fontVariantNumeric="tabular-nums"
            bg="bg.subtle"
            color="fg.secondary"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            Leito {leito}
          </Badge>
        )}
        {quarto && (
          <Text fontSize="11px" color="fg.muted">
            {quarto}
          </Text>
        )}
      </Flex>
    </Box>
  );
}

function BotaoInternacao({
  registro,
  abrir,
}: {
  registro: InternacaoQuadro;
  abrir: (id: number) => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      rounded="sm"
      h="30px"
      px={2.5}
      bg="bg.surface"
      borderColor="border.subtle"
      color="fg.secondary"
      fontSize="xs"
      fontWeight="600"
      whiteSpace="nowrap"
      gap={1.5}
      cursor="pointer"
      _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
      onClick={() => abrir(registro.id)}
    >
      <Icon icon="lucide:eye" width={13} height={13} aria-hidden="true" />
      Detalhes
    </Button>
  );
}

function QuadroTabela<T extends { id: number }>({
  revisao,
  carregar,
  colunas,
  renderLinha,
  titulo,
  subtitulo,
  tituloVazio,
  icone,
}: {
  revisao: number;
  carregar: (skip: number, limit: number, signal: AbortSignal) => Promise<PaginatedResponse<T>>;
  colunas: string[];
  renderLinha: (linha: T) => ReactNode[];
  titulo: string;
  subtitulo: string;
  tituloVazio: string;
  icone: string;
}) {
  const [pagina, setPagina] = useState(1);
  const [tentativa, setTentativa] = useState(0);
  const [resultado, setResultado] = useState<{
    chave: string;
    dados?: PaginatedResponse<T>;
    erro?: string;
  }>();
  const chave = `${pagina}/${revisao}/${tentativa}`;
  const atual = resultado?.chave === chave ? resultado : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void carregar((pagina - 1) * limite, limite, controller.signal)
      .then((dados) => {
        if (controller.signal.aborted) return;
        if (pagina > Math.max(1, dados.total_paginas)) {
          setPagina(Math.max(1, dados.total_paginas));
          return;
        }
        setResultado({ chave, dados });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResultado({
            chave,
            erro: getApiErrorMessage(error, 'Não foi possível carregar os registros.'),
          });
        }
      });
    return () => controller.abort();
  }, [carregar, chave, pagina]);

  return (
    <Flex
      as="section"
      direction="column"
      minH={0}
      flex={1}
      overflow="hidden"
      bg="bg.surface"
    >
      {/* Cabeçalho da Listagem */}
      <Flex
        px={{ base: 5, md: 7 }}
        py={3.5}
        bg="bg.subtle"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        align="center"
        justify="space-between"
        gap={3}
        flexShrink={0}
      >
        <Flex align="center" gap={3} minW={0}>
          <Flex
            w={8}
            h={8}
            rounded="sm"
            bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            borderWidth="1px"
            borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon={icone} width={15} height={15} />
          </Flex>
          <Box minW={0}>
            <Heading
              as="h2"
              fontSize="md"
              fontWeight="700"
              letterSpacing="-0.02em"
              lineHeight="1.2"
              color="fg.primary"
              truncate
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {titulo}
            </Heading>
            <Text fontSize="11px" color="fg.muted" mt={0.5} truncate>
              {subtitulo}
            </Text>
          </Box>
        </Flex>

        {atual?.dados && (
          <Badge
            rounded="sm"
            px={2.5}
            py={1}
            fontFamily="mono"
            fontSize="11px"
            fontWeight="700"
            letterSpacing="0.04em"
            fontVariantNumeric="tabular-nums"
            bg="bg.surface"
            color="fg.secondary"
            borderWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
          >
            {atual.dados.total} {atual.dados.total === 1 ? 'registro' : 'registros'}
          </Badge>
        )}
      </Flex>

      <Box minH={0} flex={1} overflowX="auto" overflowY="auto" w="full">
        {!atual ? (
          <Box p={{ base: 5, md: 7 }}>
            <TableSkeleton rows={8} cols={colunas.length} />
          </Box>
        ) : atual.erro ? (
          <Box p={{ base: 5, md: 7 }}>
            <Stack
              gap={3}
              p={4}
              rounded="sm"
              bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              align="flex-start"
            >
              <Text role="alert" fontSize="xs" fontWeight="600" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                {atual.erro}
              </Text>
              <Button
                type="button"
                variant="outline"
                size="xs"
                rounded="sm"
                px={3}
                h="30px"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.primary"
                fontSize="xs"
                fontWeight="600"
                gap={1.5}
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong' }}
                onClick={() => setTentativa((valor) => valor + 1)}
              >
                <Icon icon="lucide:rotate-ccw" width={13} height={13} />
                Tentar novamente
              </Button>
            </Stack>
          </Box>
        ) : atual.dados?.dados.length ? (
          <Table.Root size="sm" interactive w="full">
            <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle">
              <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                {colunas.map((coluna) => (
                  <Table.ColumnHeader
                    key={coluna}
                    whiteSpace="nowrap"
                    px={5}
                    py={3}
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.1em"
                    color="fg.muted"
                  >
                    {coluna}
                  </Table.ColumnHeader>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {atual.dados.dados.map((linha) => (
                <Table.Row
                  key={linha.id}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  transition="background-color 0.12s ease"
                  _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                >
                  {renderLinha(linha).map((celula, indice) => (
                    <Table.Cell key={colunas[indice]} px={5} py={3.5} verticalAlign="middle" fontSize="xs">
                      {celula}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        ) : (
          <Flex h="full" align="center" justify="center" p={8}>
            <EmptyState title={tituloVazio} icon={<Icon icon={icone} width={28} height={28} />} />
          </Flex>
        )}
      </Box>

      {atual?.dados && atual.dados.total > 0 && (
        <chakra.footer
          px={{ base: 5, md: 7 }}
          py={2.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          flexShrink={0}
          mt="auto"
        >
          <Pagination
            paginaAtual={pagina}
            totalPaginas={atual.dados.total_paginas}
            totalRegistros={atual.dados.total}
            onPageChange={setPagina}
          />
        </chakra.footer>
      )}
    </Flex>
  );
}

function LeitosQuadro({
  revisao,
  situacoesLeito,
  verEnfermaria,
}: {
  revisao: number;
  situacoesLeito: Record<StatusLeito, SituacaoLeito>;
  verEnfermaria: (id: number) => void;
}) {
  const [enfermariaId, setEnfermariaId] = useState('');
  const [quartoId, setQuartoId] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<StatusLeito | ''>('');
  const [opcoes, setOpcoes] = useState<{ enfermarias: Setor[]; quartos: Quarto[] }>();
  const [erro, setErro] = useState('');
  const quartos = (opcoes?.quartos ?? []).filter(
    (quarto) => !enfermariaId || quarto.setor_id === Number(enfermariaId),
  );
  const nomesEnfermarias = new Map(opcoes?.enfermarias.map(({ id, nome }) => [id, nome]));
  const temFiltro = Boolean(enfermariaId || quartoId || statusFiltro);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.all([
      setorService.lists(0, 100, undefined, true, { possui_leitos: true }),
      leitoService.catalogos(signal),
    ])
      .then(([resposta, catalogos]) => {
        if (signal.aborted) return;
        setOpcoes({ enfermarias: resposta.dados, quartos: catalogos.quartos });
        setErro('');
      })
      .catch((error) => {
        if (!signal.aborted)
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os filtros.'));
      });
    return () => controller.abort();
  }, [revisao]);

  const listarLeitos = useCallback(
    (skip: number, limit: number, signal: AbortSignal) =>
      leitoService.listar(
        skip,
        limit,
        enfermariaId ? Number(enfermariaId) : undefined,
        undefined,
        undefined,
        statusFiltro || undefined,
        { quartoId: quartoId ? Number(quartoId) : undefined, signal },
      ),
    [enfermariaId, quartoId, statusFiltro],
  );

  return (
    <Flex direction="column" flex={1} minH={0} bg="bg.surface">
      <Box
        flexShrink={0}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        px={{ base: 5, md: 7 }}
        py={3.5}
      >
        <Flex direction={{ base: 'column', lg: 'row' }} align={{ lg: 'center' }} justify="space-between" gap={3}>
          {/* Chips de Status de Leito */}
          <Flex flexWrap="wrap" align="center" gap={1.5}>
            {[
              { valor: '' as const, label: 'Todos', palette: 'brand' as const, icone: 'lucide:layers' },
              { valor: StatusLeito.OCUPADO, label: 'Ocupados', palette: 'brand' as const, icone: 'lucide:bed-double' },
              { valor: StatusLeito.LIVRE, label: 'Desocupados', palette: 'emerald' as const, icone: 'lucide:bed' },
              { valor: StatusLeito.EM_MANUTENCAO, label: 'Indisponíveis', palette: 'amber' as const, icone: 'lucide:wrench' },
            ].map((chip) => {
              const ativo = statusFiltro === chip.valor;
              return (
                <chakra.button
                  key={chip.label}
                  type="button"
                  onClick={() => setStatusFiltro(chip.valor)}
                  aria-pressed={ativo}
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  h="36px"
                  px={3}
                  rounded="sm"
                  borderWidth="1px"
                  fontSize="xs"
                  fontWeight="600"
                  cursor="pointer"
                  transition="background-color 0.15s, border-color 0.15s, color 0.15s"
                  bg={ativo ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` } : 'bg.surface'}
                  borderColor={ativo ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` } : 'border.subtle'}
                  color={ativo ? 'white' : 'fg.secondary'}
                  _hover={ativo ? undefined : { borderColor: 'border.strong', color: 'fg.primary' }}
                  _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '2px' }}
                >
                  <Icon icon={chip.icone} width={13} height={13} />
                  <Text as="span">{chip.label}</Text>
                </chakra.button>
              );
            })}
          </Flex>

          {/* Filtros de Enfermaria e Quarto */}
          <Grid alignItems="center" gap={2} templateColumns={{ base: '1fr', sm: '200px 200px auto' }}>
            {(() => {
              const _col1 = createListCollection({ items: [{ value: '', label: "Todas as enfermarias" }, ...(opcoes?.enfermarias.map((enfermaria) => ({ value: String(enfermaria.id), label: String(enfermaria.nome) })) ?? [])] });
              return (
                <Select.Root collection={_col1} value={[String((enfermariaId) ?? '')]} onValueChange={(details) => {
                  setEnfermariaId((details.value[0] ?? ''));
                  setQuartoId('');
                }} disabled={!opcoes} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-label="Filtrar por enfermaria" rounded="sm" borderColor="border.subtle" bg="bg.surface" fontSize="xs" h="36px" _hover={{ borderColor: 'border.strong' }}>
                      <Select.ValueText placeholder="Todas as enfermarias" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="md" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col1.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              );
            })()}

            {(() => {
              const _col2 = createListCollection({ items: [{ value: '', label: "Todos os quartos" }, ...quartos.map((quarto) => ({ value: String(quarto.id), label: `${quarto.nome}${!enfermariaId && nomesEnfermarias.has(quarto.setor_id)
                      ? ` — ${nomesEnfermarias.get(quarto.setor_id)}`
                      : ''}` }))] });
              return (
                <Select.Root collection={_col2} value={[String((quartoId) ?? '')]} onValueChange={(details) => setQuartoId((details.value[0] ?? ''))} disabled={!quartos.length} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-label="Filtrar por quarto" rounded="sm" borderColor="border.subtle" bg="bg.surface" fontSize="xs" h="36px" _hover={{ borderColor: 'border.strong' }}>
                      <Select.ValueText placeholder="Todos os quartos" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="md" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col2.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              );
            })()}

            <Button
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              rounded="sm"
              px={3}
              bg="bg.surface"
              borderColor="border.subtle"
              color="fg.secondary"
              fontSize="xs"
              fontWeight="600"
              gap={1.5}
              cursor="pointer"
              _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
              disabled={!temFiltro}
              onClick={() => {
                setEnfermariaId('');
                setQuartoId('');
                setStatusFiltro('');
              }}
            >
              <Icon icon="lucide:rotate-ccw" width={13} height={13} />
              Limpar
            </Button>
          </Grid>
        </Flex>

        {erro && (
          <Box
            role="alert"
            mt={3}
            px={3.5}
            py={2.5}
            rounded="sm"
            bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
            borderLeftWidth="3px"
            borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
          >
            <Text fontSize="xs" fontWeight="600" color={{ base: 'rose.700', _dark: 'rose.300' }}>
              {erro}
            </Text>
          </Box>
        )}
      </Box>

      <QuadroTabela<Leito>
        key={`${enfermariaId}/${quartoId}/${statusFiltro}`}
        revisao={revisao}
        carregar={listarLeitos}
        colunas={colunasLeitos}
        titulo="Catálogo de Leitos da Unidade"
        subtitulo="Consulte disponibilidade, localização e tipo de cada leito"
        tituloVazio={
          temFiltro ? 'Nenhum leito encontrado para os filtros' : 'Nenhum leito cadastrado'
        }
        icone="lucide:bed-double"
        renderLinha={(leito) => {
          const situacao = situacoesLeito[leito.status];
          return [
            <Flex
              key="leito"
              display="inline-flex"
              align="center"
              gap={2}
              px={2.5}
              py={1}
              rounded="sm"
              bg={{ base: `${situacao.palette}.50`, _dark: `${situacao.palette}.950/60` }}
              color={{ base: `${situacao.palette}.700`, _dark: `${situacao.palette}.300` }}
              borderWidth="1px"
              borderColor={{ base: `${situacao.palette}.200`, _dark: `${situacao.palette}.800` }}
              fontFamily="mono"
              fontWeight="700"
              fontSize="xs"
              fontVariantNumeric="tabular-nums"
            >
              <Icon icon={situacao.icone} width={13} height={13} />
              Leito {leito.numero}
            </Flex>,
            <Local key="local" enfermaria={leito.setor?.nome} quarto={leito.quarto?.nome} />,
            <Text key="tipo" fontSize="xs" fontWeight="medium" color="fg.secondary">
              {leito.tipo_leito?.descricao ?? tiposLeito[leito.tipo] ?? leito.tipo}
            </Text>,
            <Badge
              key="status"
              colorPalette={situacao.palette}
              variant="subtle"
              rounded="sm"
              px={2}
              py={0.5}
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.04em"
              textTransform="uppercase"
              whiteSpace="nowrap"
              display="inline-flex"
              alignItems="center"
              gap={1.5}
            >
              <Icon icon={situacao.icone} width={11} height={11} />
              {leito.status_leito?.descricao ?? situacao.nome}
            </Badge>,
            <Button
              key="acao"
              type="button"
              variant="outline"
              size="xs"
              rounded="sm"
              h="30px"
              px={2.5}
              bg="bg.surface"
              borderColor="border.subtle"
              color="fg.secondary"
              fontSize="xs"
              fontWeight="600"
              whiteSpace="nowrap"
              gap={1.5}
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              onClick={() => verEnfermaria(leito.setor_id)}
            >
              <Icon icon="lucide:map-pin" width={13} height={13} aria-hidden="true" />
              Ver enfermaria
            </Button>,
          ];
        }}
      />
    </Flex>
  );
}

function DetalhesInternacao({ id, fechar }: { id: number; fechar: () => void }) {
  const [internacao, setInternacao] = useState<Internacao>();
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void internacaoService
      .get_by_id(id, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setInternacao(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setErro(getApiErrorMessage(error, 'Não foi possível carregar a internação.'));
      });
    return () => controller.abort();
  }, [id]);

  if (internacao) return <InternacaoViewModal isOpen onClose={fechar} internacao={internacao} />;
  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        as="section"
        role="dialog"
        aria-modal="true"
        aria-label="Detalhes da internação"
        w="full"
        maxW="sm"
        rounded="md"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={5}
        shadow="xl"
      >
        {erro ? (
          <Box
            role="alert"
            px={3.5}
            py={2.5}
            rounded="sm"
            bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
            borderLeftWidth="3px"
            borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
          >
            <Text fontSize="xs" fontWeight="600" color={{ base: 'rose.700', _dark: 'rose.300' }}>
              {erro}
            </Text>
          </Box>
        ) : (
          <Text role="status" fontSize="sm" color="fg.secondary">
            Carregando detalhes da internação…
          </Text>
        )}
        <Button
          type="button"
          variant="outline"
          size="xs"
          mt={4}
          rounded="sm"
          px={3}
          h="30px"
          bg="bg.surface"
          borderColor="border.subtle"
          color="fg.secondary"
          fontSize="xs"
          fontWeight="600"
          cursor="pointer"
          _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
          onClick={fechar}
        >
          Fechar
        </Button>
      </Box>
    </Flex>
  );
}

export function QuadroListagens({
  aba,
  revisao,
  situacoesLeito,
  verEnfermaria,
  onAtualizar,
}: {
  aba: AbaListagem;
  revisao: number;
  situacoesLeito: Record<StatusLeito, SituacaoLeito>;
  verEnfermaria: (id: number) => void;
  onAtualizar?: () => void;
}) {
  const [detalhesId, setDetalhesId] = useState<number>();
  const [altaHospitalarRegistro, setAltaHospitalarRegistro] = useState<AltaQuadro | null>(null);
  const [cancelarAltaRegistro, setCancelarAltaRegistro] = useState<AltaQuadro | null>(null);
  const [cancelarAltaMedicaRegistro, setCancelarAltaMedicaRegistro] = useState<AltaQuadro | null>(null);

  return (
    <>
      {aba === 'transferencias' && (
        <QuadroTabela<TransferenciaQuadro>
          revisao={revisao}
          carregar={internacaoService.listarTransferencias}
          colunas={colunasTransferencias}
          titulo="Histórico de Transferências de Leito"
          subtitulo="Movimentações internas de pacientes entre enfermarias e leitos"
          tituloVazio="Nenhuma transferência registrada"
          icone="lucide:arrow-left-right"
          renderLinha={(registro) => [
            <Text key="data" as="span" whiteSpace="nowrap" fontFamily="mono" fontSize="xs" color="fg.secondary" fontVariantNumeric="tabular-nums">
              {formatarData(registro.data_transferencia)}
            </Text>,
            <Paciente key="paciente" {...registro.internacao} />,
            <Local
              key="origem"
              enfermaria={registro.setor_origem?.nome}
              leito={registro.leito_origem?.numero}
            />,
            <Local
              key="destino"
              enfermaria={registro.setor_destino?.nome}
              leito={registro.leito_destino?.numero}
            />,
            <Text
              key="motivo"
              display="block"
              maxW="xs"
              color="fg.secondary"
              whiteSpace="pre-wrap"
              wordBreak="break-word"
            >
              {registro.motivo || '—'}
            </Text>,
            <BotaoInternacao key="acao" registro={registro.internacao} abrir={setDetalhesId} />,
          ]}
        />
      )}
      {aba === 'altas' && (
        <Can permissions={['alta_hospitalar:pagina', 'alta_hospitalar:ler']} matchAll fallback={<Text p={5} fontSize="sm" color="fg.muted">Sem permissão para consultar as altas hospitalares.</Text>}>
        <QuadroTabela<AltaQuadro>
          revisao={revisao}
          carregar={internacaoService.listarAltas}
          colunas={colunasAltas}
          titulo="Gestão de Altas (Médica e Hospitalar)"
          subtitulo="Pacientes com alta médica pendente de saída aparecem primeiro"
          tituloVazio="Nenhuma alta registrada"
          icone="lucide:log-out"
          renderLinha={(registro) => {
            const aguardandoHospitalar = registro.status === StatusInternacao.ATIVA;
            const condicaoExibicao =
              registro.condicao_alta_opcao?.nome ||
              (registro.condicao_alta ? condicoesAlta[registro.condicao_alta] || registro.condicao_alta : '—');

            return [
              <Text key="alta-medica" as="span" whiteSpace="nowrap" fontFamily="mono" fontSize="xs" color="fg.secondary" fontVariantNumeric="tabular-nums">
                {formatarData(registro.data_alta_medica)}
              </Text>,
              <Text
                key="alta-hospitalar"
                as="span"
                whiteSpace="nowrap"
                fontFamily="mono"
                fontSize="xs"
                fontVariantNumeric="tabular-nums"
                fontWeight={aguardandoHospitalar ? '700' : 'normal'}
                color={aguardandoHospitalar ? { base: 'amber.600', _dark: 'amber.400' } : 'fg.primary'}
              >
                {registro.data_alta ? formatarData(registro.data_alta) : 'Pendente'}
              </Text>,
              <Paciente key="paciente" {...registro} />,
              <Local
                key="local"
                enfermaria={registro.setor?.nome}
                leito={registro.leito?.numero}
              />,
              aguardandoHospitalar ? (
                <Badge
                  key="situacao"
                  colorPalette="amber"
                  variant="subtle"
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.04em"
                  textTransform="uppercase"
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                >
                  <Icon icon="lucide:clock" width={11} height={11} />
                  Aguardando Saída
                </Badge>
              ) : registro.status === StatusInternacao.OBITO ? (
                <Badge
                  key="situacao"
                  colorPalette="slate"
                  variant="subtle"
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.04em"
                  textTransform="uppercase"
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                >
                  <Icon icon="lucide:archive" width={11} height={11} />
                  Óbito
                </Badge>
              ) : (
                <Badge
                  key="situacao"
                  colorPalette="emerald"
                  variant="subtle"
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.04em"
                  textTransform="uppercase"
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                >
                  <Icon icon="lucide:check-circle-2" width={11} height={11} />
                  Alta Hospitalar
                </Badge>
              ),
              <Text key="condicao" as="span" fontSize="xs" fontWeight="medium" color="fg.secondary">
                {condicaoExibicao}
              </Text>,
              <HStack key="acao" gap={1.5} flexWrap="nowrap">
                {aguardandoHospitalar && <Can permissions={['alta_medica:pagina', 'alta_medica:excluir']} matchAll>
                  <Button type="button" colorPalette="rose" variant="outline" size="xs" rounded="sm" h="30px" onClick={() => setCancelarAltaMedicaRegistro(registro)}><Icon icon="lucide:undo-2" width={13} height={13} />Cancelar Alta Médica</Button>
                </Can>}
                {aguardandoHospitalar ? (
                  <Can permissions={['alta_hospitalar:pagina', 'alta_hospitalar:criar']} matchAll>
                    <Button
                      type="button"
                      colorPalette="emerald"
                      variant="solid"
                      size="xs"
                      rounded="sm"
                      h="30px"
                      px={3}
                      fontSize="xs"
                      fontWeight="600"
                      whiteSpace="nowrap"
                      gap={1.5}
                      cursor="pointer"
                      onClick={() => setAltaHospitalarRegistro(registro)}
                    >
                      <Icon icon="lucide:log-out" width={13} height={13} aria-hidden="true" />
                      Alta Hospitalar
                    </Button>
                  </Can>
                ) : (
                  <Can permissions={['alta_hospitalar:pagina', 'alta_hospitalar:excluir']} matchAll>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      rounded="sm"
                      h="30px"
                      px={2.5}
                      bg="transparent"
                      borderColor={{ base: 'rose.200', _dark: 'rose.800/70' }}
                      color={{ base: 'rose.600', _dark: 'rose.400' }}
                      fontSize="xs"
                      fontWeight="600"
                      whiteSpace="nowrap"
                      gap={1.5}
                      cursor="pointer"
                      _hover={{
                        bg: { base: 'rose.50', _dark: 'rose.950/40' },
                        borderColor: { base: 'rose.300', _dark: 'rose.700' },
                      }}
                      onClick={() => setCancelarAltaRegistro(registro)}
                    >
                      <Icon icon="lucide:undo-2" width={13} height={13} aria-hidden="true" />
                      Cancelar Alta
                    </Button>
                  </Can>
                )}
                <BotaoInternacao registro={registro} abrir={setDetalhesId} />
              </HStack>,
            ];
          }}
        />
        </Can>
      )}
      {aba === 'leitos' && (
        <LeitosQuadro
          revisao={revisao}
          situacoesLeito={situacoesLeito}
          verEnfermaria={verEnfermaria}
        />
      )}
      {detalhesId !== undefined && (
        <DetalhesInternacao
          key={detalhesId}
          id={detalhesId}
          fechar={() => setDetalhesId(undefined)}
        />
      )}
      <AltaHospitalarModal
        isOpen={!!altaHospitalarRegistro}
        registro={altaHospitalarRegistro}
        onClose={() => setAltaHospitalarRegistro(null)}
        onSuccess={() => {
          onAtualizar?.();
        }}
      />
      <CancelarAltaHospitalarModal
        isOpen={!!cancelarAltaRegistro}
        registro={cancelarAltaRegistro}
        onClose={() => setCancelarAltaRegistro(null)}
        onSuccess={() => {
          onAtualizar?.();
        }}
      />
      {cancelarAltaMedicaRegistro && <CancelarAltaMedicaModal registro={cancelarAltaMedicaRegistro} onClose={() => setCancelarAltaMedicaRegistro(null)} onSuccess={() => { onAtualizar?.(); }} />}
    </>
  );
}
