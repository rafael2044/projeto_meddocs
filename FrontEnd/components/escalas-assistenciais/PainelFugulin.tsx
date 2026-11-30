'use client';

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
  const podeLer = useCan({ permission: 'escala_assistencial:ler' });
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
          <Can permission="escala_assistencial:criar">
            <chakra.form onSubmit={handleSalvar}>
              <Stack
                gap={5}
                p={{ base: 4, sm: 5 }}
                rounded="2xl"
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
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Data do Registro <Text as="span" color="red.500">*</Text>
                    </chakra.label>
                    <Input
                      id="fugulin-data"
                      type="date"
                      required
                      value={dataRegistro}
                      onChange={(e) => setDataRegistro(e.target.value)}
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      fontSize="sm"
                      color="fg.primary"
                    />
                  </Box>

                  <Box>
                    <chakra.label
                      htmlFor="fugulin-hora"
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Hora do Registro <Text as="span" color="red.500">*</Text>
                    </chakra.label>
                    <Input
                      id="fugulin-hora"
                      type="time"
                      required
                      value={horaRegistro}
                      onChange={(e) => setHoraRegistro(e.target.value)}
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      fontSize="sm"
                      color="fg.primary"
                    />
                  </Box>

                  <Flex
                    align="center"
                    justify="space-between"
                    gap={3}
                    px={4}
                    py={2.5}
                    rounded="xl"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Box minW={0}>
                      <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                        Pontuação ({totalPreenchidos}/{camposFugulin.length})
                      </Text>
                      {classificacaoAtual ? (
                        <Badge
                          mt={1}
                          colorPalette={classificacaoAtual.colorPalette}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          textTransform="none"
                        >
                          {classificacaoAtual.rotulo}
                        </Badge>
                      ) : (
                        <Text fontSize="xs" color="fg.muted" mt={0.5}>
                          Selecione todos os 12 itens
                        </Text>
                      )}
                    </Box>
                    <Text
                      fontSize="xl"
                      fontWeight="bold"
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
                    rounded="xl"
                    bg={{ base: 'red.50', _dark: 'red.950/30' }}
                    borderWidth="1px"
                    borderColor={{ base: 'red.200', _dark: 'red.800' }}
                    color={{ base: 'red.700', _dark: 'red.300' }}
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
                        rounded="xl"
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor={
                          selecionado !== undefined
                            ? { base: 'blue.200', _dark: 'blue.900/70' }
                            : 'border.subtle'
                        }
                      >
                        <Flex align="center" justify="space-between" gap={2}>
                          <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                            {campo.rotulo}
                          </Text>
                          {selecionado !== undefined && (
                            <Badge
                              colorPalette="blue"
                              variant="subtle"
                              rounded="md"
                              px={1.5}
                              py={0}
                              fontSize="2xs"
                              fontWeight="bold"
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
                                rounded="lg"
                                borderWidth="1px"
                                fontSize="xs"
                                fontWeight={ativo ? 'semibold' : 'medium'}
                                cursor="pointer"
                                transition="all 0.15s"
                                bg={
                                  ativo
                                    ? { base: 'blue.50', _dark: 'blue.950/60' }
                                    : 'bg.surface'
                                }
                                borderColor={
                                  ativo
                                    ? { base: 'blue.500', _dark: 'blue.500' }
                                    : 'border.subtle'
                                }
                                color={
                                  ativo
                                    ? { base: 'blue.700', _dark: 'blue.300' }
                                    : 'fg.secondary'
                                }
                                _hover={{
                                  bg: ativo
                                    ? { base: 'blue.50', _dark: 'blue.950/60' }
                                    : 'bg.subtle',
                                }}
                              >
                                {valor} - {descricao}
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
                      size="sm"
                      rounded="xl"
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
                      size="sm"
                      rounded="xl"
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
                    size="sm"
                    colorPalette="blue"
                    rounded="xl"
                    px={5}
                    gap={2}
                    disabled={!completo || salvando}
                  >
                    <Icon
                      icon={salvando ? 'lucide:loader-2' : 'lucide:check'}
                      width={16}
                      height={16}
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
                <Box color="fg.muted" display="inline-flex">
                  <Icon icon="lucide:history" width={16} height={16} />
                </Box>
                <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.secondary">
                  Histórico de Avaliações (Fugulin)
                </Heading>
                {historico && (
                  <Badge
                    rounded="full"
                    px={2}
                    py={0.5}
                    fontSize="2xs"
                    bg="bg.subtle"
                    color="fg.muted"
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
                p={4}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                bg={{ base: 'red.50', _dark: 'red.950/30' }}
                color={{ base: 'red.700', _dark: 'red.300' }}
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
                rounded="2xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.surface"
                overflow="hidden"
              >
                <Box overflowX="auto">
                  <Table.Root size="sm" variant="line" fontSize="xs">
                    <Table.Header bg="bg.subtle">
                      <Table.Row>
                        <Table.ColumnHeader px={4} py={3} color="fg.muted">
                          Data / Hora
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3} color="fg.muted">
                          Profissional
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3} color="fg.muted">
                          Pontuação
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3} color="fg.muted">
                          Classificação Assistencial
                        </Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {historico.dados.map((reg) => {
                        const score = typeof reg.score_total === 'number' ? reg.score_total : 0;
                        const cls = classificarFugulin(score);
                        return (
                          <Table.Row key={reg.id}>
                            <Table.Cell px={4} py={3} whiteSpace="nowrap" color="fg.secondary">
                              {formatadorDataHora.format(new Date(reg.data_hora_registro))}
                            </Table.Cell>
                            <Table.Cell px={4} py={3} fontWeight="medium" color="fg.primary">
                              {reg.usuario?.nome || '—'}
                            </Table.Cell>
                            <Table.Cell px={4} py={3} fontWeight="bold" fontVariantNumeric="tabular-nums">
                              {score} pts
                            </Table.Cell>
                            <Table.Cell px={4} py={3}>
                              <Badge
                                colorPalette={cls.colorPalette}
                                variant="subtle"
                                rounded="full"
                                px={2.5}
                                py={0.5}
                                fontSize="xs"
                                fontWeight="semibold"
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
                  <Box px={4} py={3} borderTopWidth="1px" borderColor="border.subtle">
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
