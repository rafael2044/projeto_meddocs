'use client';

import { permissaoEscala } from '@/config/permissoesEscalas';
import {
  useEffect,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can, useCan } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import {
  escalaAssistencialService,
  type PontuacoesFugulin,
  type RegistroEscala,
} from '@/services/escalaAssistencialService';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';
import { calcularFugulin, camposFugulin, classificarFugulin } from './fugulin';

const limite = 15;
const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

function obterDataHoraAtualLocal(): { data: string; hora: string } {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  const hora = String(agora.getHours()).padStart(2, '0');
  const minuto = String(agora.getMinutes()).padStart(2, '0');
  return { data: `${ano}-${mes}-${dia}`, hora: `${hora}:${minuto}` };
}

function estiloClassificacaoFugulin(palette: 'emerald' | 'blue' | 'amber' | 'orange' | 'red') {
  switch (palette) {
    case 'emerald':
      return {
        bg: { base: 'emerald.50', _dark: 'emerald.950/35' },
        color: { base: 'emerald.700', _dark: 'emerald.300' },
        borderColor: { base: 'emerald.200', _dark: 'emerald.800/60' },
      };
    case 'blue':
      return {
        bg: { base: 'brand.50', _dark: 'brand.950/35' },
        color: { base: 'brand.700', _dark: 'brand.300' },
        borderColor: { base: 'brand.200', _dark: 'brand.800/60' },
      };
    case 'amber':
    case 'orange':
      return {
        bg: { base: 'amber.50', _dark: 'amber.950/35' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        borderColor: { base: 'amber.200', _dark: 'amber.800/60' },
      };
    case 'red':
    default:
      return {
        bg: { base: 'rose.50', _dark: 'rose.950/35' },
        color: { base: 'rose.700', _dark: 'rose.300' },
        borderColor: { base: 'rose.200', _dark: 'rose.800/60' },
      };
  }
}

interface PainelFugulinProps {
  valores: Partial<PontuacoesFugulin>;
  setValores: Dispatch<SetStateAction<Partial<PontuacoesFugulin>>>;
  internacaoId: number;
  ativa: boolean;
  salvando: boolean;
  setSalvando: Dispatch<SetStateAction<boolean>>;
  onClose?: () => void;
}

export function PainelFugulin({
  valores,
  setValores,
  internacaoId,
  ativa,
  salvando,
  setSalvando,
  onClose,
}: PainelFugulinProps) {
  const podeLer = useCan({ permission: permissaoEscala('fugulin', 'ler') });
  const [inicial] = useState(obterDataHoraAtualLocal);
  const [dataRegistro, setDataRegistro] = useState(inicial.data);
  const [horaRegistro, setHoraRegistro] = useState(inicial.hora);

  const [pagina, setPagina] = useState(1);
  const [recarregar, setRecarregar] = useState(0);
  const [carregando, setCarregando] = useState(podeLer);
  const [erroLista, setErroLista] = useState('');
  const [erroForm, setErroForm] = useState('');
  const [historico, setHistorico] = useState<PaginatedResponse<RegistroEscala<'fugulin'>> | null>(
    null,
  );

  useEffect(() => {
    if (!podeLer) return;
    const ctrl = new AbortController();
    setCarregando(true);
    setErroLista('');

    escalaAssistencialService
      .listar(internacaoId, 'fugulin', (pagina - 1) * limite, limite, ctrl.signal)
      .then((res) => setHistorico(res))
      .catch((err) => {
        if (!ctrl.signal.aborted) {
          setErroLista(getApiErrorMessage(err, 'Não foi possível carregar o histórico da Escala de Fugulin.'));
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setCarregando(false);
      });

    return () => ctrl.abort();
  }, [internacaoId, pagina, recarregar, podeLer]);

  const totalPreenchidos = camposFugulin.filter((c) => valores[c.chave] !== undefined).length;
  const completo = totalPreenchidos === camposFugulin.length && Boolean(dataRegistro) && Boolean(horaRegistro);
  const scoreAtual =
    totalPreenchidos === camposFugulin.length
      ? calcularFugulin(valores as PontuacoesFugulin)
      : camposFugulin.reduce((acc, c) => acc + (valores[c.chave] ?? 0), 0);
  const classificacaoAtual =
    totalPreenchidos === camposFugulin.length ? classificarFugulin(scoreAtual) : null;

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!ativa || salvando || !completo) return;

    setErroForm('');
    setSalvando(true);
    try {
      const isoLocal = new Date(`${dataRegistro}T${horaRegistro}:00`).toISOString();
      await escalaAssistencialService.criar(internacaoId, 'fugulin', {
        ...(valores as PontuacoesFugulin),
        data_hora_registro: isoLocal,
      });
      toast.success('Avaliação da Escala de Fugulin registrada com sucesso.');
      setValores({});
      const novoAgora = obterDataHoraAtualLocal();
      setDataRegistro(novoAgora.data);
      setHoraRegistro(novoAgora.hora);
      setPagina(1);
      setRecarregar((r) => r + 1);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Não foi possível registrar a avaliação.');
      setErroForm(msg);
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Box flex={1} minH={0} overflowY="auto" p={{ base: 4, sm: 6 }}>
      <Stack gap={6}>
        {ativa && (
          <Can permission={permissaoEscala('fugulin', 'criar')}>
            <chakra.form onSubmit={handleSalvar}>
              <Stack
                gap={5}
                p={{ base: 4, sm: 5 }}
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
              >
                {/* Data, Hora e Resumo em Tempo Real */}
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} alignItems="end">
                  <Box>
                    <chakra.label
                      htmlFor="fugulin-data"
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      mb={1.5}
                    >
                      Data do Registro{' '}
                      <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        *
                      </Text>
                    </chakra.label>
                    <Input
                      id="fugulin-data"
                      type="date"
                      required
                      value={dataRegistro}
                      onChange={(e) => setDataRegistro(e.target.value)}
                      h="38px"
                      rounded="sm"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong', outline: 'none' }}
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="sm"
                      color="fg.primary"
                    />
                  </Box>

                  <Box>
                    <chakra.label
                      htmlFor="fugulin-hora"
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      mb={1.5}
                    >
                      Hora do Registro{' '}
                      <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        *
                      </Text>
                    </chakra.label>
                    <Input
                      id="fugulin-hora"
                      type="time"
                      required
                      value={horaRegistro}
                      onChange={(e) => setHoraRegistro(e.target.value)}
                      h="38px"
                      rounded="sm"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong', outline: 'none' }}
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="sm"
                      color="fg.primary"
                    />
                  </Box>

                  <Flex
                    align="center"
                    justify="space-between"
                    gap={3}
                    px={3.5}
                    py={2}
                    minH="38px"
                    rounded="sm"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    fontFamily="mono"
                  >
                    <Box minW={0}>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                        fontVariantNumeric="tabular-nums"
                        color="fg.muted"
                      >
                        Pontuação ({totalPreenchidos}/{camposFugulin.length})
                      </Text>
                      {classificacaoAtual ? (
                        (() => {
                          const estiloCls = estiloClassificacaoFugulin(classificacaoAtual.colorPalette);
                          return (
                            <Badge
                              mt={1}
                              variant="subtle"
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={estiloCls.borderColor}
                              bg={estiloCls.bg}
                              color={estiloCls.color}
                              px={2}
                              py={0.5}
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              textTransform="none"
                            >
                              {classificacaoAtual.rotulo}
                            </Badge>
                          );
                        })()
                      ) : (
                        <Text fontSize="xs" fontFamily="inherit" color="fg.muted" mt={0.5}>
                          Selecione todos os 12 itens
                        </Text>
                      )}
                    </Box>
                    <Text
                      fontSize="xl"
                      fontFamily="mono"
                      fontWeight="700"
                      fontVariantNumeric="tabular-nums"
                      color={classificacaoAtual ? 'fg.primary' : 'fg.muted'}
                    >
                      {scoreAtual} pts
                    </Text>
                  </Flex>
                </SimpleGrid>

                {erroForm && (
                  <Flex
                    align="center"
                    gap={2}
                    px={3.5}
                    py={2.5}
                    rounded="sm"
                    bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                    borderWidth="1px"
                    borderLeftWidth="3px"
                    borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                    borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                    <Text>{erroForm}</Text>
                  </Flex>
                )}

                {/* Grade dos 12 Indicadores (1 / 2 / 3 colunas conforme modelo) */}
                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
                  {camposFugulin.map((campo) => {
                    const selecionado = valores[campo.chave];
                    return (
                      <Stack
                        key={campo.chave}
                        gap={2}
                        p={3.5}
                        rounded="sm"
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor={
                          selecionado !== undefined
                            ? { base: 'brand.300', _dark: 'brand.800' }
                            : 'border.subtle'
                        }
                      >
                        <Flex align="center" justify="space-between" gap={2}>
                          <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                            {campo.rotulo}
                          </Text>
                          {selecionado !== undefined && (
                            <Badge
                              variant="subtle"
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                              bg={{ base: 'brand.50', _dark: 'brand.950/35' }}
                              color={{ base: 'brand.700', _dark: 'brand.300' }}
                              px={1.5}
                              py={0.5}
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              fontVariantNumeric="tabular-nums"
                            >
                              {selecionado} pt{selecionado > 1 ? 's' : ''}
                            </Badge>
                          )}
                        </Flex>

                        <Stack gap={1.5}>
                          {campo.opcoes.map(([valor, descricao]) => {
                            const ativo = selecionado === valor;
                            return (
                              <chakra.button
                                key={valor}
                                type="button"
                                onClick={() =>
                                  setValores((prev) => ({ ...prev, [campo.chave]: valor }))
                                }
                                w="full"
                                textAlign="left"
                                px={3}
                                py={2}
                                rounded="sm"
                                borderWidth="1px"
                                borderLeftWidth={ativo ? '3px' : '1px'}
                                fontSize="xs"
                                fontWeight={ativo ? 'semibold' : 'medium'}
                                cursor="pointer"
                                transition="all 0.15s"
                                bg={
                                  ativo
                                    ? { base: 'brand.50', _dark: 'brand.950/35' }
                                    : 'bg.surface'
                                }
                                borderColor={
                                  ativo
                                    ? { base: 'brand.300', _dark: 'brand.800' }
                                    : 'border.subtle'
                                }
                                borderLeftColor={
                                  ativo
                                    ? { base: 'brand.600', _dark: 'brand.400' }
                                    : 'border.subtle'
                                }
                                color={
                                  ativo
                                    ? { base: 'brand.700', _dark: 'brand.300' }
                                    : 'fg.secondary'
                                }
                                _hover={{
                                  bg: ativo
                                    ? { base: 'brand.50', _dark: 'brand.950/35' }
                                    : 'bg.subtle',
                                }}
                              >
                                <Text
                                  as="span"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  fontVariantNumeric="tabular-nums"
                                >
                                  {valor}
                                </Text>{' '}
                                - {descricao}
                              </chakra.button>
                            );
                          })}
                        </Stack>
                      </Stack>
                    );
                  })}
                </SimpleGrid>

                {/* Ações do Formulário */}
                <Flex justify="flex-end" align="center" gap={2.5} flexWrap="wrap" pt={1}>
                  {totalPreenchidos > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      h="36px"
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      disabled={salvando}
                      onClick={() => setValores({})}
                    >
                      Limpar seleção
                    </Button>
                  )}
                  {onClose && (
                    <Button
                      type="button"
                      variant="outline"
                      h="36px"
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="semibold"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.secondary"
                      disabled={salvando}
                      onClick={onClose}
                    >
                      Cancelar
                    </Button>
                  )}
                  <Button
                    type="submit"
                    h="36px"
                    rounded="sm"
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    color="white"
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                    px={4}
                    fontSize="xs"
                    fontWeight="semibold"
                    gap={2}
                    disabled={!completo || salvando}
                  >
                    <Icon
                      icon={salvando ? 'lucide:loader-2' : 'lucide:check'}
                      width={15}
                      height={15}
                    />
                    {salvando ? 'Salvando...' : 'Salvar Avaliação'}
                  </Button>
                </Flex>
              </Stack>
            </chakra.form>
          </Can>
        )}

        {/* Histórico de Avaliações */}
        {podeLer && (
          <Stack gap={3}>
            <Flex align="center" justify="space-between" gap={2}>
              <HStack gap={2}>
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                  <Icon icon="lucide:history" width={15} height={15} />
                </Box>
                <Heading
                  as="h3"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color="fg.muted"
                >
                  Histórico de Avaliações (Fugulin)
                </Heading>
                {historico && (
                  <Badge
                    rounded="sm"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    fontVariantNumeric="tabular-nums"
                    bg="bg.subtle"
                    color="fg.secondary"
                  >
                    {historico.total}
                  </Badge>
                )}
              </HStack>
            </Flex>

            {carregando ? (
              <TableSkeleton rows={4} cols={4} />
            ) : erroLista ? (
              <Box
                p={3.5}
                rounded="sm"
                borderWidth="1px"
                borderLeftWidth="3px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                fontSize="xs"
              >
                {erroLista}
              </Box>
            ) : !historico || historico.dados.length === 0 ? (
              <EmptyState
                title="Nenhuma avaliação registrada"
                description="As avaliações da Escala de Fugulin registradas para esta internação aparecerão aqui."
                icon={<Icon icon="lucide:clipboard-list" width={24} height={24} />}
              />
            ) : (
              <Box
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.surface"
                overflow="hidden"
              >
                <Box overflowX="auto">
                  <Table.Root size="sm" variant="line" fontSize="xs">
                    <Table.Header bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                      <Table.Row bg="transparent">
                        <Table.ColumnHeader
                          px={4}
                          py={2.5}
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color="fg.muted"
                        >
                          Data / Hora
                        </Table.ColumnHeader>
                        <Table.ColumnHeader
                          px={4}
                          py={2.5}
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color="fg.muted"
                        >
                          Profissional
                        </Table.ColumnHeader>
                        <Table.ColumnHeader
                          px={4}
                          py={2.5}
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color="fg.muted"
                        >
                          Pontuação
                        </Table.ColumnHeader>
                        <Table.ColumnHeader
                          px={4}
                          py={2.5}
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color="fg.muted"
                        >
                          Classificação Assistencial
                        </Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {historico.dados.map((reg) => {
                        const score = typeof reg.score_total === 'number' ? reg.score_total : 0;
                        const cls = classificarFugulin(score);
                        const estiloCls = estiloClassificacaoFugulin(cls.colorPalette);
                        return (
                          <Table.Row
                            key={reg.id}
                            borderBottomWidth="1px"
                            borderColor="border.subtle"
                            transition="background 0.15s"
                            _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                          >
                            <Table.Cell
                              px={4}
                              py={3}
                              whiteSpace="nowrap"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              color="fg.secondary"
                            >
                              {formatadorDataHora.format(new Date(reg.data_hora_registro))}
                            </Table.Cell>
                            <Table.Cell px={4} py={3} fontWeight="medium" color="fg.primary">
                              {reg.usuario?.nome || '—'}
                            </Table.Cell>
                            <Table.Cell
                              px={4}
                              py={3}
                              fontFamily="mono"
                              fontWeight="700"
                              fontVariantNumeric="tabular-nums"
                              color="fg.primary"
                            >
                              {score} pts
                            </Table.Cell>
                            <Table.Cell px={4} py={3}>
                              <Badge
                                variant="subtle"
                                rounded="sm"
                                borderWidth="1px"
                                borderColor={estiloCls.borderColor}
                                bg={estiloCls.bg}
                                color={estiloCls.color}
                                px={2}
                                py={0.5}
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="none"
                              >
                                {reg.classificacao || cls.rotulo}
                              </Badge>
                            </Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table.Body>
                  </Table.Root>
                </Box>

                {historico.total > limite && (
                  <Box px={4} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle">
                    <Pagination
                      paginaAtual={pagina}
                      totalPaginas={Math.max(1, Math.ceil(historico.total / limite))}
                      totalRegistros={historico.total}
                      onPageChange={setPagina}
                    />
                  </Box>
                )}
              </Box>
            )}
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
