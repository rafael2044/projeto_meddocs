import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  NativeSelect,
  Stack,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { InternacaoViewModal } from '@/components/internacao/InternacaoViewModal';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { internacaoService } from '@/services/internacaoService';
import { leitoService } from '@/services/leitoService';
import { enfermariaService } from '@/services/enfermariaService';
import {
  CondicaoAlta,
  StatusInternacao,
  type AltaQuadro,
  type Internacao,
  type InternacaoQuadro,
  type TransferenciaQuadro,
} from '@/types/internacao/internacao';
import type { Leito, Quarto, StatusLeito } from '@/types/internacao/leito';
import type { Enfermaria } from '@/types/internacao/enfermaria';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

const limite = 20;
const dataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

const colunasTransferencias = ['Data e hora', 'Paciente', 'Origem', 'Destino', 'Motivo', 'Ações'];
const colunasAltas = ['Data e hora', 'Paciente', 'Enfermaria e leito', 'Desfecho', 'Condição', 'Ações'];
const colunasLeitos = ['Leito', 'Enfermaria', 'Tipo', 'Status', 'Ações'];

const condicoesAlta: Record<CondicaoAlta, string> = {
  [CondicaoAlta.MELHORA]: 'Melhora',
  [CondicaoAlta.INALTERADO]: 'Inalterado',
  [CondicaoAlta.PIORA]: 'Piora',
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
  palette: 'emerald' | 'blue' | 'amber';
  pontoBg: string;
  icone: string;
  cardBorderColor: { base: string; _dark: string };
  cardHoverBorderColor: { base: string; _dark: string };
};

function formatarData(data: string | null) {
  return data ? dataHora.format(new Date(data)) : '—';
}

function Paciente({ paciente, num_ficha }: InternacaoQuadro) {
  return (
    <Box>
      <Text fontWeight="semibold" color="fg.primary">
        {paciente.nome}
      </Text>
      <Text fontSize="xs" color="fg.muted">
        Ficha {num_ficha}
      </Text>
    </Box>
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
      <Text fontWeight="medium" color="fg.primary">
        {enfermaria ?? '—'}
      </Text>
      {leito && (
        <Text fontSize="xs" color="fg.muted">
          Leito {leito}
        </Text>
      )}
      {quarto && (
        <Text fontSize="xs" color="fg.muted">
          {quarto}
        </Text>
      )}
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
      variant="ghost"
      colorPalette="blue"
      size="xs"
      rounded="lg"
      px={2.5}
      py={1.5}
      h="auto"
      fontSize="xs"
      fontWeight="semibold"
      whiteSpace="nowrap"
      onClick={() => abrir(registro.id)}
    >
      <Icon icon="lucide:eye" width={16} height={16} aria-hidden="true" />
      Ver internação
    </Button>
  );
}

function QuadroTabela<T extends { id: number }>({
  revisao,
  carregar,
  colunas,
  renderLinha,
  tituloVazio,
  icone,
}: {
  revisao: number;
  carregar: (skip: number, limit: number, signal: AbortSignal) => Promise<PaginatedResponse<T>>;
  colunas: string[];
  renderLinha: (linha: T) => ReactNode[];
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
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      shadow="xs"
    >
      <Box minH={0} flex={1} overflow="auto">
        {!atual ? (
          <TableSkeleton rows={8} cols={colunas.length} />
        ) : atual.erro ? (
          <Stack gap={3} p={5} align="flex-start">
            <Text role="alert" fontSize="sm" fontWeight="semibold" color={{ base: 'rose.700', _dark: 'rose.300' }}>
              {atual.erro}
            </Text>
            <Button
              type="button"
              variant="ghost"
              colorPalette="blue"
              size="xs"
              rounded="lg"
              px={2.5}
              py={1.5}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              onClick={() => setTentativa((valor) => valor + 1)}
            >
              <Icon icon="lucide:rotate-ccw" width={16} height={16} />
              Tentar novamente
            </Button>
          </Stack>
        ) : atual.dados?.dados.length ? (
          <Table.Root size="sm" interactive w="full">
            <Table.Header
              position="sticky"
              top={0}
              zIndex={10}
              bg="bg.subtle"
            >
              <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                {colunas.map((coluna) => (
                  <Table.ColumnHeader
                    key={coluna}
                    whiteSpace="nowrap"
                    px={5}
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
              {atual.dados.dados.map((linha) => (
                <Table.Row
                  key={linha.id}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  _hover={{ bg: 'bg.subtle' }}
                >
                  {renderLinha(linha).map((celula, indice) => (
                    <Table.Cell key={colunas[indice]} px={5} py={3.5} verticalAlign="top" fontSize="sm">
                      {celula}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        ) : (
          <EmptyState title={tituloVazio} icon={<Icon icon={icone} width={28} height={28} />} />
        )}
      </Box>
      {atual?.dados && atual.dados.total > 0 && (
        <chakra.footer
          px={5}
          py={3.5}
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
  const [opcoes, setOpcoes] = useState<{ enfermarias: Enfermaria[]; quartos: Quarto[] }>();
  const [erro, setErro] = useState('');
  const quartos = (opcoes?.quartos ?? []).filter(
    (quarto) => !enfermariaId || quarto.enfermaria_id === Number(enfermariaId),
  );
  const nomesEnfermarias = new Map(opcoes?.enfermarias.map(({ id, nome }) => [id, nome]));
  const temFiltro = Boolean(enfermariaId || quartoId);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void Promise.all([enfermariaService.listarParaSelecao(signal), leitoService.catalogos(signal)])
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
        undefined,
        { quartoId: quartoId ? Number(quartoId) : undefined, signal },
      ),
    [enfermariaId, quartoId],
  );

  return (
    <>
      <Box
        mb={4}
        flexShrink={0}
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={4}
        shadow="xs"
      >
        <Grid alignItems="end" gap={3} templateColumns={{ base: '1fr', sm: '1fr 1fr auto' }}>
          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
            Enfermaria
            <Box mt={1.5}>
              <NativeSelect.Root disabled={!opcoes}>
                <NativeSelect.Field
                  value={enfermariaId}
                  onChange={(event) => {
                    setEnfermariaId(event.target.value);
                    setQuartoId('');
                  }}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  fontSize="sm"
                  fontWeight="normal"
                >
                  <option value="">Todas as enfermarias</option>
                  {opcoes?.enfermarias.map((enfermaria) => (
                    <option key={enfermaria.id} value={enfermaria.id}>
                      {enfermaria.nome}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          </chakra.label>

          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
            Quarto
            <Box mt={1.5}>
              <NativeSelect.Root disabled={!quartos.length}>
                <NativeSelect.Field
                  value={quartoId}
                  onChange={(event) => setQuartoId(event.target.value)}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  fontSize="sm"
                  fontWeight="normal"
                >
                  <option value="">Todos os quartos</option>
                  {quartos.map((quarto) => (
                    <option key={quarto.id} value={quarto.id}>
                      {quarto.nome}
                      {!enfermariaId && nomesEnfermarias.has(quarto.enfermaria_id)
                        ? ` — ${nomesEnfermarias.get(quarto.enfermaria_id)}`
                        : ''}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          </chakra.label>

          <Button
            type="button"
            variant="subtle"
            colorPalette="slate"
            size="sm"
            rounded="xl"
            px={3}
            py={2}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            disabled={!temFiltro}
            onClick={() => {
              setEnfermariaId('');
              setQuartoId('');
            }}
          >
            <Icon icon="lucide:rotate-ccw" width={16} height={16} />
            Limpar filtros
          </Button>
        </Grid>
        {erro && (
          <Text role="alert" mt={2} fontSize="xs" color={{ base: 'rose.700', _dark: 'rose.300' }}>
            {erro}
          </Text>
        )}
      </Box>

      <QuadroTabela<Leito>
        key={`${enfermariaId}/${quartoId}`}
        revisao={revisao}
        carregar={listarLeitos}
        colunas={colunasLeitos}
        tituloVazio={
          temFiltro ? 'Nenhum leito encontrado para os filtros' : 'Nenhum leito cadastrado'
        }
        icone="lucide:bed-double"
        renderLinha={(leito) => {
          const situacao = situacoesLeito[leito.status];
          return [
            <Text key="leito" as="span" fontWeight="semibold">
              {leito.numero}
            </Text>,
            <Local key="local" enfermaria={leito.enfermaria?.nome} quarto={leito.quarto?.nome} />,
            leito.tipo_leito?.descricao ?? tiposLeito[leito.tipo] ?? leito.tipo,
            <Badge
              key="status"
              colorPalette={situacao.palette}
              variant="subtle"
              rounded="full"
              px={2.5}
              py={0.5}
              fontSize="xs"
              fontWeight="semibold"
              whiteSpace="nowrap"
              display="inline-flex"
              alignItems="center"
              gap={1.5}
            >
              <Box h={1.5} w={1.5} rounded="full" bg={situacao.pontoBg} />
              {leito.status_leito?.descricao ?? situacao.nome}
            </Badge>,
            <Button
              key="acao"
              type="button"
              variant="ghost"
              colorPalette="blue"
              size="xs"
              rounded="lg"
              px={2.5}
              py={1.5}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              whiteSpace="nowrap"
              onClick={() => verEnfermaria(leito.enfermaria_id)}
            >
              <Icon icon="lucide:map-pin" width={16} height={16} aria-hidden="true" />
              Ver enfermaria
            </Button>,
          ];
        }}
      />
    </>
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
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={5}
        shadow="2xl"
      >
        <Text role={erro ? 'alert' : 'status'} fontSize="sm" color="fg.secondary">
          {erro || 'Carregando detalhes da internação…'}
        </Text>
        <Button
          type="button"
          variant="ghost"
          colorPalette="blue"
          size="xs"
          mt={3}
          rounded="lg"
          px={2.5}
          py={1.5}
          h="auto"
          fontSize="xs"
          fontWeight="semibold"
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
}: {
  aba: AbaListagem;
  revisao: number;
  situacoesLeito: Record<StatusLeito, SituacaoLeito>;
  verEnfermaria: (id: number) => void;
}) {
  const [detalhesId, setDetalhesId] = useState<number>();

  return (
    <>
      {aba === 'transferencias' && (
        <QuadroTabela<TransferenciaQuadro>
          revisao={revisao}
          carregar={internacaoService.listarTransferencias}
          colunas={colunasTransferencias}
          tituloVazio="Nenhuma transferência registrada"
          icone="lucide:arrow-left-right"
          renderLinha={(registro) => [
            <Text key="data" as="span" whiteSpace="nowrap">
              {formatarData(registro.data_transferencia)}
            </Text>,
            <Paciente key="paciente" {...registro.internacao} />,
            <Local
              key="origem"
              enfermaria={registro.enfermaria_origem?.nome}
              leito={registro.leito_origem?.numero}
            />,
            <Local
              key="destino"
              enfermaria={registro.enfermaria_destino?.nome}
              leito={registro.leito_destino?.numero}
            />,
            <Text
              key="motivo"
              display="block"
              maxW="xs"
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
        <QuadroTabela<AltaQuadro>
          revisao={revisao}
          carregar={internacaoService.listarAltas}
          colunas={colunasAltas}
          tituloVazio="Nenhuma alta registrada"
          icone="lucide:log-out"
          renderLinha={(registro) => [
            <Text key="data" as="span" whiteSpace="nowrap">
              {formatarData(registro.data_alta)}
            </Text>,
            <Paciente key="paciente" {...registro} />,
            <Local
              key="local"
              enfermaria={registro.enfermaria?.nome}
              leito={registro.leito?.numero}
            />,
            registro.status === StatusInternacao.OBITO ? 'Óbito' : 'Alta',
            registro.condicao_alta ? condicoesAlta[registro.condicao_alta] : '—',
            <BotaoInternacao key="acao" registro={registro} abrir={setDetalhesId} />,
          ]}
        />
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
    </>
  );
}
