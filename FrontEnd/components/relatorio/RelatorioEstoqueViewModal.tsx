'use client';

import { useRef } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  IconButton,
  Table,
  Text,
} from '@chakra-ui/react';
import { useReactToPrint } from 'react-to-print';
import { useAuth } from '@/contexts/AuthContext';
import { MovimentacaoEstoque } from '@/types/estoque/estoque';
import { Icon } from '@iconify/react';

interface RelatorioEstoqueViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  movimentacoes: MovimentacaoEstoque[];
  filtros: {
    dataInicio?: string;
    dataFim?: string;
    tipo?: string;
    produtoNome?: string;
    setorNome?: string;
  };
}

export function RelatorioEstoqueViewModal({ isOpen, onClose, movimentacoes, filtros }: RelatorioEstoqueViewModalProps) {
  const { user } = useAuth();
  const componentRef = useRef<HTMLDivElement>(null);

  const formatDataBr = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const datePart = dateString.split('T')[0];
      const [year, month, day] = datePart.split('-');
      return `${day}/${month}/${year}`;
    } catch {
      return dateString;
    }
  };

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
  };

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Relatorio_Histórico_Estoque_${new Date().getTime()}`,
  });

  if (!isOpen) return null;

  // Planificar todas as movimentações e itens em uma única lista para o relatório
  const itensRelatorio = movimentacoes.flatMap(mov =>
    mov.itens.map(item => ({
      ...item,
      cabecalho_id: mov.id,
      codigo_pedido: mov.codigo_pedido,
      tipo: mov.tipo,
      data_movimentacao: mov.data_movimentacao,
      criado_em: mov.criado_em,
      usuario: mov.usuario,
      setor: mov.setor,
      fornecedor: mov.fornecedor,
      numero_nota_fiscal: mov.numero_nota_fiscal
    }))
  );

  // Calculando Resumos Físicos e Financeiros baseados nos itens planificados
  const totalQtdEntradas = itensRelatorio
    .filter(i => i.tipo === 'ENTRADA')
    .reduce((acc, curr) => acc + Number(curr.quantidade), 0);

  const totalValorEntradas = itensRelatorio
    .filter(i => i.tipo === 'ENTRADA')
    .reduce((acc, curr) => acc + Number(curr.valor_total || 0), 0);

  const totalQtdSaidas = itensRelatorio
    .filter(i => i.tipo === 'SAIDA')
    .reduce((acc, curr) => acc + Number(curr.quantidade), 0);

  const totalValorSaidas = itensRelatorio
    .filter(i => i.tipo === 'SAIDA')
    .reduce((acc, curr) => acc + Number(curr.valor_total || 0), 0);

  const totalQtdDevolvidas = itensRelatorio
    .filter(i => i.tipo === 'DEVOLUCAO')
    .reduce((acc, curr) => acc + Number(curr.quantidade), 0);

  const totalValorDevolvido = itensRelatorio
    .filter(i => i.tipo === 'DEVOLUCAO')
    .reduce((acc, curr) => acc + Number(curr.valor_total || 0), 0);

  const totalQtdPerdas = itensRelatorio
    .filter(i => i.tipo === 'PERDA')
    .reduce((acc, curr) => acc + Number(curr.quantidade), 0);

  const totalValorPerdas = itensRelatorio
    .filter(i => i.tipo === 'PERDA')
    .reduce((acc, curr) => acc + Number(curr.valor_total || 0), 0);

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={100}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={{ base: '2', sm: '4' }}
      _print={{ p: '0', bg: 'white' }}
    >
      {/* Container Forçado em Tema Claro */}
      <Flex
        bg="white"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="6xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
        color="slate.900"
        borderWidth="1px"
        borderColor="slate.200"
        _print={{ display: 'contents', shadow: 'none', borderWidth: '0', rounded: 'none', w: 'full', maxW: 'none', maxH: 'none', overflow: 'visible' }}
      >
        {/* Header do Sistema - Oculto na Impressão */}
        <Flex
          px="6"
          py="4"
          bg="slate.50"
          borderBottomWidth="1px"
          borderColor="slate.200"
          justify="space-between"
          align="center"
          flexShrink={0}
          _print={{ display: 'none' }}
        >
          <Flex align="center" gap="3.5">
            <Flex
              w="11"
              h="11"
              rounded="xl"
              bg="brand.100"
              align="center"
              justify="center"
              color="brand.600"
              flexShrink={0}
            >
              <Icon icon="lucide:file-text" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="slate.800" lineHeight="tight">
                Histórico de Movimentações
              </Heading>
              <Text fontSize="xs" color="slate.500" mt="0.5">
                Auditoria e controle de movimentações de estoque
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            variant="ghost"
            onClick={onClose}
            aria-label="Fechar modal"
            p="2"
            color="slate.400"
            _hover={{ color: 'red.500', bg: 'slate.100' }}
            rounded="xl"
            cursor="pointer"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo do Relatório */}
        <Box
          flex="1"
          overflowY="auto"
          p={{ base: '4', sm: '8' }}
          bg="slate.50"
          _print={{ p: '0', bg: 'white' }}
        >
          <style>{`
            @media print {
              @page { margin: 15mm; size: landscape; }
              body { background: white !important; color: black !important; }
              .no-print { display: none !important; }
            }
          `}</style>

          <Box ref={componentRef} bg="white" w="full">
            {/* Cabeçalho do Documento */}
            <Box textAlign="center" borderBottomWidth="2px" borderColor="slate.900" pb="4" mb="8">
              <Heading as="h1" fontSize="2xl" fontWeight="bold" textTransform="uppercase" letterSpacing="tighter">
                Relatório Histórico de Movimentação
              </Heading>
              <Text fontSize="xs" mt="1" color="slate.600" textTransform="uppercase" fontWeight="medium">
                Documento de Auditoria e Controle de Estoque - {process.env.NEXT_PUBLIC_APP_NAME || 'ClinicSmart'}
              </Text>

              <Flex mt="4" wrap="wrap" justify="center" columnGap="8" rowGap="2" fontSize="0.625rem" fontWeight="bold" color="slate.500" textTransform="uppercase">
                <Flex as="span" align="center" gap="1">
                  <Icon icon="lucide:calendar" width={12} height={12} />
                  Período: {filtros.dataInicio ? formatDataBr(filtros.dataInicio) : 'Início'} até {filtros.dataFim ? formatDataBr(filtros.dataFim) : 'Hoje'}
                </Flex>
                {filtros.tipo && <Text as="span">Operação: {filtros.tipo}</Text>}
                {filtros.produtoNome && <Text as="span">Filtro Produto: {filtros.produtoNome}</Text>}
                {filtros.setorNome && <Text as="span">Filtro Setor: {filtros.setorNome}</Text>}
              </Flex>
            </Box>

            {/* Resumo Financeiro */}
            <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }} gap="4" mb="8">
              <Box p="4" bg="emerald.50" borderWidth="1px" borderColor="emerald.100" rounded="xl">
                <Flex align="center" gap="2" color="emerald.700" mb="1">
                  <Icon icon="lucide:arrow-down-to-line" width={14} height={14} />
                  <Text as="span" fontSize="0.5625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest">Total Entradas</Text>
                </Flex>
                <Flex justify="space-between" align="baseline">
                  <Text as="b" fontSize="xl" fontWeight="black" color="emerald.800">{formatarMoeda(totalValorEntradas)}</Text>
                  <Text as="span" fontSize="0.625rem" color="emerald.600" fontWeight="bold">{totalQtdEntradas} Itens</Text>
                </Flex>
              </Box>

              <Box p="4" bg="amber.50" borderWidth="1px" borderColor="amber.100" rounded="xl">
                <Flex align="center" gap="2" color="amber.700" mb="1">
                  <Icon icon="lucide:arrow-up-from-line" width={14} height={14} />
                  <Text as="span" fontSize="0.5625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest">Total Saídas</Text>
                </Flex>
                <Flex justify="space-between" align="baseline">
                  <Text as="b" fontSize="xl" fontWeight="black" color="amber.800">{formatarMoeda(totalValorSaidas)}</Text>
                  <Text as="span" fontSize="0.625rem" color="amber.600" fontWeight="bold">{totalQtdSaidas} Itens</Text>
                </Flex>
              </Box>

              <Box p="4" bg="brand.50" borderWidth="1px" borderColor="brand.100" rounded="xl">
                <Flex align="center" gap="2" color="brand.700" mb="1">
                  <Icon icon="lucide:rotate-ccw" width={14} height={14} />
                  <Text as="span" fontSize="0.5625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest">Total Devoluções</Text>
                </Flex>
                <Flex justify="space-between" align="baseline">
                  <Text as="b" fontSize="xl" fontWeight="black" color="brand.800">{formatarMoeda(totalValorDevolvido)}</Text>
                  <Text as="span" fontSize="0.625rem" color="brand.600" fontWeight="bold">{totalQtdDevolvidas} Itens</Text>
                </Flex>
              </Box>

              <Box p="4" bg="red.50" borderWidth="1px" borderColor="red.100" rounded="xl">
                <Flex align="center" gap="2" color="red.700" mb="1">
                  <Icon icon="lucide:package-x" width={14} height={14} />
                  <Text as="span" fontSize="0.5625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest">Total Perdas</Text>
                </Flex>
                <Flex justify="space-between" align="baseline">
                  <Text as="b" fontSize="xl" fontWeight="black" color="red.800">{formatarMoeda(totalValorPerdas)}</Text>
                  <Text as="span" fontSize="0.625rem" color="red.600" fontWeight="bold">{totalQtdPerdas} Itens</Text>
                </Flex>
              </Box>
            </Grid>

            {/* Tabela do Relatório */}
            <Box borderWidth="1px" borderColor="slate.200" rounded="xl" overflow="hidden" shadow="sm">
              <Table.Root w="full" textAlign="left" borderCollapse="collapse" fontSize="0.625rem" bg="white" color="slate.900">
                <Table.Header>
                  <Table.Row bg="slate.100" borderBottomWidth="1px" borderColor="slate.300">
                    <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" color="slate.800">Data/Lote</Table.ColumnHeader>
                    <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" color="slate.800">Descrição do Material</Table.ColumnHeader>
                    <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" color="slate.800">Destino/Origem</Table.ColumnHeader>
                    <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" textAlign="right" color="slate.800">Qtd</Table.ColumnHeader>
                    <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" textAlign="right" color="slate.800">V. UNID. ARMAZ.</Table.ColumnHeader>
                    <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" textAlign="right" color="slate.800">V. Total</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {itensRelatorio.length === 0 ? (
                    <Table.Row bg="white">
                      <Table.Cell colSpan={6} p="12" textAlign="center" color="slate.400" fontStyle="italic" bg="white">
                        Nenhuma movimentação encontrada para o período e filtros selecionados.
                      </Table.Cell>
                    </Table.Row>
                  ) : (
                    itensRelatorio.map((item, idx) => (
                      <Table.Row key={`${item.cabecalho_id}-${idx}`} borderBottomWidth="1px" borderColor="slate.200" _hover={{ bg: 'slate.50' }} transition="colors 0.15s" bg="white">
                        <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100">
                          <Box fontWeight="bold" color="slate.800">{formatDataBr(item.data_movimentacao)}</Box>
                          <Box fontSize="0.5rem" color="brand.600" fontWeight="black" textTransform="uppercase" mt="0.5">#{item.codigo_pedido}</Box>
                        </Table.Cell>
                        <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100">
                          <Box fontWeight="bold" textTransform="uppercase" color="slate.800">{item.produto.nome}</Box>
                          <Flex align="center" gap="1.5" mt="0.5">
                            <Box
                              as="span"
                              fontSize="0.4375rem"
                              fontWeight="black"
                              px="1"
                              rounded="sm"
                              bg={
                                item.tipo === 'ENTRADA'
                                  ? 'emerald.100'
                                  : item.tipo === 'SAIDA'
                                    ? 'amber.100'
                                    : item.tipo === 'PERDA'
                                      ? 'red.100'
                                      : 'brand.100'
                              }
                              color={
                                item.tipo === 'ENTRADA'
                                  ? 'emerald.800'
                                  : item.tipo === 'SAIDA'
                                    ? 'amber.800'
                                    : item.tipo === 'PERDA'
                                      ? 'red.800'
                                      : 'brand.800'
                              }
                            >
                              {item.tipo}
                            </Box>
                            <Text as="span" fontSize="0.5rem" color="slate.400" textTransform="uppercase">
                              ({item.tipo === 'ENTRADA' ? item.produto.unidade?.sigla : (item.produto.unidade_dispensacao?.sigla || item.produto.unidade?.sigla)})
                            </Text>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100">
                          {item.tipo === 'ENTRADA' ? (
                            <Box textTransform="uppercase">
                              <Box fontWeight="bold" color="slate.700" lineHeight="tight" truncate maxW="150px">{item.fornecedor?.razao_social || 'N/A'}</Box>
                              <Box fontSize="0.5rem" color="slate.400">NF: {item.numero_nota_fiscal || 'S/N'}</Box>
                            </Box>
                          ) : (
                            <Box textTransform="uppercase">
                              <Box fontWeight="bold" color="slate.700" lineHeight="tight">{item.setor?.nome || 'CONSUMO INTERNO'}</Box>
                              <Box fontSize="0.5rem" color="slate.400">DESTINO FINAL</Box>
                            </Box>
                          )}
                        </Table.Cell>
                        <Table.Cell
                          p="3"
                          borderRightWidth="1px"
                          borderColor="slate.100"
                          textAlign="right"
                          fontWeight="black"
                          color={
                            item.tipo === 'ENTRADA'
                              ? 'emerald.600'
                              : item.tipo === 'SAIDA'
                                ? 'amber.600'
                                : item.tipo === 'PERDA'
                                  ? 'red.600'
                                  : 'brand.600'
                          }
                        >
                          {item.tipo === 'ENTRADA' || item.tipo === 'DEVOLUCAO' ? '+' : '-'}{item.quantidade}
                        </Table.Cell>
                        <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100" textAlign="right" color="slate.500">
                          {formatarMoeda(item.valor_unitario)}
                        </Table.Cell>
                        <Table.Cell p="3" textAlign="right" fontWeight="black" color="slate.900" bg="slate.50">
                          {formatarMoeda(item.valor_total)}
                        </Table.Cell>
                      </Table.Row>
                    ))
                  )}
                </Table.Body>
              </Table.Root>
            </Box>

            {/* Rodapé de Assinatura */}
            <Box mt="16" display="none" _print={{ display: 'block' }}>
              <Flex justify="space-between" gap="12">
                <Box flex="1" textAlign="center">
                  <Box borderTopWidth="1px" borderColor="slate.400" mt="8" mb="1" />
                  <Text fontSize="0.5625rem" textTransform="uppercase" fontWeight="bold" color="slate.500">Conferido por</Text>
                  <Text fontSize="0.5rem" color="slate.400" textTransform="uppercase" mt="0.5">{user?.nome || '___________________'}</Text>
                </Box>
                <Box flex="1" textAlign="center">
                  <Box borderTopWidth="1px" borderColor="slate.400" mt="8" mb="1" />
                  <Text fontSize="0.5625rem" textTransform="uppercase" fontWeight="bold" color="slate.500">Data e Auditoria</Text>
                </Box>
              </Flex>
              <Text fontSize="0.4375rem" color="slate.300" mt="12" textAlign="center" textTransform="uppercase" letterSpacing="widest">
                Documento extraído do módulo de gestão de estoque - ClinicSmart
              </Text>
            </Box>
          </Box>
        </Box>

        {/* Footer do Sistema - Oculto na Impressão */}
        <Flex
          px="6"
          py="4"
          borderTopWidth="1px"
          borderColor="slate.200"
          bg="slate.50"
          justify="flex-end"
          gap="3"
          flexShrink={0}
          _print={{ display: 'none' }}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px="4"
            py="2.5"
            h="auto"
            color="slate.600"
            fontWeight="semibold"
            fontSize="xs"
            _hover={{ bg: 'slate.200/70' }}
            rounded="xl"
            cursor="pointer"
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={handlePrint}
            disabled={itensRelatorio.length === 0}
            px="5"
            py="2.5"
            h="auto"
            bg="brand.600"
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            rounded="xl"
            gap="2"
            shadow="sm"
            _hover={{ bg: 'brand.700' }}
            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            cursor="pointer"
          >
            <Icon icon="lucide:printer" width={16} height={16} /> Imprimir Relatório
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
