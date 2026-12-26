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
  Text,
} from '@chakra-ui/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Icon } from '@iconify/react';

interface RelatorioFinanceiroViewModalProps {
    isOpen: boolean;
    onClose: () => void;
    dados: {
        data_inicio: string;
        data_fim: string;
        total_avulsas: number;
        total_pacotes: number;
        total_geral: number;
    } | null;
    periodo: { inicio: string, fim: string };
    filtroAplicado?: string;
}

export function RelatorioFinanceiroViewModal({ isOpen, onClose, dados, periodo, filtroAplicado }: RelatorioFinanceiroViewModalProps) {
    const { user } = useAuth();
    const componentRef = useRef<HTMLDivElement>(null);

    // Verifica se é um relatório filtrado (para mudar a nomenclatura do pacote)
    const isRelatorioFiltrado = filtroAplicado && filtroAplicado !== 'Geral (Todos)';

    const formatarMoeda = (valor: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
    };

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
        documentTitle: `Relatorio_Financeiro_${periodo?.inicio ?? ''}_a_${periodo?.fim ?? ''}`,
        onBeforePrint: () => {
            toast.success('Preparando relatório financeiro...', { duration: 2000, id: 'pdf-toast' });
            return Promise.resolve();
        },
        onAfterPrint: () => {
            toast.success('Relatório pronto para impressão!', { id: 'pdf-toast' });
        }
    });

    if (!isOpen || !dados) return null;

    // Prioriza as datas retornadas pelo banco, com fallback para as props do frontend
    const dataInicioExibicao = dados.data_inicio || periodo.inicio;
    const dataFimExibicao = dados.data_fim || periodo.fim;

    return (
        <>
            <style>{`
                @media print {
                    @page {
                        margin: 0 !important;
                        size: portrait;
                    }
                    body {
                        margin: 15mm 15mm 15mm 15mm !important;
                        background: white !important;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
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
                    {/* Header do Sistema */}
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
                                <Icon icon="lucide:trending-up" width={20} height={20} />
                            </Flex>
                            <Box>
                                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                                    Visualização do Balanço Financeiro
                                </Heading>
                                <Text fontSize="xs" color="fg.muted" mt="0.5">
                                    Período: {formatDataBr(dataInicioExibicao)} até {formatDataBr(dataFimExibicao)}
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

                    {/* Corpo do Relatório */}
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

                                {/* Cabeçalho do Documento Empresarial */}
                                <Flex justify="space-between" align="flex-start" borderBottomWidth="2px" borderColor="slate.800" pb="6" mb="8" breakInside="avoid">
                                    <Box>
                                        <Heading as="h1" fontSize="2xl" fontWeight="black" color="slate.900" textTransform="uppercase" letterSpacing="tight">
                                            Balanço Financeiro Consolidado
                                        </Heading>
                                        <Stack mt="3" fontSize="sm" color="slate.600" gap="1">
                                            <Text>
                                                Período: <Text as="span" fontWeight="bold" color="slate.800">{formatDataBr(dataInicioExibicao)}</Text> a <Text as="span" fontWeight="bold" color="slate.800">{formatDataBr(dataFimExibicao)}</Text>
                                            </Text>
                                            <Text>
                                                Filtro Aplicado: <Text as="span" fontWeight="bold" color="slate.800">{filtroAplicado || 'Geral (Todos)'}</Text>
                                            </Text>
                                        </Stack>
                                    </Box>
                                    <Box textAlign="right">
                                        <Flex display="inline-flex" align="center" justify="center" p="3" bg="slate.50" rounded="xl" mb="2" color="slate.800">
                                            <Icon icon="lucide:building-2" width={32} height={32} />
                                        </Flex>
                                        <Text fontSize="xs" fontWeight="semibold" color="slate.500" textTransform="uppercase" letterSpacing="widest">
                                            {process.env.NEXT_PUBLIC_APP_NAME || 'ClinicSmart'}
                                        </Text>
                                    </Box>
                                </Flex>

                                {/* Resumo/Cards (Estilo Balancete) */}
                                <Box mb="10" breakInside="avoid">
                                    <Heading as="h3" fontSize="sm" fontWeight="bold" color="slate.700" textTransform="uppercase" letterSpacing="wider" mb="4" borderBottomWidth="1px" borderColor="slate.200" pb="2">
                                        Discriminação de Receitas
                                    </Heading>

                                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap="4" _print={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                                        {/* Item 1: Avulsas */}
                                        <Flex p="5" rounded="lg" borderWidth="1px" borderColor="slate.200" bg="slate.50" direction="column" justify="space-between">
                                            <Flex align="center" color="slate.500" mb="3">
                                                <Box p="2" bg="white" rounded="md" shadow="sm" mr="3" color="slate.600">
                                                    <Icon icon="lucide:dollar-sign" width={20} height={20} />
                                                </Box>
                                                <Text fontSize="sm" fontWeight="bold" textTransform="uppercase" letterSpacing="wider">
                                                    Consultas Avulsas
                                                </Text>
                                            </Flex>
                                            <Box>
                                                <Text fontSize="xs" color="slate.400" mb="1">Consultas finalizadas no período</Text>
                                                <Heading as="h3" fontSize="2xl" fontWeight="bold" color="slate.800">
                                                    {formatarMoeda(dados.total_avulsas)}
                                                </Heading>
                                            </Box>
                                        </Flex>

                                        {/* Item 2: Pacotes (Dinâmico conforme filtro) */}
                                        <Flex p="5" rounded="lg" borderWidth="1px" borderColor="slate.200" bg="slate.50" direction="column" justify="space-between">
                                            <Flex align="center" color="slate.500" mb="3">
                                                <Box p="2" bg="white" rounded="md" shadow="sm" mr="3" color="slate.600">
                                                    {isRelatorioFiltrado ? <Icon icon="lucide:pie-chart" width={20} height={20} /> : <Icon icon="lucide:package" width={20} height={20} />}
                                                </Box>
                                                <Text fontSize="sm" fontWeight="bold" textTransform="uppercase" letterSpacing="wider">
                                                    Sessões de Pacotes
                                                </Text>
                                            </Flex>
                                            <Box>
                                                <Text fontSize="xs" color="slate.400" mb="1">
                                                    Receita proporcional das sessões finalizadas no período
                                                </Text>
                                                <Heading as="h3" fontSize="2xl" fontWeight="bold" color="slate.800">
                                                    {formatarMoeda(dados.total_pacotes)}
                                                </Heading>
                                            </Box>
                                        </Flex>
                                    </Grid>
                                </Box>

                                {/* Destaque de Receita Total */}
                                <Box breakInside="avoid">
                                    <Flex bg="blue.600" rounded="xl" p="6" align="center" justify="space-between" shadow="sm" _print={{ bg: 'blue.600', color: 'white' }}>
                                        <Box>
                                            <Text color="blue.200" fontSize="sm" fontWeight="bold" textTransform="uppercase" letterSpacing="widest" mb="1" _print={{ color: 'blue.100' }}>
                                                Receita Gerada no Período
                                            </Text>
                                            <Text color="blue.100" fontSize="xs" _print={{ color: 'blue.100' }}>
                                                Valores dos atendimentos finalizados; não representa confirmação de recebimento.
                                            </Text>
                                        </Box>
                                        <Heading as="h2" fontSize={{ base: '3xl', sm: '4xl' }} fontWeight="black" color="white">
                                            {formatarMoeda(dados.total_geral)}
                                        </Heading>
                                    </Flex>
                                </Box>

                                {/* Assinaturas / Rodapé */}
                                <Flex pt="32" mt="12" direction="column" align="center" justify="center" breakInside="avoid">
                                    <Box w="80" borderTopWidth="2px" borderColor="slate.400" mb="3" />
                                    <Text fontSize="sm" fontWeight="bold" color="slate.800" textTransform="uppercase" letterSpacing="wide">
                                        Visto da Administração
                                    </Text>
                                    <Text fontSize="xs" color="slate.500" mt="1">
                                        Documento emitido por {user?.nome} em {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}
                                    </Text>
                                </Flex>
                            </Box>
                        </Flex>
                    </Box>

                    {/* Footer do Sistema com Botão de Ação */}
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
                            Imprimir / Exportar PDF
                        </Button>
                    </Flex>
                </Flex>
            </Flex>
        </>
    );
}
