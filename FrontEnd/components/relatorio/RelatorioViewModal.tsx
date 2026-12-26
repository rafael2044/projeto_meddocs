'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useRef } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import { RelatorioAtendimentos } from '@/types/relatorios/relatorios';
import { useAuth } from '@/contexts/AuthContext';
import { maskCPF } from '@/utils/masks';
import { Icon } from '@iconify/react';

interface RelatorioViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  dados: RelatorioAtendimentos | null;
}

export function RelatorioViewModal({ isOpen, onClose, dados }: RelatorioViewModalProps) {
  const { user } = useAuth();
  const componentRef = useRef<HTMLDivElement>(null);

  // Auxiliar para formatar datas ignorando o timezone offset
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

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Relatorio_Atendimentos_${dados?.periodo.inicio}_a_${dados?.periodo.fim}`,
    onBeforePrint: () => {
      toast.success('Preparando relatório...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Relatório pronto para impressão/PDF!', { id: 'pdf-toast' });
    }
  });

  if (!isOpen || !dados) return null;

  return (
    <>
      {/* Estilos CSS específicos para Impressão */}
      <style>{`
        @media print {
          @page {
            margin: 0 !important;
            size: landscape;
          }
          body {
            margin: 15mm 10mm 15mm 10mm !important;
            background: white !important;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>

      <Flex
        position="fixed"
        inset="0"
        zIndex={70}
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
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="6xl"
          maxH="90vh"
          direction="column"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
          _print={{ display: 'contents', shadow: 'none', borderWidth: '0', rounded: 'none', w: 'full', maxW: 'none', maxH: 'none', overflow: 'visible' }}
        >
          {/* CABEÇALHO DO MODAL (UI do Sistema) - Escondido na impressão */}
          <Flex
            px="6"
            py="4"
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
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
                <Icon icon="lucide:bar-chart" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Relatório de Atendimentos
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Período: {formatDataBr(dados.periodo.inicio)} até {formatDataBr(dados.periodo.fim)}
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
              _print={{ display: 'none' }}
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          {/* ÁREA DO DOCUMENTO PARA IMPRESSÃO */}
          <Box
            p={{ base: '4', sm: '6' }}
            overflowY="auto"
            bg="slate.100"
            flex="1"
            _print={{ p: '0', bg: 'white', overflow: 'visible' }}
          >
            <Flex justify="center" align="flex-start">
              <Stack
                ref={componentRef}
                bg="white"
                p={{ base: '6', sm: '10' }}
                shadow="sm"
                borderWidth="1px"
                borderColor="slate.200"
                w="full"
                maxW="5xl"
                h="fit-content"
                gap="8"
                color="slate.900"
                _print={{ shadow: 'none', borderWidth: '0', p: '0', m: '0', w: 'full', maxW: 'none', overflow: 'visible' }}
              >
                <CabecalhoInstituicao />

                {/* TÍTULO DO RELATÓRIO */}
                <Box borderBottomWidth="2px" borderColor="slate.800" pb="6" breakInside="avoid">
                  <Heading as="h1" fontSize="2xl" fontWeight="bold" textAlign="center" textTransform="uppercase" letterSpacing="widest">
                    Relatório de Atendimentos
                  </Heading>
                  <Text textAlign="center" color="slate.600" fontSize="sm" mt="2">
                    Período: <Text as="strong">{formatDataBr(dados.periodo.inicio)}</Text> a <Text as="strong">{formatDataBr(dados.periodo.fim)}</Text>
                  </Text>
                  <Text textAlign="center" color="slate.400" fontSize="xs" mt="1">
                    Emitido em: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
                  </Text>
                </Box>

                {/* TOTAIS GERAIS */}
                <Box breakInside="avoid">
                  <Flex
                    as="h3"
                    fontSize="sm"
                    fontWeight="bold"
                    color="slate.700"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    mb="3"
                    borderBottomWidth="1px"
                    borderColor="slate.200"
                    pb="2"
                    justify="space-between"
                  >
                    <Text as="span">Listagem de Atendimentos</Text>
                    <Text as="span" color="blue.700">Total: {dados.total_atendimentos}</Text>
                  </Flex>
                </Box>

                {/* LISTA DETALHADA */}
                <Box breakInside="avoid">
                  <Box overflowX="auto">
                    <Table.Root w="full" fontSize="xs" textAlign="left" color="slate.600" bg="white">
                      <Table.Header
                        fontSize="0.625rem"
                        color="slate.500"
                        textTransform="uppercase"
                        bg="slate.50"
                        _print={{ bg: 'transparent', borderBottomWidth: '2px', borderColor: 'slate.800' }}
                      >
                        <Table.Row bg="slate.50" _print={{ bg: 'transparent' }}>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">ID</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">Data</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">Paciente</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">CPF/SUS</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">Nascimento</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" textAlign="center" color="slate.500">Procedimento</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">Profissional</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">Registro</Table.ColumnHeader>
                          <Table.ColumnHeader px="2" py="2" fontWeight="semibold" color="slate.500">Faturamento</Table.ColumnHeader>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {dados.atendimentos && dados.atendimentos.length > 0 ? dados.atendimentos.map((item) => (
                          <Table.Row
                            key={item.id}
                            borderBottomWidth="1px"
                            borderColor="slate.100"
                            _last={{ borderBottomWidth: '0' }}
                            _hover={{ bg: 'slate.50' }}
                            _print={{ _hover: { bg: 'transparent' } }}
                            bg="white"
                          >
                            <Table.Cell px="2" py="2" fontWeight="medium" color="slate.800">{item.id}</Table.Cell>
                            <Table.Cell px="2" py="2" whiteSpace="nowrap">
                              {formatDataBr(item.data_atendimento)}
                            </Table.Cell>
                            <Table.Cell px="2" py="2" fontWeight="medium" color="slate.800" title={item.nome_paciente}>
                              {item.nome_paciente}
                            </Table.Cell>
                            <Table.Cell px="2" py="2" whiteSpace="nowrap">{maskCPF(item.cpf_sus_paciente)}</Table.Cell>
                            <Table.Cell px="2" py="2" whiteSpace="nowrap">
                              {formatDataBr(item.data_nascimento)}
                            </Table.Cell>
                            <Table.Cell px="2" py="2" textAlign="center" title={item.procedimento_realizado || 'Sem procedimento registrado'}>
                              {item.procedimento_realizado || '-'}
                            </Table.Cell>
                            <Table.Cell px="2" py="2" title={item.nome_profissional}>
                              {item.nome_profissional}
                            </Table.Cell>
                            <Table.Cell px="2" py="2" whiteSpace="nowrap">{item.sigla_conselho} {item.registro_conselho}</Table.Cell>
                            <Table.Cell px="2" py="2" whiteSpace="nowrap" fontWeight="semibold">
                              {item.status_faturamento === 'FATURAMENTO_FINALIZADO' ? 'Faturado' : item.status_faturamento === 'FATURAMENTO_PENDENTE' ? 'Em faturamento' : 'Pendente'}
                            </Table.Cell>
                          </Table.Row>
                        )) : (
                          <Table.Row bg="white">
                            <Table.Cell colSpan={9} px="4" py="6" textAlign="center" color="slate.400" fontStyle="italic">
                              Nenhum atendimento encontrado para o período e os filtros selecionados.
                            </Table.Cell>
                          </Table.Row>
                        )}
                      </Table.Body>
                    </Table.Root>
                  </Box>
                </Box>

                {/* ASSINATURA/RODAPÉ */}
                <Flex pt="24" mt="8" direction="column" align="center" justify="center" breakInside="avoid">
                  <Box w="72" borderTopWidth="1px" borderColor="slate.400" mb="2" />
                  <Text fontSize="sm" color="slate.600" textAlign="center" fontWeight="medium">
                    {process.env.NEXT_PUBLIC_APP_NAME || 'ClínicSmart'}
                  </Text>
                  <Text fontSize="xs" color="slate.400" textAlign="center" mt="1">
                    Gerado por {user?.nome}
                  </Text>
                </Flex>
              </Stack>
            </Flex>
          </Box>

          {/* RODAPÉ DO MODAL (Botões de Ação) - Escondido na impressão */}
          <Flex
            px="6"
            py="4"
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            wrap="wrap"
            justify="flex-end"
            flexShrink={0}
            gap="3"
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
              px="5"
              py="2.5"
              h="auto"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              color="white"
              fontWeight="semibold"
              rounded="xl"
              gap="2"
              shadow="sm"
              fontSize="xs"
              cursor="pointer"
            >
              <Icon icon="lucide:printer" width={16} height={16} />
              Imprimir / Salvar PDF
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
