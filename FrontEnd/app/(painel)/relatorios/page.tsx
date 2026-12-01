'use client';

import React from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  Input,
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { RelatorioViewModal } from '@/components/relatorio/RelatorioViewModal';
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
    categoria, setCategoria, dataInicio, setDataInicio, dataFim, setDataFim,
    tipoRelatorio, setTipoRelatorio, especialidadeId, setEspecialidadeId,
    profissionalId, setProfissionalId, conselhoId, setConselhoId,
    enfermariaId, setEnfermariaId, produtoId, setProdutoId, setorId, setSetorId,
    estoqueId, setEstoqueId, categoriaProdutoId, setCategoriaProdutoId, categoriasProduto, relatorioAtivo, setRelatorioAtivo,
    tipoMovimentacao, setTipoMovimentacao, statusInternacao, setStatusInternacao,
    pacienteId, setPacienteId, pacientes,
    especialidades, profissionais, conselhos, enfermarias, produtos, setores, estoques,
    isLoading, isModalAtendimentosOpen, setIsModalAtendimentosOpen, isModalFinanceiroOpen,
    setIsModalFinanceiroOpen, isModalEstoqueOpen, setIsModalEstoqueOpen,
    isModalSaldoEstoqueOpen, setIsModalSaldoEstoqueOpen, isModalGastoSetorOpen,
    setIsModalGastoSetorOpen, isModalInternacaoOpen, setIsModalInternacaoOpen,
    isModalPorPacienteOpen, setIsModalPorPacienteOpen,
    isModalDespesasOpen, setIsModalDespesasOpen,
    dadosAtendimentos, dadosFinanceiro, dadosDespesas, dadosEstoque, dadosSaldoEstoque,
    dadosInternacao, dadosPorPaciente, nomeFiltroAplicado, handleGerarRelatorio,
    categoriaDespesaId, setCategoriaDespesaId, centroCustoId, setCentroCustoId,
    statusConta, setStatusConta, tipoBeneficiario, setTipoBeneficiario, auxiliaresFinanceiros
  } = useRelatorios();

  return (
    <ProtectedRoute permission='relatorio:pagina'>
      {/* --- CONTAINER PRINCIPAL --- */}
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH="0" gap="4" color="fg.primary">

        {/* CARD SUPERIOR: CABEÇALHO + ABAS DE CATEGORIA */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: '4', sm: '5' }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap="4"
          >
            <Flex align={{ base: 'flex-start', sm: 'center' }} gap="3.5">
              <Flex
                w="12"
                h="12"
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="material-symbols:chart-data-outline" width={24} height={24} />
              </Flex>
              <Box>
                <Heading
                  as="h1"
                  fontSize="xl"
                  fontWeight="bold"
                  letterSpacing="tight"
                  color="fg.primary"
                >
                  Central de Relatórios
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Inteligência operacional, assistencial e financeira
                </Text>
              </Box>
            </Flex>
          </Flex>

          <Flex
            mt="4"
            pt="3"
            borderTopWidth="1px"
            borderColor="border.subtle"
            wrap="wrap"
            gap="2"
          >
            <CategoryButton
              active={categoria === 'atendimentos'}
              onClick={() => setCategoria('atendimentos')}
              icon={<Icon icon="lucide:users" width={16} height={16} />}
              label="Atendimentos"
              permission="relatorio:atendimento"
            />
            <CategoryButton
              active={categoria === 'financeiro'}
              onClick={() => setCategoria('financeiro')}
              icon={<Icon icon="lucide:trending-up" width={16} height={16} />}
              label="Financeiro"
              permission="relatorio:financeiro"
            />
            <CategoryButton
              active={categoria === 'estoque'}
              onClick={() => setCategoria('estoque')}
              icon={<Icon icon="lucide:package-open" width={16} height={16} />}
              label="Estoque"
              permission="relatorio:estoque"
            />
            <CategoryButton
              active={categoria === 'internacoes'}
              onClick={() => setCategoria('internacoes')}
              icon={<Icon icon="lucide:bed-double" width={16} height={16} />}
              label="Internações"
              permission="internacao:ler"
            />
          </Flex>
        </Box>

        {/* CARD PRINCIPAL: PARÂMETROS DO RELATÓRIO */}
        <Box
          flex="1"
          minH="0"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflowY="auto"
          p={{ base: '4', sm: '8' }}
        >
          <Stack maxW="4xl" mx="auto" gap="6">
            <Stack
              p={{ base: '5', sm: '6' }}
              rounded="2xl"
              bg={{ base: 'slate.50', _dark: 'slate.800/30' }}
              borderWidth="1px"
              borderColor="border.subtle"
              gap="5"
            >
              <Flex align="center" gap="2.5" pb="3" borderBottomWidth="1px" borderColor="border.subtle">
                <Flex
                  w="7"
                  h="7"
                  rounded="lg"
                  bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  align="center"
                  justify="center"
                >
                  <Icon icon="lucide:filter" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
                    Parâmetros do Relatório
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Defina o período, tipo de relatório e filtros específicos
                  </Text>
                </Box>
              </Flex>

              <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap="4">
                {/* PERÍODO */}
                {tipoRelatorio !== 'saldo_atual' && (
                  <>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                        Data Inicial
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left="3.5"
                          top="50%"
                          transform="translateY(-50%)"
                          color="slate.400"
                          pointerEvents="none"
                          zIndex="1"
                        >
                          <Icon icon="lucide:calendar" width={16} height={16} />
                        </Box>
                        <Input
                          type="date"
                          value={dataInicio}
                          onChange={(e) => setDataInicio(e.target.value)}
                          w="full"
                          pl="10"
                          pr="3.5"
                          py="2.5"
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                          outline="none"
                          transition="all 0.15s"
                        />
                      </Box>
                    </Box>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                        Data Final
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left="3.5"
                          top="50%"
                          transform="translateY(-50%)"
                          color="slate.400"
                          pointerEvents="none"
                          zIndex="1"
                        >
                          <Icon icon="lucide:calendar" width={16} height={16} />
                        </Box>
                        <Input
                          type="date"
                          value={dataFim}
                          onChange={(e) => setDataFim(e.target.value)}
                          w="full"
                          pl="10"
                          pr="3.5"
                          py="2.5"
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                          outline="none"
                          transition="all 0.15s"
                        />
                      </Box>
                    </Box>
                  </>
                )}

                {/* TIPO DE RELATÓRIO */}
                <GridItem colSpan={tipoRelatorio === 'saldo_atual' ? { base: 1, md: 2 } : 1}>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                    Tipo de Relatório
                  </Text>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left="3.5"
                      top="50%"
                      transform="translateY(-50%)"
                      color="slate.400"
                      pointerEvents="none"
                      zIndex="1"
                    >
                      <Icon icon="lucide:file-bar-chart" width={16} height={16} />
                    </Box>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: "geral", label: String(categoria === 'financeiro' ? 'Receitas (Consultas e Pacotes)' : 'Geral (Todos os Registros)') }, ...((categoria === 'atendimentos' || categoria === 'financeiro') ? [{ value: "especialidade", label: "Por Especialidade" }, { value: "profissional", label: "Por Profissional" }, { value: "conselho", label: "Por Conselho (Área)" }] : []), ...(categoria === 'atendimentos' ? [{ value: "faturamento_pendente", label: "Com Faturamento Pendente" }, { value: "faturados", label: "Atendimentos Faturados" }] : []), ...(categoria === 'financeiro' ? [{ value: "despesas_categoria", label: "Despesas por Categoria" }, { value: "despesas_centro_custo", label: "Despesas por Centro de Custo" }, { value: "despesas_beneficiario", label: "Despesas por Beneficiário" }, { value: "despesas_status", label: "Despesas por Situação" }] : []), ...(categoria === 'estoque' ? [{ value: "saldo_atual", label: "Saldo Atual e Patrimonial" }, { value: "por_paciente", label: "Consumo por Paciente" }, { value: "produto", label: "Por Produto/Material (Histórico)" }, { value: "setor", label: "Por Setor (Histórico)" }, { value: "gasto_por_setor", label: "Custo/Gasto por Setor" }] : []), ...(categoria === 'internacoes' ? [{ value: "enfermaria", label: "Por Enfermaria" }] : [])] });
                      return (
                        <Select.Root collection={_col1} value={String((tipoRelatorio) ?? '') !== '' ? [String(tipoRelatorio)] : []} onValueChange={(details) => setTipoRelatorio((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger w="full" pl="10" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }} outline="none" cursor="pointer">
                              <Select.ValueText placeholder='Selecione...' truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator color="slate.400" />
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
                  </Box>
                </GridItem>

                {/* FILTROS DINÂMICOS */}
                <DynamicFilter
                  tipo={tipoRelatorio}
                  categoria={categoria}
                  states={{
                    especialidadeId, setEspecialidadeId,
                    profissionalId, setProfissionalId,
                    conselhoId, setConselhoId,
                    enfermariaId, setEnfermariaId,
                    produtoId, setProdutoId,
                    categoriaProdutoId, setCategoriaProdutoId,
                    estoqueId, setEstoqueId,
                    relatorioAtivo, setRelatorioAtivo,
                    setorId, setSetorId,
                    tipoMovimentacao, setTipoMovimentacao,
                    statusInternacao, setStatusInternacao,
                    pacienteId, setPacienteId,
                    categoriaDespesaId, setCategoriaDespesaId,
                    centroCustoId, setCentroCustoId,
                    statusConta, setStatusConta,
                    tipoBeneficiario, setTipoBeneficiario
                  }}
                  data={{ especialidades, profissionais, conselhos, enfermarias, produtos, setores, estoques, pacientes, auxiliaresFinanceiros, categoriasProduto }}
                />
              </Grid>

              {/* BOTÃO DE AÇÃO */}
              <Flex pt="4" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end">
                <Button
                  type="button"
                  onClick={handleGerarRelatorio}
                  disabled={isLoading}
                  w={{ base: 'full', md: 'auto' }}
                  px="6"
                  py="3"
                  h="auto"
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  _disabled={{ bg: 'slate.400', opacity: 0.7, cursor: 'not-allowed' }}
                  color="white"
                  fontWeight="semibold"
                  fontSize="xs"
                  rounded="xl"
                  shadow="sm"
                  gap="2"
                  cursor="pointer"
                >
                  {isLoading ? (
                    <Spinner size="xs" color="white" />
                  ) : (
                    <Icon icon="lucide:download" width={16} height={16} />
                  )}
                  {isLoading ? 'Gerando Relatório...' : 'Visualizar e Baixar Relatório'}
                </Button>
              </Flex>
            </Stack>
          </Stack>
        </Box>
      </Flex>

      {/* --- MODAIS DE VISUALIZAÇÃO --- */}
      <RelatorioViewModal isOpen={isModalAtendimentosOpen} onClose={() => setIsModalAtendimentosOpen(false)} dados={dadosAtendimentos} />
      <RelatorioFinanceiroViewModal isOpen={isModalFinanceiroOpen} onClose={() => setIsModalFinanceiroOpen(false)} dados={dadosFinanceiro} periodo={{ inicio: dataInicio, fim: dataFim }} filtroAplicado={nomeFiltroAplicado} />
      <RelatorioDespesasViewModal isOpen={isModalDespesasOpen} onClose={() => setIsModalDespesasOpen(false)} dados={dadosDespesas} />
      <RelatorioEstoqueViewModal isOpen={isModalEstoqueOpen} onClose={() => setIsModalEstoqueOpen(false)} movimentacoes={dadosEstoque} filtros={{ dataInicio, dataFim, tipo: tipoMovimentacao, produtoNome: produtos.find(p => p.id === Number(produtoId))?.nome, setorNome: setores.find(s => s.id === Number(setorId))?.nome }} />
      <RelatorioSaldoEstoqueModal isOpen={isModalSaldoEstoqueOpen} onClose={() => setIsModalSaldoEstoqueOpen(false)} dados={dadosSaldoEstoque} />
      <RelatorioGastoSetorViewModal isOpen={isModalGastoSetorOpen} onClose={() => setIsModalGastoSetorOpen(false)} movimentacoes={dadosEstoque} filtros={{ dataInicio, dataFim }} />
      <RelatorioInternacaoViewModal isOpen={isModalInternacaoOpen} onClose={() => setIsModalInternacaoOpen(false)} dados={dadosInternacao} />
      <RelatorioPorPacienteViewModal isOpen={isModalPorPacienteOpen} onClose={() => setIsModalPorPacienteOpen(false)} dados={dadosPorPaciente} filtros={{ dataInicio, dataFim }} />

    </ProtectedRoute>
  );
}

// --- SUB-COMPONENTES AUXILIARES ---

function CategoryButton({ active, onClick, icon, label, permission }: any) {
  return (
    <Can permission={permission}>
      <chakra.button
        type="button"
        onClick={onClick}
        display="inline-flex"
        alignItems="center"
        gap="2"
        px="4"
        py="2"
        rounded="xl"
        fontSize="xs"
        fontWeight="semibold"
        transition="all 0.15s"
        cursor="pointer"
        bg={active ? 'blue.600' : 'transparent'}
        color={active ? 'white' : 'fg.secondary'}
        shadow={active ? 'xs' : 'none'}
        _hover={
          active
            ? { bg: 'blue.600' }
            : { bg: { base: 'slate.100', _dark: 'slate.800/70' }, color: 'fg.primary' }
        }
      >
        {icon}
        {label}
      </chakra.button>
    </Can>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <GridItem colSpan={{ base: 1, md: 2 }}>
      <Flex align="center" gap="3" pt="2">
        <Box h="1px" flex="1" bg="border.subtle" />
        <Text fontSize="xs" fontWeight="semibold" color="fg.muted" whiteSpace="nowrap">
          {title}
        </Text>
        <Box h="1px" flex="1" bg="border.subtle" />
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
    if (React.isValidElement<{ value?: string | number; children?: React.ReactNode }>(child) && child.type === 'option') {
      const optVal = child.props.value !== undefined && child.props.value !== null ? String(child.props.value) : '';
      const optLabel = Array.isArray(child.props.children)
        ? child.props.children.map(String).join('')
        : String(child.props.children ?? '');
      items.push({ value: optVal, label: optLabel });
    }
  });
  const collection = createListCollection({ items });

  return (
    <Box>
      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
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
        positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
      >
        <Select.HiddenSelect />
        <Select.Control>
          <Select.Trigger w="full" pl="3.5" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }} outline="none" cursor="pointer">
            <Select.ValueText placeholder={items[0]?.label ?? 'Selecione...'} truncate />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.Indicator color="slate.400" />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Select.Positioner zIndex={2000}>
            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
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
          {data.auxiliaresFinanceiros.categorias.map((item: { id: number; nome: string }) => <option key={item.id} value={item.id}>{item.nome}</option>)}
        </FilterSelect>
        <FilterSelect label="Centro de custo" value={states.centroCustoId} onChange={(e) => states.setCentroCustoId(e.target.value)}>
          <option value="">Todos os Centros de Custo</option>
          {data.auxiliaresFinanceiros.centros_custo.map((item: { id: number; nome: string }) => <option key={item.id} value={item.id}>{item.nome}</option>)}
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

  // --- ATENDIMENTOS / FINANCEIRO ---
  if (tipo === 'especialidade') {
    return (
      <FilterSelect label="Especialidade" value={states.especialidadeId} onChange={(e) => states.setEspecialidadeId(e.target.value)}>
        <option value="">Todas as Especialidades</option>
        {data.especialidades.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
      </FilterSelect>
    );
  }

  if (tipo === 'profissional') {
    return (
      <FilterSelect label="Profissional" value={states.profissionalId} onChange={(e) => states.setProfissionalId(e.target.value)}>
        <option value="">Todos os Profissionais</option>
        {data.profissionais.map((p: any) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </FilterSelect>
    );
  }

  if (tipo === 'conselho') {
    return (
      <FilterSelect label="Conselho / Área" value={states.conselhoId} onChange={(e) => states.setConselhoId(e.target.value)}>
        <option value="">Todos os Conselhos</option>
        {data.conselhos.map((c: any) => <option key={c.id} value={c.id}>{c.nome}</option>)}
      </FilterSelect>
    );
  }

  // --- INTERNAÇÕES ---
  if (tipo === 'enfermaria') {
    return (
      <FilterSelect label="Enfermaria" value={states.enfermariaId} onChange={(e) => states.setEnfermariaId(e.target.value)}>
        <option value="">Todas as Enfermarias</option>
        {data.enfermarias.map((enf: any) => <option key={enf.id} value={enf.id}>{enf.nome}</option>)}
      </FilterSelect>
    );
  }

  if (categoria === 'internacoes') {
    return (
      <FilterSelect label="Status da Internação" value={states.statusInternacao} onChange={(e) => states.setStatusInternacao(e.target.value as StatusInternacao)}>
        <option value="">Todos os Status</option>
        {Object.values(StatusInternacao).map(status => (
          <option key={status} value={status}>{status}</option>
        ))}
      </FilterSelect>
    );
  }

  // --- ESTOQUE ---
  if (tipo === 'saldo_atual') {
    return (
      <>
        <SectionHeader title="Produto" />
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

        <SectionHeader title="Localização" />
        <FilterSelect label="Almoxarifado" value={states.estoqueId} onChange={(e) => states.setEstoqueId(e.target.value)}>
          <option value="">Todos os Almoxarifados</option>
          {data.estoques.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </FilterSelect>

        <GridItem colSpan={{ base: 1, md: 2 }}>
          <Flex
            align="center"
            gap="3"
            bg={{ base: 'blue.50', _dark: 'blue.950/30' }}
            p="3.5"
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'blue.200', _dark: 'blue.800/50' }}
          >
            <Checkbox.Root ids={{ hiddenInput: 'relatorio_ativo' }} colorPalette="brand" size="sm" checked={Boolean(states.relatorioAtivo)} onCheckedChange={(details) => states.setRelatorioAtivo(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
            <chakra.label
              htmlFor="relatorio_ativo"
              fontSize="xs"
              fontWeight="semibold"
              color={{ base: 'blue.700', _dark: 'blue.300' }}
              cursor="pointer"
            >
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
        <SectionHeader title="Paciente" />
        <FilterSelect label="Paciente" value={states.pacienteId} onChange={(e) => states.setPacienteId(e.target.value)}>
          <option value="">Todos os Pacientes</option>
          {data.pacientes.map((p: any) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </FilterSelect>

        <SectionHeader title="Localização" />
        <FilterSelect label="Almoxarifado" value={states.estoqueId} onChange={(e) => states.setEstoqueId(e.target.value)}>
          <option value="">Todos os Almoxarifados</option>
          {data.estoques.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </FilterSelect>
      </>
    );
  }

  if (tipo === 'produto') {
    return (
      <>
        <SectionHeader title="Produto" />
        <FilterSelect label="Produto / Material" value={states.produtoId} onChange={(e) => states.setProdutoId(e.target.value)}>
          <option value="">Todos os Produtos</option>
          {data.produtos.map((p: any) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </FilterSelect>

        <SectionHeader title="Operação" />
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
        <SectionHeader title="Localização" />
        <FilterSelect label="Setor de Destino" value={states.setorId} onChange={(e) => states.setSetorId(e.target.value)}>
          <option value="">Todos os Setores</option>
          {data.setores.map((s: any) => <option key={s.id} value={s.id}>{s.nome}</option>)}
        </FilterSelect>

        {tipo === 'setor' && (
          <>
            <SectionHeader title="Operação" />
            <FilterSelect label="Tipo de Movimentação" value={states.tipoMovimentacao} onChange={(e) => states.setTipoMovimentacao(e.target.value as any)}>
              <option value="">Todas as Operações</option>
              <option value="ENTRADA">Entrada</option>
              <option value="SAIDA">Saída</option>
              <option value="DEVOLUCAO">Devolução</option>
            </FilterSelect>
          </>
        )}
      </>
    );
  }

  return null;
}
