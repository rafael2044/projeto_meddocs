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
import { Icon } from '@iconify/react';
import { RelatorioPorPaciente } from '@/types/relatorios/relatorios';

interface RelatorioPorPacienteViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  dados: RelatorioPorPaciente | null;
  filtros: {
    dataInicio?: string;
    dataFim?: string;
  };
}

export function RelatorioPorPacienteViewModal({ isOpen, onClose, dados, filtros }: RelatorioPorPacienteViewModalProps) {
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
    documentTitle: `Relatorio_Consumo_Por_Paciente_${new Date().getTime()}`,
    onBeforePrint: () => {
      toast.success('Preparando relatório...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Relatório pronto para impressão!', { id: 'pdf-toast' });
    }
  });

  if (!isOpen || !dados) return null;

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
          maxW="5xl"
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
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:user-round" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Relatório de Consumo por Paciente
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
                maxW="4xl"
                h="fit-content"
                color="slate.900"
                _print={{ shadow: 'none', borderWidth: '0', p: '0', m: '0', w: 'full', maxW: 'none', overflow: 'visible' }}
              >
                <CabecalhoInstituicao />

                {/* Cabeçalho do Relatório */}
                <Flex justify="space-between" align="flex-start" borderBottomWidth="2px" borderColor="slate.800" pb="6" mb="8" breakInside="avoid">
                  <Box>
                    <Heading as="h1" fontSize="2xl" fontWeight="black" color="slate.900" textTransform="uppercase" letterSpacing="tight">
                      Consumo por Paciente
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
                    <Flex display="inline-flex" align="center" justify="center" p="3" bg="slate.50" rounded="xl" mb="2" borderWidth="1px" borderColor="slate.100" color="blue.700">
                      <Icon icon="lucide:package-open" width={32} height={32} />
                    </Flex>
                    <Text fontSize="xs" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="widest">
                      {process.env.NEXT_PUBLIC_APP_NAME || 'CBI MEDDOCS'}
                    </Text>
                  </Box>
                </Flex>

                {/* Cards de Resumo */}
                <Box mb="8" breakInside="avoid">
                  <Grid templateColumns="repeat(3, 1fr)" gap="4">
                    <Flex p="5" rounded="xl" borderWidth="1px" borderColor="blue.100" bg="blue.50" direction="column" justify="space-between">
                      <Text fontSize="xs" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="wider" mb="2">
                        Valor Total Geral
                      </Text>
                      <Heading as="h3" fontSize="3xl" fontWeight="black" color="blue.700">
                        {formatarMoeda(dados.valor_total_geral)}
                      </Heading>
                    </Flex>

                    <Flex p="5" rounded="xl" borderWidth="1px" borderColor="slate.200" bg="slate.50" direction="column" justify="space-between">
                      <Text fontSize="xs" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="wider" mb="2">
                        Pacientes Atendidos
                      </Text>
                      <Heading as="h3" fontSize="3xl" fontWeight="black" color="slate.800">
                        {dados.quantidade_pacientes}
                      </Heading>
                    </Flex>

                    <Flex p="5" rounded="xl" borderWidth="1px" borderColor="slate.200" bg="slate.50" direction="column" justify="space-between">
                      <Text fontSize="xs" fontWeight="bold" color="slate.500" textTransform="uppercase" letterSpacing="wider" mb="2">
                        Data de Geração
                      </Text>
                      <Heading as="h3" fontSize="sm" fontWeight="bold" color="slate.800">
                        {formatDataBr(dados.data_geracao)}
                      </Heading>
                    </Flex>
                  </Grid>
                </Box>

                {/* Lista de Pacientes */}
                <Stack gap="8">
                  {dados.pacientes.map((paciente, index) => (
                    <Box key={`${paciente.paciente_id}-${paciente.tipo_vinculo}-${index}`} borderWidth="1px" borderColor="slate.200" rounded="xl" overflow="hidden" breakInside="avoid">
                      {/* Cabeçalho do Paciente */}
                      <Flex
                        bg="slate.50"
                        px="6"
                        py="4"
                        borderBottomWidth="1px"
                        borderColor="slate.200"
                        direction={{ base: 'column', sm: 'row' }}
                        align={{ sm: 'center' }}
                        justify="space-between"
                        gap="3"
                      >
                        <Box>
                          <Heading as="h3" fontSize="lg" fontWeight="black" color="slate.800" textTransform="uppercase">
                            {paciente.paciente_nome}
                          </Heading>
                          <Flex wrap="wrap" gap="4" mt="1" fontSize="xs" color="slate.500" fontWeight="medium">
                            <Flex as="span" align="center" gap="1">
                              <Icon icon="lucide:hash" width={12} height={12} />
                              Prontuário: <Text as="strong" color="slate.700">{paciente.paciente_prontuario}</Text>
                            </Flex>
                            <Flex as="span" align="center" gap="1">
                              <Icon icon="lucide:file-text" width={12} height={12} />
                              Ficha: <Text as="strong" color="slate.700">{paciente.num_ficha}</Text>
                            </Flex>
                            <Flex as="span" align="center" gap="1">
                              <Icon icon="lucide:credit-card" width={12} height={12} />
                              CPF: <Text as="strong" color="slate.700">{paciente.paciente_cpf}</Text>
                            </Flex>
                            <Flex as="span" align="center" gap="1">
                              <Icon icon="lucide:link" width={12} height={12} />
                              Vínculo: <Text as="strong" color="slate.700">{paciente.tipo_vinculo}</Text>
                            </Flex>
                          </Flex>
                        </Box>
                        <Box textAlign="right">
                          <Text fontSize="0.625rem" fontWeight="black" color="slate.400" textTransform="uppercase" letterSpacing="widest">
                            Total do Paciente
                          </Text>
                          <Text fontSize="xl" fontWeight="black" color="blue.700">
                            {formatarMoeda(paciente.valor_total)}
                          </Text>
                        </Box>
                      </Flex>

                      {/* Tabela de Itens */}
                      <Box overflowX="auto">
                        <Table.Root w="full" textAlign="left" borderCollapse="collapse" fontSize="sm" bg="white" color="slate.900">
                          <Table.Header>
                            <Table.Row borderBottomWidth="1px" borderColor="slate.200" color="slate.500" textTransform="uppercase" letterSpacing="wider" fontSize="0.625rem" bg="white">
                              <Table.ColumnHeader py="3" px="4" fontWeight="bold" color="slate.500">Produto / Material</Table.ColumnHeader>
                              <Table.ColumnHeader py="3" px="4" fontWeight="bold" textAlign="center" color="slate.500">Qtd</Table.ColumnHeader>
                              <Table.ColumnHeader py="3" px="4" fontWeight="bold" textAlign="right" color="slate.500">Valor Unit.</Table.ColumnHeader>
                              <Table.ColumnHeader py="3" px="4" fontWeight="bold" textAlign="center" color="slate.500">Data</Table.ColumnHeader>
                              <Table.ColumnHeader py="3" px="4" fontWeight="bold" textAlign="center" color="slate.500">Operação</Table.ColumnHeader>
                              <Table.ColumnHeader py="3" px="4" fontWeight="bold" textAlign="center" color="slate.500">Prescrição</Table.ColumnHeader>
                              <Table.ColumnHeader py="3" px="4" fontWeight="bold" textAlign="right" color="slate.500">Valor Total</Table.ColumnHeader>
                            </Table.Row>
                          </Table.Header>
                          <Table.Body>
                            {paciente.itens.map((item, idx) => (
                              <Table.Row key={idx} borderBottomWidth="1px" borderColor="slate.100" _hover={{ bg: 'slate.50' }} transition="colors 0.15s" bg="white">
                                <Table.Cell py="3" px="4" fontWeight="bold" color="slate.800">{item.produto_nome}</Table.Cell>
                                <Table.Cell py="3" px="4" textAlign="center" color="slate.600">{item.quantidade}</Table.Cell>
                                <Table.Cell py="3" px="4" textAlign="right" color="slate.600">{formatarMoeda(item.valor_unitario)}</Table.Cell>
                                <Table.Cell py="3" px="4" textAlign="center" color="slate.500" fontSize="xs">{formatDataBr(item.data_movimentacao)}</Table.Cell>
                                <Table.Cell py="3" px="4" textAlign="center">
                                  <Box
                                    as="span"
                                    px="2"
                                    py="1"
                                    fontSize="0.625rem"
                                    fontWeight="black"
                                    textTransform="uppercase"
                                    rounded="md"
                                    bg={
                                      item.tipo_movimentacao === 'SAIDA'
                                        ? 'red.100'
                                        : item.tipo_movimentacao === 'ENTRADA'
                                          ? 'emerald.100'
                                          : 'amber.100'
                                    }
                                    color={
                                      item.tipo_movimentacao === 'SAIDA'
                                        ? 'red.700'
                                        : item.tipo_movimentacao === 'ENTRADA'
                                          ? 'emerald.700'
                                          : 'amber.700'
                                    }
                                  >
                                    {item.tipo_movimentacao === 'SAIDA' ? 'SAÍDA' :
                                      item.tipo_movimentacao === 'DEVOLUCAO' ? 'DEVOLUÇÃO' : item.tipo_movimentacao}
                                  </Box>
                                </Table.Cell>
                                <Table.Cell py="3" px="4" textAlign="center">
                                  {item.prescricao_id ? (
                                    <Box as="span" px="2" py="1" fontSize="0.625rem" fontWeight="bold" textTransform="uppercase" rounded="md" bg="violet.100" color="violet.700">
                                      #{item.prescricao_id}
                                    </Box>
                                  ) : (
                                    <Text as="span" color="slate.300">-</Text>
                                  )}
                                </Table.Cell>
                                <Table.Cell py="3" px="4" textAlign="right" fontWeight="black" color="slate.800">{formatarMoeda(item.valor_total)}</Table.Cell>
                              </Table.Row>
                            ))}
                          </Table.Body>
                        </Table.Root>
                      </Box>
                    </Box>
                  ))}
                </Stack>

                {/* Rodapé / Assinaturas */}
                <Flex pt="24" mt="12" direction="column" align="center" justify="center" breakInside="avoid">
                  <Box w="80" borderTopWidth="2px" borderColor="slate.400" mb="3" />
                  <Text fontSize="sm" fontWeight="bold" color="slate.800" textTransform="uppercase" letterSpacing="wide">
                    Diretoria / Farmácia / Estoque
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
              disabled={dados.pacientes.length === 0}
              px="5"
              py="2.5"
              h="auto"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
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
              Imprimir Relatório
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
