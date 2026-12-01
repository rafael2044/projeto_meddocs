'use client';

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Table,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { contaPagarService } from '@/services/contaPagarService';
import { profissionalService } from '@/services/profissionalService';
import { ApuracaoContrato, AuxiliaresFinanceiros, ContratoProfissional } from '@/types/financeiro/contaPagar';
import { Profissional, TipoProfissional } from '@/types/accounts/profissional';
import { getApiErrorMessage } from '@/utils/apiError';

const money = (value: number) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const modalInputProps = {
  w: 'full',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  px: 3.5,
  py: 2.5,
  fontSize: 'sm',
  fontWeight: 'medium',
  color: 'fg.primary',
  _focus: { borderColor: 'brand.500' },
};

export default function ContratosProfissionaisPage() {
  const [contratos, setContratos] = useState<ContratoProfissional[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<ContratoProfissional | null>(null);
  const [apurando, setApurando] = useState<ContratoProfissional | null>(null);
  const [competenciaApuracao, setCompetenciaApuracao] = useState('');
  const [historico, setHistorico] = useState<ContratoProfissional | null>(null);
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      setContratos(await contaPagarService.listProfessionalContracts());
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os contratos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const contratosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    return contratos.filter(
      (c) =>
        (!termo ||
          c.profissional.nome.toLocaleLowerCase('pt-BR').includes(termo) ||
          c.profissional.cpf.includes(termo) ||
          c.categoria.nome.toLocaleLowerCase('pt-BR').includes(termo)) &&
        (!status || String(c.ativo) === status),
    );
  }, [contratos, busca, status]);

  async function toggle(contrato: ContratoProfissional) {
    try {
      await contaPagarService.updateProfessionalContract(contrato.id, { ativo: !contrato.ativo });
      toast.success(contrato.ativo ? 'Contrato desativado.' : 'Contrato ativado.');
      load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o contrato.'));
    }
  }

  return (
    <ProtectedRoute permission="conta_pagar:pagina">
      <Flex h="calc(100vh - 5.5rem)" minH={0} direction="column" gap={4} color="fg.primary">
        <Flex
          as="header"
          flexShrink={0}
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', sm: 'center' }}
          gap={3}
        >
          <Flex align="center" gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:hand-coins" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Contratos Profissionais
              </Heading>
              <Text mt={0.5} fontSize="xs" color="fg.muted">
                Honorários médicos por consulta finalizada
              </Text>
            </Box>
          </Flex>

          <Can permission="conta_pagar:criar">
            <Button
              type="button"
              size="sm"
              colorPalette="brand"
              bg="brand.600"
              color="white"
              h="38px"
              px={4}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              shadow="xs"
              cursor="pointer"
              _hover={{ bg: 'brand.700' }}
              onClick={() => setNovo(true)}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Novo Contrato
            </Button>
          </Can>
        </Flex>

        <Box
          flexShrink={0}
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          px={4}
          py={3}
          shadow="xs"
        >
          <Box>
            <Box display={{ base: 'block', md: 'none' }}>
              <chakra.button
                type="button"
                onClick={() => setShowMobileFilters((value) => !value)}
                display="flex"
                w="full"
                alignItems="center"
                justifyContent="space-between"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={4}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                shadow="xs"
                cursor="pointer"
              >
                <HStack gap={2} color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  <Icon icon="lucide:filter" width={16} height={16} />
                  <Text as="span">Filtros e busca</Text>
                </HStack>
                <Box
                  as="span"
                  display="inline-flex"
                  transition="transform 0.15s"
                  transform={showMobileFilters ? 'rotate(180deg)' : undefined}
                >
                  <Icon icon="lucide:chevron-down" width={16} height={16} />
                </Box>
              </chakra.button>
            </Box>

            <Grid
              display={{ base: showMobileFilters ? 'grid' : 'none', md: 'grid' }}
              mt={{ base: showMobileFilters ? 3 : 0, md: 0 }}
              templateColumns={{ base: '1fr', md: 'minmax(260px, 2fr) minmax(180px, 1fr) auto' }}
              alignItems="end"
              gap={3}
            >
              <chakra.label display="block">
                <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Buscar
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:search" width={16} height={16} />
                  </Box>
                  <Input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Profissional, CPF ou categoria"
                    w="full"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    py={2.5}
                    pl={10}
                    pr={4}
                    fontSize="sm"
                    fontWeight="medium"
                    _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
                  />
                </Box>
              </chakra.label>

              <chakra.label display="block">
                <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Status
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todos os status" }, { value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((status) ?? '')]} onValueChange={(details) => setStatus((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" fontWeight="medium" cursor="pointer">
                          <Select.ValueText placeholder="Todos os status" truncate />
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
                type="button"
                variant="outline"
                onClick={() => {
                  setBusca('');
                  setStatus('');
                }}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={4}
                py={2.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                gap={1.5}
                _hover={{ bg: 'bg.muted' }}
              >
                <Icon icon="lucide:rotate-ccw" width={14} height={14} />
                Limpar
              </Button>
            </Grid>
          </Box>
        </Box>

        <Flex
          flex="1"
          minH={0}
          direction="column"
          overflow="hidden"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          shadow="xs"
        >
          <Box as="main" w="full" flex="1" overflow="auto">
            {loading ? (
              <TableSkeleton rows={10} cols={8} />
            ) : erro ? (
              <Flex
                role="alert"
                m={5}
                align="center"
                gap={2}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                p={4}
                fontSize="sm"
                fontWeight="semibold"
                color={{ base: 'red.600', _dark: 'red.400' }}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:circle-alert" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </Flex>
            ) : !contratosFiltrados.length ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum contrato encontrado"
                  description="Tente ajustar os filtros ou cadastre um contrato profissional."
                  icon={<Icon icon="lucide:hand-coins" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    {['ID', 'Profissional', 'Vigência', 'Valor/consulta', 'Classificação', 'Vencimento', 'Status', 'Ações'].map(
                      (x) => (
                        <Table.ColumnHeader
                          key={x}
                          px={5}
                          py={3.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.muted"
                          textTransform="none"
                        >
                          {x}
                        </Table.ColumnHeader>
                      ),
                    )}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {contratosFiltrados.map((c) => (
                    <Table.Row
                      key={c.id}
                      transition="background 0.15s"
                      _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}
                    >
                      <Table.Cell
                        px={5}
                        py={3.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.muted"
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        #{c.id}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                          {c.profissional.nome}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                          CPF {c.profissional.cpf}
                        </Text>
                      </Table.Cell>
                      <Table.Cell
                        px={5}
                        py={3.5}
                        fontSize="sm"
                        color="fg.secondary"
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        {formatDate(c.data_inicio)} — {c.data_fim ? formatDate(c.data_fim) : 'Indeterminado'}
                      </Table.Cell>
                      <Table.Cell
                        px={5}
                        py={3.5}
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.primary"
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        {money(c.valor_por_consulta)}
                        {c.incluir_procedimentos && (
                          <Text mt={0.5} fontSize="xs" fontWeight="semibold" color={{ base: 'violet.600', _dark: 'violet.400' }}>
                            + procedimentos
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Text fontSize="sm" fontWeight="medium" color="fg.primary">
                          {c.categoria.nome}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          {c.centro_custo.nome}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" borderColor="border.subtle">
                        Dia {c.dia_vencimento}
                        <Text fontSize="xs" color="fg.muted">
                          {c.meses_apos_competencia === 0
                            ? 'Na competência'
                            : `${c.meses_apos_competencia} mês(es) depois`}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Badge
                          colorPalette={c.ativo ? 'emerald' : 'slate'}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          borderWidth="1px"
                          borderColor={
                            c.ativo
                              ? { base: 'emerald.200', _dark: 'emerald.800' }
                              : 'border.subtle'
                          }
                        >
                          {c.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <HStack gap={1}>
                          <Can permission="conta_pagar:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => setEditando(c)}
                              title="Editar contrato"
                              aria-label="Editar contrato"
                              variant="ghost"
                              colorPalette="brand"
                              size="sm"
                              rounded="lg"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="conta_pagar:criar">
                            <IconButton
                              type="button"
                              disabled={!c.ativo}
                              onClick={() => {
                                setCompetenciaApuracao('');
                                setApurando(c);
                              }}
                              title="Apurar competência"
                              aria-label="Apurar competência"
                              variant="ghost"
                              colorPalette="emerald"
                              size="sm"
                              rounded="lg"
                            >
                              <Icon icon="lucide:calculator" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <IconButton
                            type="button"
                            onClick={() => setHistorico(c)}
                            title="Histórico de apurações"
                            aria-label="Histórico de apurações"
                            variant="ghost"
                            colorPalette="violet"
                            size="sm"
                            rounded="lg"
                          >
                            <Icon icon="lucide:history" width={16} height={16} />
                          </IconButton>
                          <Can permission="conta_pagar:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => toggle(c)}
                              title={c.ativo ? 'Desativar contrato' : 'Ativar contrato'}
                              aria-label={c.ativo ? 'Desativar contrato' : 'Ativar contrato'}
                              variant="ghost"
                              colorPalette={c.ativo ? 'amber' : 'emerald'}
                              size="sm"
                              rounded="lg"
                            >
                              <Icon icon={c.ativo ? 'lucide:pause' : 'lucide:play'} width={16} height={16} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && (
            <Box
              as="footer"
              flexShrink={0}
              mt="auto"
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              px={5}
              py={3.5}
              fontSize="xs"
              fontWeight="medium"
              color="fg.muted"
            >
              {contratosFiltrados.length} de {contratos.length} contrato(s)
            </Box>
          )}
        </Flex>
      </Flex>

      <ContratoModal open={novo} onClose={() => setNovo(false)} onSaved={load} />
      <ContratoModal
        open={Boolean(editando)}
        contrato={editando || undefined}
        onClose={() => setEditando(null)}
        onSaved={load}
      />
      <ApuracaoModal
        contrato={apurando}
        competenciaInicial={competenciaApuracao}
        onClose={() => setApurando(null)}
        onSaved={load}
      />
      <HistoricoModal
        contrato={historico}
        onClose={() => setHistorico(null)}
        onReapurar={(competencia) => {
          const contrato = historico;
          setHistorico(null);
          setCompetenciaApuracao(competencia.slice(0, 7));
          setApurando(contrato);
        }}
      />
    </ProtectedRoute>
  );
}

function ContratoModal({
  open,
  contrato,
  onClose,
  onSaved,
}: {
  open: boolean;
  contrato?: ContratoProfissional;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [aux, setAux] = useState<AuxiliaresFinanceiros>({ categorias: [], centros_custo: [] });
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      Promise.all([
        contaPagarService.auxiliaries(),
        profissionalService.listar(0, 100, undefined, TipoProfissional.MEDICO),
      ])
        .then(([a, p]) => {
          setAux(a);
          setProfissionais(p.dados);
        })
        .catch((error) => toast.error(getApiErrorMessage(error, 'Erro ao carregar o formulário.')));
    }
  }, [open]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const f = new FormData(event.currentTarget);
    const optional = (key: string) => String(f.get(key) || '') || undefined;
    const dadosMutaveis = {
      data_fim: optional('data_fim'),
      valor_por_consulta: Number(f.get('valor_por_consulta')),
      incluir_procedimentos: f.get('incluir_procedimentos') === 'on',
      categoria_id: Number(f.get('categoria_id')),
      centro_custo_id: Number(f.get('centro_custo_id')),
      dia_vencimento: Number(f.get('dia_vencimento')),
      meses_apos_competencia: Number(f.get('meses_apos_competencia')),
      observacoes: optional('observacoes'),
    };
    try {
      if (contrato) {
        await contaPagarService.updateProfessionalContract(contrato.id, dadosMutaveis);
      } else {
        await contaPagarService.createProfessionalContract({
          ...dadosMutaveis,
          profissional_id: Number(f.get('profissional_id')),
          data_inicio: String(f.get('data_inicio')),
        });
      }
      toast.success(contrato ? 'Contrato atualizado!' : 'Contrato cadastrado!');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, contrato ? 'Erro ao atualizar contrato.' : 'Erro ao cadastrar contrato.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={contrato ? 'Editar contrato profissional' : 'Novo contrato profissional'}
      subtitle={contrato ? 'As alterações valerão para as próximas apurações' : 'Remuneração por consulta finalizada'}
      onClose={onClose}
    >
      {contrato && (
        <Box
          mb={4}
          rounded="xl"
          bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
          p={4}
          fontSize="xs"
          fontWeight="bold"
          color={{ base: 'amber.800', _dark: 'amber.200' }}
        >
          O profissional e o início da vigência não podem ser alterados porque identificam o histórico do contrato.
        </Box>
      )}

      <chakra.form
        key={`${contrato?.id || 'novo'}-${aux.categorias.length}-${profissionais.length}`}
        id="contrato-form"
        onSubmit={submit}
      >
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
          <Field label="Profissional médico *">
            {(() => {
              const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...profissionais.map((p) => ({ value: String(p.id), label: `${p.nome}— ${p.registro_conselho}` }))] });
              return (
                <Select.Root collection={_col2} disabled={Boolean(contrato)} name="profissional_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col2.items.map((item) => (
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
          </Field>
          <Field label="Valor por consulta finalizada *">
            <Input
              required
              name="valor_por_consulta"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={contrato?.valor_por_consulta}
              {...modalInputProps}
            />
          </Field>
          <Field label="Início da vigência *">
            <Input
              required
              name="data_inicio"
              type="date"
              disabled={Boolean(contrato)}
              defaultValue={contrato?.data_inicio}
              {...modalInputProps}
            />
          </Field>
          <Field label="Fim da vigência (opcional)">
            <Input name="data_fim" type="date" defaultValue={contrato?.data_fim || ''} {...modalInputProps} />
          </Field>
          <Field label="Categoria *">
            {(() => {
              const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...aux.categorias.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
              return (
                <Select.Root collection={_col3} name="categoria_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col3.items.map((item) => (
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
          </Field>
          <Field label="Centro de custo *">
            {(() => {
              const _col4 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...aux.centros_custo.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
              return (
                <Select.Root collection={_col4} name="centro_custo_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col4.items.map((item) => (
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
          </Field>
          <Field label="Dia do vencimento *">
            <Input
              required
              name="dia_vencimento"
              type="number"
              min="1"
              max="31"
              defaultValue={contrato?.dia_vencimento || 10}
              {...modalInputProps}
            />
          </Field>
          <Field label="Meses após a competência *">
            <Input
              required
              name="meses_apos_competencia"
              type="number"
              min="0"
              max="12"
              defaultValue={contrato?.meses_apos_competencia ?? 1}
              {...modalInputProps}
            />
          </Field>
          <GridItem colSpan={{ base: 1, sm: 2 }}>
            <chakra.label
              display="flex"
              alignItems="flex-start"
              gap={3}
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'violet.200', _dark: 'violet.900' }}
              bg={{ base: 'violet.50/60', _dark: 'violet.950/30' }}
              p={4}
              cursor="pointer"
            >
              <Checkbox.Root colorPalette="brand" size="sm" as="span" defaultChecked={Boolean(contrato?.incluir_procedimentos ?? false)} name="incluir_procedimentos" mt={0.5}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              <Box>
                <Text as="strong" display="block" fontSize="sm" color="fg.primary">
                  Incluir procedimentos realizados no honorário
                </Text>
                <Text as="small" mt={1} display="block" lineHeight="1.25rem" color="fg.muted">
                  Soma os valores dos procedimentos atribuídos a este médico nas fichas faturadas da competência.
                </Text>
              </Box>
            </chakra.label>
          </GridItem>
          <GridItem colSpan={{ base: 1, sm: 2 }}>
            <Field label="Observações (opcional)">
              <Textarea name="observacoes" rows={3} defaultValue={contrato?.observacoes || ''} {...modalInputProps} />
            </Field>
          </GridItem>
        </SimpleGrid>
      </chakra.form>

      <Actions
        form="contrato-form"
        saving={saving}
        onClose={onClose}
        label={contrato ? 'Salvar alterações' : 'Cadastrar contrato'}
      />
    </Modal>
  );
}

function ApuracaoModal({
  contrato,
  competenciaInicial,
  onClose,
  onSaved,
}: {
  contrato: ContratoProfissional | null;
  competenciaInicial?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  if (!contrato) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const f = new FormData(event.currentTarget);
    try {
      const a = await contaPagarService.calculateProfessionalContract(contrato!.id, {
        competencia: `${String(f.get('competencia'))}-01`,
        descontos: Number(f.get('descontos') || 0),
        acrescimos: Number(f.get('acrescimos') || 0),
      });
      toast.success(`${a.quantidade_consultas} consulta(s) apurada(s); conta de ${money(a.valor_liquido)} gerada.`);
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível realizar a apuração.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={competenciaInicial ? 'Reapurar honorários' : 'Apurar honorários'}
      subtitle={contrato.profissional.nome}
      onClose={onClose}
    >
      <Box
        mb={4}
        rounded="xl"
        bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
        p={4}
        fontSize="xs"
        fontWeight="bold"
        lineHeight="1.25rem"
        color={{ base: 'brand.800', _dark: 'brand.200' }}
      >
        {competenciaInicial
          ? 'A conta cancelada será reativada e seus valores serão recalculados com todos os atendimentos faturados até agora.'
          : 'Serão contados apenas atendimentos faturados e com data de término dentro da competência.'}
        <Text as="span" mt={1} display="block">
          A apuração somente será liberada quando todos os atendimentos realizados pelo médico na competência estiverem
          faturados.
        </Text>
      </Box>

      <chakra.form key={competenciaInicial || 'nova'} id="apuracao-form" onSubmit={submit}>
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
          <Field label="Competência *">
            <Input
              required
              name="competencia"
              type="month"
              defaultValue={competenciaInicial}
              readOnly={Boolean(competenciaInicial)}
              {...modalInputProps}
            />
          </Field>
          <Field label="Descontos">
            <Input name="descontos" type="number" min="0" step="0.01" defaultValue="0" {...modalInputProps} />
          </Field>
          <Field label="Acréscimos">
            <Input name="acrescimos" type="number" min="0" step="0.01" defaultValue="0" {...modalInputProps} />
          </Field>
        </SimpleGrid>
      </chakra.form>

      <Actions
        form="apuracao-form"
        saving={saving}
        onClose={onClose}
        label={competenciaInicial ? 'Reapurar e reativar conta' : 'Apurar e gerar conta'}
      />
    </Modal>
  );
}

const statusApuracao: Record<ApuracaoContrato['status_conta'], { label: string; palette: string }> = {
  RASCUNHO: { label: 'Rascunho', palette: 'slate' },
  PENDENTE: { label: 'Pendente', palette: 'amber' },
  PARCIALMENTE_PAGA: { label: 'Parcialmente paga', palette: 'blue' },
  PAGA: { label: 'Paga', palette: 'emerald' },
  CANCELADA: { label: 'Cancelada', palette: 'red' },
};

function HistoricoModal({
  contrato,
  onClose,
  onReapurar,
}: {
  contrato: ContratoProfissional | null;
  onClose: () => void;
  onReapurar: (competencia: string) => void;
}) {
  const [itens, setItens] = useState<ApuracaoContrato[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelando, setCancelando] = useState<ApuracaoContrato | null>(null);
  const [saving, setSaving] = useState(false);

  const carregar = useCallback(async () => {
    if (!contrato) return;
    setLoading(true);
    try {
      setItens(await contaPagarService.listContractCalculations(contrato.id));
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao carregar as apurações.'));
    } finally {
      setLoading(false);
    }
  }, [contrato]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (!contrato) return null;

  async function confirmarCancelamento() {
    if (!cancelando) return;
    setSaving(true);
    try {
      await contaPagarService.cancelContractCalculation(contrato!.id, cancelando.id);
      toast.success('Apuração cancelada. A competência já pode ser apurada novamente.');
      setCancelando(null);
      await carregar();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível cancelar a apuração.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal title="Histórico de apurações" subtitle={contrato.profissional.nome} onClose={onClose}>
        <Box
          mb={4}
          rounded="xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          p={4}
          fontSize="xs"
          color="fg.secondary"
        >
          Uma apuração pendente pode ser cancelada e refeita. A reapuração reutiliza a conta anterior e inclui os novos
          atendimentos faturados da competência.
        </Box>

        {loading ? (
          <Text py={8} textAlign="center" fontSize="sm" color="fg.muted">
            Carregando...
          </Text>
        ) : !itens.length ? (
          <Text py={8} textAlign="center" fontSize="sm" color="fg.muted">
            Nenhuma competência apurada.
          </Text>
        ) : (
          <Box overflowX="auto" rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Table.Root size="sm" minW="900px">
              <Table.Header bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                <Table.Row bg="transparent">
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Competência
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Consultas
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Valor unitário
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Procedimentos
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Bruto
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Líquido
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Conta
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Status
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} textAlign="right" fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {itens.map((item) => {
                  const st = statusApuracao[item.status_conta];
                  return (
                    <Table.Row
                      key={item.id}
                      fontSize="sm"
                      transition="background 0.15s"
                      _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}
                    >
                      <Table.Cell px={4} py={3} fontVariantNumeric="tabular-nums" fontWeight="medium" borderColor="border.subtle">
                        {formatCompetencia(item.competencia)}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontWeight="semibold" fontVariantNumeric="tabular-nums" borderColor="border.subtle">
                        {item.quantidade_consultas}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontVariantNumeric="tabular-nums" borderColor="border.subtle">
                        {money(item.valor_unitario)}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} borderColor="border.subtle">
                        <Text fontWeight="semibold" color={{ base: 'violet.600', _dark: 'violet.400' }} fontVariantNumeric="tabular-nums">
                          {money(item.valor_procedimentos)}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                          {Number(item.quantidade_procedimentos)} realizado(s)
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontWeight="semibold" fontVariantNumeric="tabular-nums" borderColor="border.subtle">
                        {money(item.valor_bruto)}
                      </Table.Cell>
                      <Table.Cell
                        px={4}
                        py={3}
                        fontWeight="bold"
                        color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        {money(item.valor_liquido)}
                      </Table.Cell>
                      <Table.Cell
                        px={4}
                        py={3}
                        fontWeight="semibold"
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        #{item.conta_pagar_id}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} borderColor="border.subtle">
                        <Badge
                          colorPalette={st.palette}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                        >
                          {st.label}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={4} py={3} borderColor="border.subtle">
                        <Flex justify="flex-end" gap={1}>
                          {item.status_conta === 'CANCELADA' ? (
                            <Can permission="conta_pagar:criar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="emerald"
                                onClick={() => onReapurar(item.competencia)}
                                title="Reapurar competência"
                                rounded="lg"
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                px={2.5}
                                py={1.5}
                                h="auto"
                                fontSize="xs"
                                fontWeight="semibold"
                                gap={1.5}
                              >
                                <Icon icon="lucide:refresh-cw" width={14} height={14} />
                                Reapurar
                              </Button>
                            </Can>
                          ) : item.status_conta === 'PENDENTE' || item.status_conta === 'RASCUNHO' ? (
                            <Can permission="conta_pagar:cancelar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="red"
                                onClick={() => setCancelando(item)}
                                title="Cancelar apuração"
                                rounded="lg"
                                borderWidth="1px"
                                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                                px={2.5}
                                py={1.5}
                                h="auto"
                                fontSize="xs"
                                fontWeight="semibold"
                                gap={1.5}
                              >
                                <Icon icon="lucide:ban" width={14} height={14} />
                                Cancelar
                              </Button>
                            </Can>
                          ) : (
                            <Text as="span" fontSize="xs" color="fg.muted">
                              Sem ações
                            </Text>
                          )}
                        </Flex>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          </Box>
        )}
      </Modal>

      {cancelando && (
        <ConfirmModal
          title="Cancelar apuração?"
          description={`A conta #${cancelando.conta_pagar_id} será cancelada. Depois, você poderá reapurar ${formatCompetencia(cancelando.competencia)} para incluir novos atendimentos.`}
          saving={saving}
          onClose={() => setCancelando(null)}
          onConfirm={confirmarCancelamento}
        />
      )}
    </>
  );
}

function ConfirmModal({
  title,
  description,
  saving,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  saving: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={300}
      align="center"
      justify="center"
      bg="blackAlpha.700"
      p={4}
      backdropFilter="blur(4px)"
    >
      <Box
        w="full"
        maxW="md"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={6}
        shadow="2xl"
      >
        <Flex
          mb={4}
          h={11}
          w={11}
          align="center"
          justify="center"
          rounded="xl"
          borderWidth="1px"
          borderColor={{ base: 'red.200', _dark: 'red.800' }}
          bg={{ base: 'red.50', _dark: 'red.950' }}
          color={{ base: 'red.600', _dark: 'red.400' }}
        >
          <Icon icon="lucide:triangle-alert" width={20} height={20} />
        </Flex>
        <Heading as="h3" fontSize="lg" fontWeight="bold" color="fg.primary">
          {title}
        </Heading>
        <Text mt={2} fontSize="sm" lineHeight="1.5rem" color="fg.secondary">
          {description}
        </Text>
        <Flex mt={6} justify="flex-end" gap={3}>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onClose}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            px={4}
            py={2}
            h="auto"
            fontSize="sm"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Voltar
          </Button>
          <Button
            type="button"
            colorPalette="red"
            disabled={saving}
            onClick={onConfirm}
            rounded="xl"
            px={5}
            py={2}
            h="auto"
            fontSize="sm"
            fontWeight="semibold"
            shadow="sm"
          >
            {saving ? 'Cancelando...' : 'Cancelar apuração'}
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={200}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      p={4}
      backdropFilter="blur(4px)"
    >
      <Box
        w="full"
        maxW="3xl"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="2xl"
        color="fg.primary"
      >
        <Flex
          as="header"
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Box>
            <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="tight">
              {title}
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              {subtitle}
            </Text>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>
        <Box maxH="75vh" overflowY="auto" p={6}>
          {children}
        </Box>
      </Box>
    </Flex>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <chakra.label display="block">
      <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
        {label}
      </Text>
      {children}
    </chakra.label>
  );
}

function Actions({
  form,
  saving,
  onClose,
  label,
}: {
  form: string;
  saving: boolean;
  onClose: () => void;
  label: string;
}) {
  return (
    <Flex mt={6} justify="flex-end" gap={3} borderTopWidth="1px" borderColor="border.subtle" pt={4}>
      <Button
        type="button"
        variant="outline"
        onClick={onClose}
        rounded="xl"
        borderColor="border.subtle"
        bg="bg.surface"
        px={4}
        py={2.5}
        h="auto"
        fontSize="sm"
        fontWeight="semibold"
        color="fg.secondary"
      >
        Cancelar
      </Button>
      <Button
        type="submit"
        form={form}
        disabled={saving}
        colorPalette="brand"
        rounded="xl"
        px={5}
        py={2.5}
        h="auto"
        fontSize="sm"
        fontWeight="semibold"
        shadow="sm"
      >
        {saving ? 'Processando...' : label}
      </Button>
    </Flex>
  );
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR');
}

function formatCompetencia(value: string) {
  const [ano, mes] = value.split('-');
  return `${mes}/${ano}`;
}
