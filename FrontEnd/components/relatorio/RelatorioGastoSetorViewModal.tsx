'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useRef } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  IconButton,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { MovimentacaoEstoque } from '@/types/estoque/estoque';
import { Icon } from '@iconify/react';

interface RelatorioGastoSetorViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  movimentacoes: MovimentacaoEstoque[];
  filtros: {
    dataInicio?: string;
    dataFim?: string;
  };
}

export function RelatorioGastoSetorViewModal({ isOpen, onClose, movimentacoes, filtros }: RelatorioGastoSetorViewModalProps) {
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

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Relatorio_Gasto_Por_Setor_${new Date().getTime()}`,
    onBeforePrint: () => {
      toast.success('Preparando relatório...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Relatório pronto para impressão!', { id: 'pdf-toast' });
    }
  });

  if (!isOpen) return null;

  // 1. Planificar itens de todas as movimentações
  const itensRelatorio = movimentacoes.flatMap(mov =>
    mov.itens.map(item => ({
      ...item,
      tipo: mov.tipo,
      setor: mov.setor,
      data_movimentacao: mov.data_movimentacao,
    }))
  );

  // 2. Processamento e Agrupamento dos Dados
  const setoresMap: Record<string, { nome: string; valor_total: number; total_lancamentos: number }> = {};
  let custoTotalGeral = 0;
  let totalLancamentos = 0;

  itensRelatorio.forEach(item => {
    if (!['SAIDA', 'DEVOLUCAO'].includes(item.tipo) || !item.setor) return;

    const nomeSetor = item.setor.nome;
    const sinal = item.tipo === 'DEVOLUCAO' ? -1 : 1;
    const valor = Number(item.valor_total || 0) * sinal;

    if (!setoresMap[nomeSetor]) {
      setoresMap[nomeSetor] = { nome: nomeSetor, valor_total: 0, total_lancamentos: 0 };
    }

    setoresMap[nomeSetor].valor_total += valor;
    setoresMap[nomeSetor].total_lancamentos += 1;

    custoTotalGeral += valor;
    totalLancamentos += 1;
  });

  // 3. Transforma em Array e ordena do setor que MAIS gastou para o que MENOS gastou
  const dadosAgrupados = Object.values(setoresMap).sort((a, b) => b.valor_total - a.valor_total);
  const setorMaiorGasto = dadosAgrupados.length > 0 ? dadosAgrupados[0] : null;

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 0 !important; size: portrait; }
          body { margin: 15mm 10mm 15mm 10mm !important; background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <Flex
        position="fixed"
        inset="0"
        zIndex={100}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(4px)"
        p={{ base: '2', sm: '4' }}
        color="slate.900"
        _print={{ p: '0', bg: 'white' }}
      >
        <Flex
          bg="bg.surface"
          w="full"
          maxW="4xl"
          maxH="90vh"
          rounded="2xl"
          shadow="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          direction="column"
          overflow="hidden"
          _print={{ display: 'contents', shadow: 'none', borderWidth: '0', rounded: 'none', w: 'full', maxW: 'none', maxH: 'none', overflow: 'visible' }}
        >
          <Flex
            px="6"
            py="4"
            bg="bg.subtle"
            borderBottomWidth="1px"
            borderColor="border.subtle"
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
                bg={{ base: 'amber.100', _dark: 'amber.900/30' }}
                align="center"
                justify="center"
                color={{ base: 'amber.600', _dark: 'amber.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:building-2" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Relatório Consolidado de Custos por Setor
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Período: {filtros.dataInicio ? formatDataBr(filtros.dataInicio) : 'Início'} a {filtros.dataFim ? formatDataBr(filtros.dataFim) : 'Hoje'}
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
              _hover={{ color: 'red.500', bg: { base: 'slate.100', _dark: 'slate.800' } }}
              rounded="xl"
              cursor="pointer"
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          <Box
            flex="1"
            overflowY="auto"
            p={{ base: '4', sm: '8' }}
            bg="slate.100"
            _print={{ p: '0', bg: 'white', overflow: 'visible' }}
          >
            <Flex justify="center" align="flex-start">
              <Box
                ref={componentRef}
                bg="white"
                p={{ base: '8', sm: '12' }}
                shadow="sm"
                borderWidth="1px"
                borderColor="slate.200"
                w="full"
                maxW="3xl"
                h="fit-content"
                color="slate.900"
                _print={{ shadow: 'none', borderWidth: '0', p: '0', m: '0', w: 'full', maxW: 'none', overflow: 'visible' }}
              >
                <CabecalhoInstituicao />

                <Flex justify="space-between" align="flex-start" borderBottomWidth="2px" borderColor="slate.800" pb="6" mb="8" breakInside="avoid">
                  <Box>
                    <Heading as="h1" fontSize="2xl" fontWeight="black" color="slate.900" textTransform="uppercase" letterSpacing="tight">
                      Custos de Consumo por Setor
                    </Heading>
                    <Stack mt="3" fontSize="sm" color="slate.600" gap="1">
                      <Flex align="center">
                        <Box mr="1.5" color="slate.400">
                          <Icon icon="lucide:calendar" width={16} height={16} />
                        </Box>
                        Período de Apuração:
                        <Text as="span" fontWeight="bold" color="slate.800" ml="1">
                          {filtros.dataInicio ? formatDataBr(filtros.dataInicio) : 'Início'} a {filtros.dataFim ? formatDataBr(filtros.dataFim) : 'Hoje'}
                        </Text>
                      </Flex>
                    </Stack>
                  </Box>

                  <Box textAlign="right">
                    <Flex display="inline-flex" align="center" justify="center" p="3" bg="slate.50" rounded="xl" mb="2" borderWidth="1px" borderColor="slate.100" color="amber.700">
                      <Icon icon="lucide:trending-down" width={32} height={32} />
                    </Flex>
                    <Text fontSize="xs" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="widest">
                      {process.env.NEXT_PUBLIC_APP_NAME || 'Orbitura Estoque'}
                    </Text>
                  </Box>
                </Flex>

                {/* Cards de Resumo */}
                <Box mb="8" breakInside="avoid">
                  <Grid templateColumns="repeat(2, 1fr)" gap="4">
                    <Flex p="5" rounded="xl" borderWidth="1px" borderColor="amber.100" bg="amber.50" direction="column" justify="space-between">
                      <Text fontSize="xs" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="wider" mb="2">
                        Custo Total no Período
                      </Text>
                      <Heading as="h3" fontSize="3xl" fontWeight="black" color="amber.700">
                        {formatarMoeda(custoTotalGeral)}
                      </Heading>
                      <Text fontSize="xs" color="slate.400" mt="2">
                        Consumo líquido: saídas menos devoluções • <Text as="strong" color="slate.600">{totalLancamentos} lançamento(s)</Text>
                      </Text>
                    </Flex>

                    <Flex p="5" rounded="xl" borderWidth="1px" borderColor="slate.200" bg="slate.50" direction="column" justify="space-between">
                      <Text fontSize="xs" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="wider" mb="2">
                        Setor com Maior Gasto
                      </Text>
                      <Heading as="h3" fontSize="xl" fontWeight="bold" color="slate.800" textTransform="uppercase" truncate title={setorMaiorGasto?.nome}>
                        {setorMaiorGasto ? setorMaiorGasto.nome : '-'}
                      </Heading>
                      <Text fontSize="xs" color="slate.500" mt="2" fontWeight="medium">
                        {setorMaiorGasto ? formatarMoeda(setorMaiorGasto.valor_total) : 'R$ 0,00'}
                      </Text>
                    </Flex>
                  </Grid>
                </Box>

                {/* Tabela Agrupada */}
                <Box mb="8">
                  {dadosAgrupados.length === 0 ? (
                    <Box p="8" textAlign="center" color="slate.500" borderWidth="1px" borderStyle="dashed" borderColor="slate.300" rounded="lg">
                      Nenhuma saída ou devolução vinculada a setor foi registrada neste período.
                    </Box>
                  ) : (
                    <Table.Root w="full" textAlign="left" borderCollapse="collapse" bg="white" color="slate.900">
                      <Table.Header>
                        <Table.Row borderBottomWidth="2px" borderColor="slate.800" color="slate.800" textTransform="uppercase" letterSpacing="wider" fontSize="xs" bg="white">
                          <Table.ColumnHeader py="3" px="2" fontWeight="bold" w="12" textAlign="center" color="slate.800">Nº</Table.ColumnHeader>
                          <Table.ColumnHeader py="3" px="2" fontWeight="bold" color="slate.800">Setor Requisitante</Table.ColumnHeader>
                          <Table.ColumnHeader py="3" px="2" fontWeight="bold" textAlign="center" color="slate.800">Lançamentos</Table.ColumnHeader>
                          <Table.ColumnHeader py="3" px="2" fontWeight="bold" textAlign="right" color="slate.800">Custo Líquido</Table.ColumnHeader>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body fontSize="sm">
                        {dadosAgrupados.map((setor, index) => (
                          <Table.Row key={setor.nome} color="slate.700" breakInside="avoid" borderBottomWidth="1px" borderColor="slate.200" bg="white">
                            <Table.Cell py="4" px="2" textAlign="center" fontSize="xs" color="slate.400" fontWeight="bold">
                              {index + 1}º
                            </Table.Cell>
                            <Table.Cell py="4" px="2" fontWeight="bold" textTransform="uppercase" color="slate.800">
                              {setor.nome}
                            </Table.Cell>
                            <Table.Cell py="4" px="2" textAlign="center" color="slate.500">
                              {setor.total_lancamentos}x
                            </Table.Cell>
                            <Table.Cell py="4" px="2" textAlign="right" fontWeight="black" color="amber.700">
                              {formatarMoeda(setor.valor_total)}
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                      <Table.Footer borderTopWidth="2px" borderColor="slate.800">
                        <Table.Row bg="white">
                          <Table.Cell colSpan={3} py="4" px="2" textAlign="right" fontWeight="bold" color="slate.800" textTransform="uppercase" fontSize="xs">
                            Total Consolidado:
                          </Table.Cell>
                          <Table.Cell py="4" px="2" textAlign="right" fontWeight="black" color="slate.900">
                            {formatarMoeda(custoTotalGeral)}
                          </Table.Cell>
                        </Table.Row>
                      </Table.Footer>
                    </Table.Root>
                  )}
                </Box>

                {/* Assinaturas */}
                <Flex pt="24" mt="12" direction="column" align="center" justify="center" breakInside="avoid">
                  <Box w="80" borderTopWidth="2px" borderColor="slate.400" mb="3" />
                  <Text fontSize="sm" fontWeight="bold" color="slate.800" textTransform="uppercase" letterSpacing="wide">
                    Diretoria / Financeiro
                  </Text>
                  <Text fontSize="xs" color="slate.500" mt="1">
                    Relatório emitido {user?.nome ? `por ${user.nome} ` : ''}
                    em {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
                  </Text>
                </Flex>
              </Box>
            </Flex>
          </Box>

          <Flex
            px="6"
            py="4"
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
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
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              _hover={{ bg: { base: 'slate.200/70', _dark: 'slate.800' } }}
              cursor="pointer"
            >
              Fechar
            </Button>
            <Button
              type="button"
              onClick={() => gerarPDF()}
              disabled={dadosAgrupados.length === 0}
              px="5"
              py="2.5"
              h="auto"
              bg="amber.600"
              _hover={{ bg: 'amber.700' }}
              _disabled={{ bg: 'slate.300', opacity: 0.7, cursor: 'not-allowed' }}
              color="white"
              fontWeight="semibold"
              rounded="xl"
              gap="2"
              shadow="sm"
              fontSize="xs"
              cursor="pointer"
            >
              <Icon icon="lucide:printer" width={16} height={16} />
              Imprimir Relatório de Custos
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
