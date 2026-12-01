'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { CartaAntimicrobianoViewModal } from '@/components/prescricao/CartaAntimicrobianoViewModal';
import { TratamentoDispensacoesModal } from '@/components/prescricao/TratamentoDispensacoesModal';
import {
  tratamentoAntimicrobianoService as service,
  type LiberacaoTratamento,
  type StatusTratamentoFiltro,
  type TratamentoAtivo,
} from '@/services/tratamentoAntimicrobianoService';
import { CartaAntimicrobianoDados } from '@/types/internacao/prescricao';
import { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

const limite = 20;
const colunas = ['Paciente', 'Antimicrobiano', 'Dia do tratamento', 'Status', 'Início', 'Médico', 'Ações'];

function StatusBadge({ status, motivo }: { status?: string; motivo?: string | null }) {
  const s = (status || 'ATIVO').toUpperCase();

  if (s === 'SUSPENSO') {
    return (
      <Box>
        <Badge
          display="inline-flex"
          alignItems="center"
          gap="1.5"
          rounded="full"
          borderWidth="1px"
          borderColor={{ base: 'red.200', _dark: 'red.800/60' }}
          bg={{ base: 'red.50', _dark: 'red.950/50' }}
          px="2.5"
          py="0.5"
          fontSize="xs"
          fontWeight="semibold"
          color={{ base: 'red.700', _dark: 'red.300' }}
          title={motivo || undefined}
        >
          <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'red.500', _dark: 'red.400' }} />
          Suspenso
        </Badge>
        {motivo && (
          <Text fontSize="2xs" color="fg.muted" mt="1" maxW="48" truncate title={motivo}>
            {motivo}
          </Text>
        )}
      </Box>
    );
  }

  if (s === 'CONCLUIDO') {
    return (
      <Badge
        display="inline-flex"
        alignItems="center"
        gap="1.5"
        rounded="full"
        borderWidth="1px"
        borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
        bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
        px="2.5"
        py="0.5"
        fontSize="xs"
        fontWeight="semibold"
        color={{ base: 'blue.700', _dark: 'blue.300' }}
      >
        <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'blue.500', _dark: 'blue.400' }} />
        Concluído
      </Badge>
    );
  }

  return (
    <Badge
      display="inline-flex"
      alignItems="center"
      gap="1.5"
      rounded="full"
      borderWidth="1px"
      borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
      bg={{ base: 'emerald.50', _dark: 'emerald.950/50' }}
      px="2.5"
      py="0.5"
      fontSize="xs"
      fontWeight="semibold"
      color={{ base: 'emerald.700', _dark: 'emerald.300' }}
    >
      <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'emerald.500', _dark: 'emerald.400' }} />
      Ativo
    </Badge>
  );
}

export default function TratamentosPage() {
  return (
    <ProtectedRoute permission="dispensacao:pagina">
      <Tratamentos />
    </ProtectedRoute>
  );
}

function Tratamentos() {
  const [pacienteInput, setPacienteInput] = useState('');
  const [filtroPaciente, setFiltroPaciente] = useState('');
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroBusca, setFiltroBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<StatusTratamentoFiltro>('TODOS');

  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);
  const [resultado, setResultado] = useState<PaginatedResponse<TratamentoAtivo>>();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [carta, setCarta] = useState<CartaAntimicrobianoDados>();
  const [abrindo, setAbrindo] = useState<number>();
  const [abrindoDispensacoes, setAbrindoDispensacoes] = useState<number>();
  const [dispensacoesModal, setDispensacoesModal] = useState<{
    tratamento: TratamentoAtivo;
    liberacoes: LiberacaoTratamento[];
  } | null>(null);

  useEffect(() => {
    let ignorar = false;
    setCarregando(true);
    setErro('');
    service
      .listarAtivos((pagina - 1) * limite, limite, filtroBusca, statusFiltro, filtroPaciente)
      .then((dados) => {
        if (ignorar) return;
        setResultado(dados);
        const ultimaPagina = Math.max(1, dados.total_paginas);
        if (pagina > ultimaPagina) setPagina(ultimaPagina);
      })
      .catch((error) => {
        if (!ignorar) setErro(getApiErrorMessage(error, 'Não foi possível carregar os tratamentos.'));
      })
      .finally(() => {
        if (!ignorar) setCarregando(false);
      });
    return () => {
      ignorar = true;
    };
  }, [filtroBusca, filtroPaciente, statusFiltro, pagina, revisao]);

  async function abrirCarta(id: number) {
    if (abrindo !== undefined) return;
    setAbrindo(id);
    try {
      setCarta(await service.carta(id));
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível abrir a carta original.'));
    } finally {
      setAbrindo(undefined);
    }
  }

  async function abrirDispensacoes(tratamento: TratamentoAtivo) {
    if (abrindoDispensacoes !== undefined) return;
    setAbrindoDispensacoes(tratamento.id);
    try {
      const detalhe = await service.consultar(tratamento.id);
      setDispensacoesModal({
        tratamento,
        liberacoes: detalhe.liberacoes || [],
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar as dispensações do tratamento.'));
    } finally {
      setAbrindoDispensacoes(undefined);
    }
  }

  const temFiltrosAtivos = Boolean(
    pacienteInput || filtroPaciente || buscaInput || filtroBusca || statusFiltro !== 'TODOS',
  );

  return (
    <Flex h="calc(100vh - 5.5rem)" minH="0" direction="column" gap="4" color="fg.primary">
      <chakra.header
        flexShrink={0}
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={{ base: '4', sm: '5' }}
        shadow="xs"
      >
        <Flex wrap="wrap" align="center" justify="space-between" gap="3">
          <HStack gap="3.5">
            <Flex
              h="11"
              w="11"
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
              bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:clipboard-list" width={20} height={20} />
            </Flex>
            <Flex wrap="wrap" align="center" gap="2.5">
              <Heading
                as="h1"
                fontSize="xl"
                fontWeight="bold"
                letterSpacing="tight"
                color="fg.primary"
              >
                Tratamentos
              </Heading>
              {!carregando && !erro && (
                <Badge
                  display="inline-flex"
                  alignItems="center"
                  gap="1.5"
                  rounded="full"
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
                  bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
                  px="2.5"
                  py="0.5"
                  fontSize="xs"
                  fontWeight="semibold"
                  color={{ base: 'blue.700', _dark: 'blue.400' }}
                  fontVariantNumeric="tabular-nums"
                >
                  <Box
                    as="span"
                    h="1.5"
                    w="1.5"
                    rounded="full"
                    bg={{ base: 'blue.600', _dark: 'blue.400' }}
                  />
                  {resultado?.total ?? 0}
                </Badge>
              )}
            </Flex>
          </HStack>
          <Button
            type="button"
            onClick={() => setRevisao((valor) => valor + 1)}
            disabled={carregando}
            variant="outline"
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            px="3.5"
            py="2"
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            gap="2"
            _hover={{ bg: 'bg.subtle' }}
          >
            <Box
              as="span"
              display="inline-flex"
              animation={carregando ? 'spin 1s linear infinite' : undefined}
            >
              <Icon icon="lucide:refresh-cw" width={16} height={16} />
            </Box>
            Atualizar
          </Button>
        </Flex>

        <chakra.form
          onSubmit={(evento) => {
            evento.preventDefault();
            setPagina(1);
            setFiltroPaciente(pacienteInput.trim());
            setFiltroBusca(buscaInput.trim());
          }}
          mt="4"
          display="flex"
          flexWrap="wrap"
          alignItems="flex-end"
          gap="3"
          borderTopWidth="1px"
          borderColor="border.subtle"
          pt="4"
        >
          <chakra.label
            minW="48"
            flex="1"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Paciente
            <Box position="relative" mt="1.5">
              <Box
                pointerEvents="none"
                position="absolute"
                left="3.5"
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                zIndex={1}
                display="flex"
                alignItems="center"
              >
                <Icon icon="lucide:user" width={16} height={16} />
              </Box>
              <Input
                value={pacienteInput}
                onChange={(evento) => setPacienteInput(evento.target.value)}
                maxLength={150}
                placeholder="Filtrar por nome do paciente..."
                w="full"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                py="2.5"
                pl="10"
                pr="4"
                h="auto"
                fontSize="sm"
                fontWeight="medium"
                color="fg.primary"
                _placeholder={{ color: 'fg.muted' }}
                _focus={{
                  bg: 'bg.surface',
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px var(--chakra-colors-blue-500)',
                }}
              />
            </Box>
          </chakra.label>

          <chakra.label
            minW="44"
            flex="1"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Antimicrobiano
            <Box position="relative" mt="1.5">
              <Box
                pointerEvents="none"
                position="absolute"
                left="3.5"
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                zIndex={1}
                display="flex"
                alignItems="center"
              >
                <Icon icon="lucide:pill" width={16} height={16} />
              </Box>
              <Input
                value={buscaInput}
                onChange={(evento) => setBuscaInput(evento.target.value)}
                maxLength={150}
                placeholder="Filtrar por antimicrobiano..."
                w="full"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                py="2.5"
                pl="10"
                pr="4"
                h="auto"
                fontSize="sm"
                fontWeight="medium"
                color="fg.primary"
                _placeholder={{ color: 'fg.muted' }}
                _focus={{
                  bg: 'bg.surface',
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px var(--chakra-colors-blue-500)',
                }}
              />
            </Box>
          </chakra.label>

          <chakra.label
            w={{ base: 'full', sm: '44' }}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Status
            {(() => {
              const _col1 = createListCollection({ items: [{ value: "TODOS", label: "Todos os status" }, { value: "ATIVO", label: "Ativo" }, { value: "SUSPENSO", label: "Suspenso" }, { value: "CONCLUIDO", label: "Concluído" }] });
              return (
                <Select.Root collection={_col1} value={String((statusFiltro) ?? '') !== '' ? [String(statusFiltro)] : []} onValueChange={(details) => {
                  setStatusFiltro((details.value[0] ?? '') as StatusTratamentoFiltro);
                  setPagina(1);
                }} mt="1.5" size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" py="2.5" h="auto" fontSize="sm" fontWeight="medium" color="fg.primary">
                      <Select.ValueText placeholder='Selecione...' truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col1.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
          </chakra.label>

          <Button
            type="submit"
            rounded="xl"
            bg="blue.600"
            color="white"
            px="4"
            py="2.5"
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            shadow="sm"
            gap="2"
            _hover={{ bg: 'blue.700' }}
          >
            <Icon icon="lucide:search" width={16} height={16} /> Buscar
          </Button>
          {temFiltrosAtivos && (
            <IconButton
              type="button"
              aria-label="Limpar filtros"
              title="Limpar filtros"
              onClick={() => {
                setPacienteInput('');
                setFiltroPaciente('');
                setBuscaInput('');
                setFiltroBusca('');
                setStatusFiltro('TODOS');
                setPagina(1);
              }}
              variant="outline"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.subtle"
              px="3"
              py="2.5"
              h="auto"
              color="fg.secondary"
              _hover={{ bg: 'bg.muted' }}
            >
              <Icon icon="lucide:rotate-ccw" width={16} height={16} />
            </IconButton>
          )}
        </chakra.form>
      </chakra.header>

      <Flex
        as="section"
        minH="0"
        flex="1"
        direction="column"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="xs"
      >
        <Box w="full" flex="1" overflow="auto">
          {carregando ? (
            <TableSkeleton cols={colunas.length} />
          ) : erro ? (
            <Flex
              role="alert"
              m="5"
              align="center"
              gap="2"
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'red.800/50' }}
              bg={{ base: 'red.50', _dark: 'red.900/30' }}
              p="4"
              fontSize="sm"
              fontWeight="semibold"
              color={{ base: 'red.600', _dark: 'red.400' }}
            >
              <Box as="span" flexShrink={0} display="inline-flex">
                <Icon icon="lucide:circle-alert" width={16} height={16} />
              </Box>
              <span>{erro}</span>
            </Flex>
          ) : !resultado?.dados.length ? (
            <EmptyState
              title="Nenhum tratamento encontrado"
              icon={<Icon icon="lucide:clipboard-list" width={28} height={28} />}
            />
          ) : (
            <Table.Root size="sm" variant="line" whiteSpace="nowrap" fontSize="sm">
              <Table.Header
                position="sticky"
                top="0"
                zIndex={10}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
              >
                <Table.Row bg="transparent">
                  {colunas.map((coluna) => (
                    <Table.ColumnHeader
                      key={coluna}
                      scope="col"
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign={coluna === 'Ações' ? 'right' : 'left'}
                    >
                      {coluna}
                    </Table.ColumnHeader>
                  ))}
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {resultado.dados.map((tratamento) => (
                  <Table.Row
                    key={tratamento.id}
                    bg="transparent"
                    transition="background-color 0.15s"
                    _hover={{ bg: { base: 'blue.50/30', _dark: 'gray.800/40' } }}
                  >
                    <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                      <Text display="block" fontWeight="semibold" color="fg.primary">
                        {tratamento.paciente}
                      </Text>
                      <Text as="span" fontSize="xs" color="fg.muted">
                        {[
                          tratamento.setor,
                          tratamento.leito ? `Leito ${tratamento.leito}` : null,
                        ]
                          .filter(Boolean)
                          .join(' • ') || 'Sem leito informado'}
                      </Text>
                    </Table.Cell>
                    <Table.Cell px="5" py="3.5" fontWeight="medium" color="fg.secondary" borderColor="border.subtle">
                      {tratamento.nome}
                    </Table.Cell>
                    <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                      <Badge
                        display="inline-flex"
                        alignItems="center"
                        rounded="full"
                        borderWidth="1px"
                        borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
                        bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
                        px="2.5"
                        py="0.5"
                        fontSize="xs"
                        fontWeight="semibold"
                        color={{ base: 'blue.700', _dark: 'blue.300' }}
                        fontVariantNumeric="tabular-nums"
                      >
                        D{tratamento.dia} de {tratamento.duracao}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                      <StatusBadge status={tratamento.status} motivo={tratamento.motivo_suspensao} />
                    </Table.Cell>
                    <Table.Cell
                      px="5"
                      py="3.5"
                      color="fg.secondary"
                      fontVariantNumeric="tabular-nums"
                      borderColor="border.subtle"
                    >
                      {new Date(tratamento.inicio).toLocaleDateString('pt-BR', {
                        timeZone: 'America/Sao_Paulo',
                      })}
                    </Table.Cell>
                    <Table.Cell px="5" py="3.5" color="fg.secondary" borderColor="border.subtle">
                      {tratamento.profissional}
                    </Table.Cell>
                    <Table.Cell px="5" py="3.5" textAlign="right" borderColor="border.subtle">
                      <HStack
                        display="inline-flex"
                        justify="flex-end"
                        gap={1}
                        bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
                        p={1}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <IconButton
                          type="button"
                          aria-label="Ver dispensações do tratamento"
                          title="Ver dispensações do tratamento"
                          variant="ghost"
                          size="xs"
                          disabled={abrindoDispensacoes !== undefined}
                          onClick={() => abrirDispensacoes(tratamento)}
                          color="fg.muted"
                          rounded="lg"
                          _hover={{
                            color: { base: 'emerald.600', _dark: 'emerald.400' },
                            bg: 'bg.surface',
                          }}
                        >
                          <Icon
                            icon={abrindoDispensacoes === tratamento.id ? 'lucide:loader-2' : 'lucide:package-check'}
                            width={16}
                            height={16}
                          />
                        </IconButton>
                        <IconButton
                          type="button"
                          aria-label="Ver carta de antimicrobiano"
                          title="Ver carta de antimicrobiano"
                          variant="ghost"
                          size="xs"
                          disabled={abrindo !== undefined}
                          onClick={() => abrirCarta(tratamento.id)}
                          color="fg.muted"
                          rounded="lg"
                          _hover={{
                            color: { base: 'blue.600', _dark: 'blue.400' },
                            bg: 'bg.surface',
                          }}
                        >
                          <Icon
                            icon={abrindo === tratamento.id ? 'lucide:loader-2' : 'lucide:file-text'}
                            width={16}
                            height={16}
                          />
                        </IconButton>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>
        {!carregando && !erro && resultado && (
          <Box
            px="5"
            py="3.5"
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            mt="auto"
          >
            <Pagination
              paginaAtual={pagina}
              totalPaginas={Math.max(1, resultado.total_paginas)}
              totalRegistros={resultado.total}
              onPageChange={setPagina}
            />
          </Box>
        )}
      </Flex>
      {carta && <CartaAntimicrobianoViewModal isOpen {...carta} onClose={() => setCarta(undefined)} />}
      <TratamentoDispensacoesModal
        isOpen={Boolean(dispensacoesModal)}
        onClose={() => setDispensacoesModal(null)}
        tratamento={dispensacoesModal?.tratamento ?? null}
        liberacoes={dispensacoesModal?.liberacoes ?? []}
      />
    </Flex>
  );
}
