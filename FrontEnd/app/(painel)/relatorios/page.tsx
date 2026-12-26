'use client';

import React, { useMemo } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { RelatorioViewModal } from '@/components/relatorio/RelatorioViewModal';
import { RelatorioAgendamentosViewModal } from '@/components/relatorio/RelatorioAgendamentosViewModal';
import { TipoAgendamento } from '@/types/assistencial/agendamento';
import { RelatorioFinanceiroViewModal } from '@/components/relatorio/RelatorioFinanceiroViewModal';
import { RelatorioEstoqueViewModal } from '@/components/relatorio/RelatorioEstoqueViewModal';
import { RelatorioSaldoEstoqueModal } from '@/components/relatorio/RelatorioSaldoEstoqueModal';
import { RelatorioGastoSetorViewModal } from '@/components/relatorio/RelatorioGastoSetorViewModal';
import { RelatorioInternacaoViewModal } from '@/components/relatorio/RelatorioInternacaoViewModal';
import { RelatorioPorPacienteViewModal } from '@/components/relatorio/RelatorioPorPacienteViewModal';
import { RelatorioDespesasViewModal } from '@/components/relatorio/RelatorioDespesasViewModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useRelatorios } from './useRelatorios';
import { StatusInternacao } from '@/types/internacao/internacao';

export default function RelatoriosPage() {
  const {
    tipoAgendamento,
    setTipoAgendamento,
    isModalAgendamentosOpen,
    setIsModalAgendamentosOpen,
    dadosAgendamentos,
    categoria,
    setCategoria,
    dataInicio,
    setDataInicio,
    dataFim,
    setDataFim,
    tipoRelatorio,
    setTipoRelatorio,
    especialidadeId,
    setEspecialidadeId,
    profissionalId,
    setProfissionalId,
    conselhoId,
    setConselhoId,
    enfermariaId,
    setEnfermariaId,
    produtoId,
    setProdutoId,
    setorId,
    setSetorId,
    estoqueId,
    setEstoqueId,
    categoriaProdutoId,
    setCategoriaProdutoId,
    categoriasProduto,
    relatorioAtivo,
    setRelatorioAtivo,
    tipoMovimentacao,
    setTipoMovimentacao,
    statusInternacao,
    setStatusInternacao,
    pacienteId,
    setPacienteId,
    pacientes,
    especialidades,
    profissionais,
    conselhos,
    enfermarias,
    produtos,
    setores,
    estoques,
    isLoading,
    isModalAtendimentosOpen,
    setIsModalAtendimentosOpen,
    isModalFinanceiroOpen,
    setIsModalFinanceiroOpen,
    isModalEstoqueOpen,
    setIsModalEstoqueOpen,
    isModalSaldoEstoqueOpen,
    setIsModalSaldoEstoqueOpen,
    isModalGastoSetorOpen,
    setIsModalGastoSetorOpen,
    isModalInternacaoOpen,
    setIsModalInternacaoOpen,
    isModalPorPacienteOpen,
    setIsModalPorPacienteOpen,
    isModalDespesasOpen,
    setIsModalDespesasOpen,
    dadosAtendimentos,
    dadosFinanceiro,
    dadosDespesas,
    dadosEstoque,
    dadosSaldoEstoque,
    dadosInternacao,
    dadosPorPaciente,
    nomeFiltroAplicado,
    handleGerarRelatorio,
    categoriaDespesaId,
    setCategoriaDespesaId,
    centroCustoId,
    setCentroCustoId,
    statusConta,
    setStatusConta,
    tipoBeneficiario,
    setTipoBeneficiario,
    auxiliaresFinanceiros,
  } = useRelatorios();

  const tipoRelatorioCollection = useMemo(
    () =>
      createListCollection({
        items: [
          {
            value: 'geral',
            label:
              categoria === 'financeiro'
                ? 'Receitas (Consultas e Pacotes)'
                : 'Geral (Todos os Registros)',
          },
          ...(categoria === 'atendimentos' || categoria === 'financeiro'
            ? [
                { value: 'especialidade', label: 'Por Especialidade' },
                { value: 'profissional', label: 'Por Profissional' },
                { value: 'conselho', label: 'Por Conselho (Área)' },
              ]
            : []),
          ...(categoria === 'atendimentos'
            ? [
                { value: 'faturamento_pendente', label: 'Com Faturamento Pendente' },
                { value: 'faturados', label: 'Atendimentos Faturados' },
              ]
            : []),
          ...(categoria === 'financeiro'
            ? [
                { value: 'despesas_categoria', label: 'Despesas por Categoria' },
                { value: 'despesas_centro_custo', label: 'Despesas por Centro de Custo' },
                { value: 'despesas_beneficiario', label: 'Despesas por Beneficiário' },
                { value: 'despesas_status', label: 'Despesas por Situação' },
              ]
            : []),
          ...(categoria === 'estoque'
            ? [
                { value: 'saldo_atual', label: 'Saldo Atual e Patrimonial' },
                { value: 'por_paciente', label: 'Consumo por Paciente' },
                { value: 'produto', label: 'Por Produto/Material (Histórico)' },
                { value: 'setor', label: 'Por Setor (Histórico)' },
                { value: 'gasto_por_setor', label: 'Custo/Gasto por Setor' },
              ]
            : []),
          ...(categoria === 'internacoes'
            ? [{ value: 'enfermaria', label: 'Por Enfermaria' }]
            : []),
        ],
      }),
    [categoria],
  );

  const categorias = [
    {
      id: 'agendamentos' as const,
      label: 'Agendamentos',
      desc: 'Período, profissional, especialidade e tipo',
      icon: 'lucide:calendar-days',
      permission: 'relatorio:atendimento',
    },
    {
      id: 'atendimentos' as const,
      label: 'Atendimentos',
      desc: 'Consultas, especialidades e faturamento',
      icon: 'lucide:stethoscope',
      permission: 'relatorio:atendimento',
    },
    {
      id: 'financeiro' as const,
      label: 'Financeiro',
      desc: 'Receitas, despesas e centros de custo',
      icon: 'lucide:trending-up',
      permission: 'relatorio:financeiro',
    },
    {
      id: 'estoque' as const,
      label: 'Estoque',
      desc: 'Saldos, consumo e movimentações',
      icon: 'lucide:package',
      permission: 'relatorio:estoque',
    },
    {
      id: 'internacoes' as const,
      label: 'Internações',
      desc: 'Enfermarias, ocupação e status',
      icon: 'lucide:bed-double',
      permission: 'internacao:ler',
    },
  ];

  return (
    <ProtectedRoute permission="relatorio:pagina">
      <Stack gap={5} pb={8} maxW="5xl" mx="auto" color="fg.primary">
        {/* Cabeçalho */}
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
            <Icon icon="material-symbols:chart-data-outline" width={20} height={20} />
          </Flex>
          <Box>
            <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
              Central de Relatórios
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              Escolha o módulo, defina os filtros e gere relatórios consolidados para visualização ou exportação
            </Text>
          </Box>
        </Flex>

        {/* Seletor de Categoria em Cards */}
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} gap={3}>
          {categorias.map((cat) => {
            const ativo = categoria === cat.id;
            return (
              <Can key={cat.id} permission={cat.permission}>
                <chakra.button
                  type="button"
                  onClick={() => setCategoria(cat.id)}
                  textAlign="left"
                  p={4}
                  rounded="xl"
                  bg="bg.surface"
                  borderWidth="1px"
                  borderColor={ativo ? 'brand.500' : 'border.subtle'}
                  boxShadow={ativo ? '0 0 0 1px var(--chakra-colors-brand-500)' : 'none'}
                  transition="all 0.15s"
                  cursor="pointer"
                  _hover={{ borderColor: ativo ? 'brand.500' : 'border.strong' }}
                >
                  <HStack gap={2.5} mb={1.5}>
                    <Flex
                      w={8}
                      h={8}
                      rounded="lg"
                      bg={ativo ? 'brand.600' : 'bg.subtle'}
                      color={ativo ? 'white' : 'fg.muted'}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon={cat.icon} width={16} height={16} />
                    </Flex>
                    <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                      {cat.label}
                    </Text>
                  </HStack>
                  <Text fontSize="xs" color="fg.muted">
                    {cat.desc}
                  </Text>
                </chakra.button>
              </Can>
            );
          })}
        </SimpleGrid>

        {/* Card de Parâmetros */}
        <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" p={{ base: 4, sm: 6 }}>
          <Stack gap={5}>
            <Box pb={3} borderBottomWidth="1px" borderColor="border.subtle">
              <Heading as="h2" fontSize="sm" fontWeight="semibold" color="fg.primary">
                Parâmetros do Relatório
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Configure período, agrupamento e filtros específicos antes de gerar
              </Text>
            </Box>

            <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
              {tipoRelatorio !== 'saldo_atual' && (
                <>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Data inicial
                    </Text>
                    <Input
                      type="date"
                      value={dataInicio}
                      onChange={(e) => setDataInicio(e.target.value)}
                      h="40px"
                      fontSize="sm"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                    />
                  </Box>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Data final
                    </Text>
                    <Input
                      type="date"
                      value={dataFim}
                      onChange={(e) => setDataFim(e.target.value)}
                      h="40px"
                      fontSize="sm"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                    />
                  </Box>
                </>
              )}

              {categoria !== 'agendamentos' && <GridItem colSpan={tipoRelatorio === 'saldo_atual' ? { base: 1, md: 2 } : 1}>
                <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Tipo de relatório
                </Text>
                <Select.Root
                  collection={tipoRelatorioCollection}
                  value={String(tipoRelatorio ?? '') !== '' ? [String(tipoRelatorio)] : []}
                  onValueChange={(details) => setTipoRelatorio(details.value[0] ?? '')}
                  positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="40px" fontSize="sm" rounded="lg" borderColor="border.input" bg="bg.surface" cursor="pointer">
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto">
                        {tipoRelatorioCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </GridItem>}

              {categoria === 'agendamentos' ? (
                <>
                  <FilterSelect label="Especialidade" value={especialidadeId} onChange={(event) => setEspecialidadeId(event.target.value)}>
                    <option value="">Todas as especialidades</option>
                    {especialidades.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
                  </FilterSelect>
                  <FilterSelect label="Profissional" value={profissionalId} onChange={(event) => setProfissionalId(event.target.value)}>
                    <option value="">Todos os profissionais</option>
                    {profissionais.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
                  </FilterSelect>
                  <FilterSelect label="Tipo de agendamento" value={tipoAgendamento} onChange={(event) => setTipoAgendamento(event.target.value as TipoAgendamento | '')}>
                    <option value="">Todos os tipos</option>
                    <option value={TipoAgendamento.CONSULTA}>Atendimento</option>
                    <option value={TipoAgendamento.EXAME}>Exame</option>
                  </FilterSelect>
                </>
              ) : <DynamicFilter
                tipo={tipoRelatorio}
                categoria={categoria}
                states={{
                  especialidadeId,
                  setEspecialidadeId,
                  profissionalId,
                  setProfissionalId,
                  conselhoId,
                  setConselhoId,
                  enfermariaId,
                  setEnfermariaId,
                  produtoId,
                  setProdutoId,
                  categoriaProdutoId,
                  setCategoriaProdutoId,
                  estoqueId,
                  setEstoqueId,
                  relatorioAtivo,
                  setRelatorioAtivo,
                  setorId,
                  setSetorId,
                  tipoMovimentacao,
                  setTipoMovimentacao,
                  statusInternacao,
                  setStatusInternacao,
                  pacienteId,
                  setPacienteId,
                  categoriaDespesaId,
                  setCategoriaDespesaId,
                  centroCustoId,
                  setCentroCustoId,
                  statusConta,
                  setStatusConta,
                  tipoBeneficiario,
                  setTipoBeneficiario,
                }}
                data={{
                  especialidades,
                  profissionais,
                  conselhos,
                  enfermarias,
                  produtos,
                  setores,
                  estoques,
                  pacientes,
                  auxiliaresFinanceiros,
                  categoriasProduto,
                }}
              />}
            </Grid>

            <Flex pt={4} borderTopWidth="1px" borderColor="border.subtle" justify="flex-end">
              <Button
                type="button"
                onClick={handleGerarRelatorio}
                disabled={isLoading}
                w={{ base: 'full', sm: 'auto' }}
                h="42px"
                px={6}
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                fontWeight="semibold"
                fontSize="sm"
                rounded="lg"
                gap={2}
              >
                {isLoading ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:file-bar-chart" width={16} height={16} />
                )}
                {isLoading ? 'Gerando relatório...' : 'Visualizar e baixar relatório'}
              </Button>
            </Flex>
          </Stack>
        </Box>
      </Stack>

      {/* Modais de Visualização */}
      <RelatorioAgendamentosViewModal isOpen={isModalAgendamentosOpen} onClose={() => setIsModalAgendamentosOpen(false)} dados={dadosAgendamentos} />
      <RelatorioViewModal
        isOpen={isModalAtendimentosOpen}
        onClose={() => setIsModalAtendimentosOpen(false)}
        dados={dadosAtendimentos}
      />
      <RelatorioFinanceiroViewModal
        isOpen={isModalFinanceiroOpen}
        onClose={() => setIsModalFinanceiroOpen(false)}
        dados={dadosFinanceiro}
        periodo={{ inicio: dataInicio, fim: dataFim }}
        filtroAplicado={nomeFiltroAplicado}
      />
      <RelatorioDespesasViewModal
        isOpen={isModalDespesasOpen}
        onClose={() => setIsModalDespesasOpen(false)}
        dados={dadosDespesas}
      />
      <RelatorioEstoqueViewModal
        isOpen={isModalEstoqueOpen}
        onClose={() => setIsModalEstoqueOpen(false)}
        movimentacoes={dadosEstoque}
        filtros={{
          dataInicio,
          dataFim,
          tipo: tipoMovimentacao,
          produtoNome: produtos.find((p) => p.id === Number(produtoId))?.nome,
          setorNome: setores.find((s) => s.id === Number(setorId))?.nome,
        }}
      />
      <RelatorioSaldoEstoqueModal
        isOpen={isModalSaldoEstoqueOpen}
        onClose={() => setIsModalSaldoEstoqueOpen(false)}
        dados={dadosSaldoEstoque}
      />
      <RelatorioGastoSetorViewModal
        isOpen={isModalGastoSetorOpen}
        onClose={() => setIsModalGastoSetorOpen(false)}
        movimentacoes={dadosEstoque}
        filtros={{ dataInicio, dataFim }}
      />
      <RelatorioInternacaoViewModal
        isOpen={isModalInternacaoOpen}
        onClose={() => setIsModalInternacaoOpen(false)}
        dados={dadosInternacao}
      />
      <RelatorioPorPacienteViewModal
        isOpen={isModalPorPacienteOpen}
        onClose={() => setIsModalPorPacienteOpen(false)}
        dados={dadosPorPaciente}
        filtros={{ dataInicio, dataFim }}
      />
    </ProtectedRoute>
  );
}

/* -------------------------------------------------------------------------- */
/* Subcomponentes Auxiliares                                                  */
/* -------------------------------------------------------------------------- */

function SectionHeader({ title }: { title: string }) {
  return (
    <GridItem colSpan={{ base: 1, md: 2 }}>
      <Flex align="center" gap={3} pt={1}>
        <Text fontSize="xs" fontWeight="semibold" color="fg.muted" whiteSpace="nowrap">
          {title}
        </Text>
        <Box h="1px" flex={1} bg="border.subtle" />
      </Flex>
    </GridItem>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
}) {
  const items: { value: string; label: string }[] = [];
  React.Children.forEach(children, (child) => {
    if (
      React.isValidElement<{ value?: string | number; children?: React.ReactNode }>(child) &&
      child.type === 'option'
    ) {
      const optVal =
        child.props.value !== undefined && child.props.value !== null
          ? String(child.props.value)
          : '';
      const optLabel = Array.isArray(child.props.children)
        ? child.props.children.map(String).join('')
        : String(child.props.children ?? '');
      items.push({ value: optVal, label: optLabel });
    }
  });
  const collection = createListCollection({ items });

  return (
    <Box>
      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
        {label}
      </Text>
      <Select.Root
        collection={collection}
        value={[value ?? '']}
        onValueChange={(details) =>
          onChange({
            target: { value: details.value[0] ?? '' },
            currentTarget: { value: details.value[0] ?? '' },
          } as React.ChangeEvent<HTMLSelectElement>)
        }
        positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
      >
        <Select.HiddenSelect />
        <Select.Control>
          <Select.Trigger h="40px" fontSize="sm" rounded="lg" borderColor="border.input" bg="bg.surface" cursor="pointer">
            <Select.ValueText placeholder={items[0]?.label ?? 'Selecione...'} truncate />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.Indicator />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Select.Positioner zIndex={2000}>
            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto">
              {collection.items.map((item) => (
                <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Positioner>
        </Portal>
      </Select.Root>
    </Box>
  );
}

function DynamicFilter({ tipo, categoria, states, data }: any) {
  if (categoria === 'financeiro' && tipo.startsWith('despesas_')) {
    return (
      <>
        <SectionHeader title="Classificação da despesa" />
        <FilterSelect label="Categoria" value={states.categoriaDespesaId} onChange={(e) => states.setCategoriaDespesaId(e.target.value)}>
          <option value="">Todas as Categorias</option>
          {data.auxiliaresFinanceiros.categorias.map((item: { id: number; nome: string }) => (
            <option key={item.id} value={item.id}>
              {item.nome}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Centro de custo" value={states.centroCustoId} onChange={(e) => states.setCentroCustoId(e.target.value)}>
          <option value="">Todos os Centros de Custo</option>
          {data.auxiliaresFinanceiros.centros_custo.map((item: { id: number; nome: string }) => (
            <option key={item.id} value={item.id}>
              {item.nome}
            </option>
          ))}
        </FilterSelect>
        <SectionHeader title="Situação e favorecido" />
        <FilterSelect label="Status da conta" value={states.statusConta} onChange={(e) => states.setStatusConta(e.target.value)}>
          <option value="">Todos, exceto canceladas</option>
          <option value="RASCUNHO">Rascunho</option>
          <option value="PENDENTE">Pendente</option>
          <option value="PARCIALMENTE_PAGA">Parcialmente Paga</option>
          <option value="PAGA">Paga</option>
          <option value="CANCELADA">Cancelada</option>
        </FilterSelect>
        <FilterSelect label="Tipo de beneficiário" value={states.tipoBeneficiario} onChange={(e) => states.setTipoBeneficiario(e.target.value)}>
          <option value="">Todos os Tipos</option>
          <option value="FORNECEDOR">Fornecedor</option>
          <option value="PROFISSIONAL">Profissional</option>
          <option value="FUNCIONARIO">Funcionário</option>
          <option value="ORGAO_PUBLICO">Órgão Público</option>
          <option value="OUTRO">Outro</option>
        </FilterSelect>
      </>
    );
  }

  if (tipo === 'especialidade') {
    return (
      <FilterSelect label="Especialidade" value={states.especialidadeId} onChange={(e) => states.setEspecialidadeId(e.target.value)}>
        <option value="">Todas as Especialidades</option>
        {data.especialidades.map((e: any) => (
          <option key={e.id} value={e.id}>
            {e.nome}
          </option>
        ))}
      </FilterSelect>
    );
  }

  if (tipo === 'profissional') {
    return (
      <FilterSelect label="Profissional" value={states.profissionalId} onChange={(e) => states.setProfissionalId(e.target.value)}>
        <option value="">Todos os Profissionais</option>
        {data.profissionais.map((p: any) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </FilterSelect>
    );
  }

  if (tipo === 'conselho') {
    return (
      <FilterSelect label="Conselho / Área" value={states.conselhoId} onChange={(e) => states.setConselhoId(e.target.value)}>
        <option value="">Todos os Conselhos</option>
        {data.conselhos.map((c: any) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </FilterSelect>
    );
  }

  if (tipo === 'enfermaria') {
    return (
      <FilterSelect label="Enfermaria" value={states.enfermariaId} onChange={(e) => states.setEnfermariaId(e.target.value)}>
        <option value="">Todas as Enfermarias</option>
        {data.enfermarias.map((enf: any) => (
          <option key={enf.id} value={enf.id}>
            {enf.nome}
          </option>
        ))}
      </FilterSelect>
    );
  }

  if (categoria === 'internacoes') {
    return (
      <FilterSelect label="Status da Internação" value={states.statusInternacao} onChange={(e) => states.setStatusInternacao(e.target.value as StatusInternacao)}>
        <option value="">Todos os Status</option>
        {Object.values(StatusInternacao).map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </FilterSelect>
    );
  }

  if (tipo === 'saldo_atual') {
    return (
      <>
        <SectionHeader title="Produto e localização" />
        <FilterSelect label="Categoria de Produto" value={states.categoriaProdutoId} onChange={(e) => states.setCategoriaProdutoId(e.target.value)}>
          <option value="">Todas</option>
          {data.categoriasProduto.map((c: any) => (
            <option key={c.id} value={c.id}>
              {c.categoria_pai_id
                ? `${data.categoriasProduto.find((p: any) => p.id === c.categoria_pai_id)?.nome || ''} / ${c.nome}`
                : c.nome}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect label="Almoxarifado" value={states.estoqueId} onChange={(e) => states.setEstoqueId(e.target.value)}>
          <option value="">Todos os Almoxarifados</option>
          {data.estoques.map((e: any) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </FilterSelect>

        <GridItem colSpan={{ base: 1, md: 2 }}>
          <Flex align="center" gap={3} bg="bg.subtle" p={3.5} rounded="lg" borderWidth="1px" borderColor="border.subtle">
            <Checkbox.Root
              ids={{ hiddenInput: 'relatorio_ativo' }}
              colorPalette="brand"
              size="sm"
              checked={Boolean(states.relatorioAtivo)}
              onCheckedChange={(details) => states.setRelatorioAtivo(Boolean(details.checked))}
            >
              <Checkbox.HiddenInput />
              <Checkbox.Control cursor="pointer" />
            </Checkbox.Root>
            <chakra.label htmlFor="relatorio_ativo" fontSize="xs" fontWeight="medium" color="fg.primary" cursor="pointer">
              Mostrar apenas produtos ativos no catálogo
            </chakra.label>
          </Flex>
        </GridItem>
      </>
    );
  }

  if (tipo === 'por_paciente') {
    return (
      <>
        <SectionHeader title="Filtros de consumo" />
        <FilterSelect label="Paciente" value={states.pacienteId} onChange={(e) => states.setPacienteId(e.target.value)}>
          <option value="">Todos os Pacientes</option>
          {data.pacientes.map((p: any) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect label="Almoxarifado" value={states.estoqueId} onChange={(e) => states.setEstoqueId(e.target.value)}>
          <option value="">Todos os Almoxarifados</option>
          {data.estoques.map((e: any) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </FilterSelect>
      </>
    );
  }

  if (tipo === 'produto') {
    return (
      <>
        <SectionHeader title="Produto e operação" />
        <FilterSelect label="Produto / Material" value={states.produtoId} onChange={(e) => states.setProdutoId(e.target.value)}>
          <option value="">Todos os Produtos</option>
          {data.produtos.map((p: any) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect label="Tipo de Movimentação" value={states.tipoMovimentacao} onChange={(e) => states.setTipoMovimentacao(e.target.value as any)}>
          <option value="">Todas as Operações</option>
          <option value="ENTRADA">Entrada</option>
          <option value="SAIDA">Saída</option>
          <option value="DEVOLUCAO">Devolução</option>
          <option value="PERDA">Perda</option>
        </FilterSelect>
      </>
    );
  }

  if (tipo === 'setor' || tipo === 'gasto_por_setor') {
    return (
      <>
        <SectionHeader title="Localização e operação" />
        <FilterSelect label="Setor de Destino" value={states.setorId} onChange={(e) => states.setSetorId(e.target.value)}>
          <option value="">Todos os Setores</option>
          {data.setores.map((s: any) => (
            <option key={s.id} value={s.id}>
              {s.nome}
            </option>
          ))}
        </FilterSelect>

        {tipo === 'setor' && (
          <FilterSelect label="Tipo de Movimentação" value={states.tipoMovimentacao} onChange={(e) => states.setTipoMovimentacao(e.target.value as any)}>
            <option value="">Todas as Operações</option>
            <option value="ENTRADA">Entrada</option>
            <option value="SAIDA">Saída</option>
            <option value="DEVOLUCAO">Devolução</option>
          </FilterSelect>
        )}
      </>
    );
  }

  return null;
}
