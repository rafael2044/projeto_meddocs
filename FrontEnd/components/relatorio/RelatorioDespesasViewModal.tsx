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
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { RelatorioDespesas } from '@/types/relatorios/relatorios';

const moeda = (valor: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor) || 0);
const dataBr = (valor: string) => valor ? valor.split('-').reverse().join('/') : '—';
const competencia = (valor: string) => valor ? `${valor.slice(5, 7)}/${valor.slice(0, 4)}` : '—';
const nomesAgrupamento = { categoria: 'Categoria', centro_custo: 'Centro de custo', beneficiario: 'Beneficiário', status: 'Situação' };

export function RelatorioDespesasViewModal({ isOpen, onClose, dados }: { isOpen: boolean; onClose: () => void; dados: RelatorioDespesas | null }) {
  const { user } = useAuth();
  const componentRef = useRef<HTMLDivElement>(null);
  const imprimir = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Relatorio_Despesas_${dados?.data_inicio || ''}_${dados?.data_fim || ''}`,
    onBeforePrint: () => { toast.success('Preparando relatório de despesas...'); return Promise.resolve(); },
  });
  if (!isOpen || !dados) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={100}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      p={{ base: '2', sm: '4' }}
      backdropFilter="blur(4px)"
      _print={{ position: 'static', display: 'block', bg: 'white', p: '0' }}
    >
      <Flex
        direction="column"
        maxH="90vh"
        w="full"
        maxW="6xl"
        overflow="hidden"
        rounded="2xl"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        shadow="2xl"
        _print={{ maxH: 'none', maxW: 'none', overflow: 'visible', rounded: 'none', borderWidth: '0', shadow: 'none' }}
      >
        <Flex
          flexShrink={0}
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px="6"
          py="4"
          _print={{ display: 'none' }}
        >
          <Flex align="center" gap="3.5">
            <Flex
              w="11"
              h="11"
              rounded="xl"
              bg={{ base: 'rose.100', _dark: 'rose.900/30' }}
              align="center"
              justify="center"
              color={{ base: 'rose.600', _dark: 'rose.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:receipt-text" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Relatório de despesas
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                Contas a pagar, vencimentos e pagamentos
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            variant="ghost"
            onClick={onClose}
            aria-label="Fechar modal"
            rounded="xl"
            p="2"
            color="slate.400"
            _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' }, color: 'red.500' }}
            cursor="pointer"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <Box
          flex="1"
          overflowY="auto"
          bg="slate.100"
          p={{ base: '4', sm: '8' }}
          _print={{ overflow: 'visible', bg: 'white', p: '0' }}
        >
          <Box
            ref={componentRef}
            mx="auto"
            maxW="5xl"
            bg="white"
            p={{ base: '6', sm: '10' }}
            color="slate.900"
            _print={{ maxW: 'none', p: '0' }}
          >
            <CabecalhoInstituicao />

            <Flex mb="7" align="flex-start" justify="space-between" borderBottomWidth="2px" borderColor="slate.800" pb="5">
              <Box>
                <Heading as="h1" fontSize="2xl" fontWeight="black" textTransform="uppercase">
                  Relatório de despesas
                </Heading>
                <Text mt="2" fontSize="sm" color="slate.600">
                  Vencimentos de {dataBr(dados.data_inicio)} a {dataBr(dados.data_fim)}
                </Text>
                <Text fontSize="xs" color="slate.500">
                  Agrupado por {nomesAgrupamento[dados.agrupamento].toLowerCase()} • atrasos calculados em {dataBr(dados.data_referencia)}
                </Text>
              </Box>
              <Box color="slate.700">
                <Icon icon="lucide:building-2" width={40} height={40} />
              </Box>
            </Flex>

            <Grid
              mb="8"
              templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
              gap="3"
              _print={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
            >
              <Resumo label="Comprometido" valor={moeda(dados.valor_previsto)} icon="lucide:wallet-cards" />
              <Resumo label="Pago nas contas" valor={moeda(dados.valor_pago)} icon="lucide:circle-check" cor="emerald" />
              <Resumo label="Saldo em aberto" valor={moeda(dados.saldo_aberto)} icon="lucide:hourglass" cor="amber" />
              <Resumo label="Saldo vencido" valor={moeda(dados.valor_vencido)} icon="lucide:triangle-alert" cor="rose" detalhe={`${dados.quantidade_vencidas} conta(s)`} />
            </Grid>

            <Box mb="8" rounded="xl" borderWidth="1px" borderColor="blue.200" bg="blue.50" p="4">
              <Text fontSize="0.625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="blue.600">
                Saída de caixa no período
              </Text>
              <Text mt="1" fontSize="2xl" fontWeight="black" color="blue.900">
                {moeda(dados.pagamentos_no_periodo)}
              </Text>
              <Text fontSize="xs" color="blue.700">
                Pagamentos efetivamente realizados entre as datas selecionadas, mesmo que a conta vença em outro período.
              </Text>
            </Box>

            <Box as="section" mb="8" breakInside="avoid">
              <Heading as="h3" mb="3" fontSize="xs" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="slate.500">
                Consolidado por {nomesAgrupamento[dados.agrupamento]}
              </Heading>
              <Box overflow="hidden" rounded="xl" borderWidth="1px" borderColor="slate.200">
                <Table.Root w="full" textAlign="left" fontSize="xs" bg="white" color="slate.900">
                  <Table.Header bg="slate.800">
                    <Table.Row bg="slate.800" borderColor="slate.800">
                      <Th light> {nomesAgrupamento[dados.agrupamento]}</Th>
                      <Th light>Contas</Th>
                      <Th light>Previsto</Th>
                      <Th light>Pago</Th>
                      <Th light>Em aberto</Th>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {dados.grupos.map(grupo => (
                      <Table.Row key={grupo.nome} borderTopWidth="1px" borderColor="slate.200" bg="white">
                        <Td forte>{grupo.nome}</Td>
                        <Td>{grupo.quantidade}</Td>
                        <Td>{moeda(grupo.valor_previsto)}</Td>
                        <Td>{moeda(grupo.valor_pago)}</Td>
                        <Td>{moeda(grupo.saldo_aberto)}</Td>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Box>

            <Box as="section">
              <Heading as="h3" mb="3" fontSize="xs" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="slate.500">
                Contas do período ({dados.total_contas})
              </Heading>
              <Box overflow="hidden" rounded="xl" borderWidth="1px" borderColor="slate.200">
                <Table.Root w="full" textAlign="left" fontSize="0.6875rem" bg="white" color="slate.900">
                  <Table.Header bg="slate.100">
                    <Table.Row bg="slate.100" borderColor="slate.200">
                      <Th>Descrição / Beneficiário</Th>
                      <Th>Classificação</Th>
                      <Th>Competência</Th>
                      <Th>Vencimento</Th>
                      <Th>Previsto</Th>
                      <Th>Pago</Th>
                      <Th>Saldo</Th>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {dados.contas.map(conta => (
                      <Table.Row key={conta.id} breakInside="avoid" borderTopWidth="1px" borderColor="slate.200" bg="white">
                        <Td forte>
                          {conta.descricao}
                          <Text as="span" display="block" fontWeight="normal" color="slate.500">
                            {conta.beneficiario}
                          </Text>
                        </Td>
                        <Td>
                          {conta.categoria}
                          <Text as="span" display="block" color="slate.500">
                            {conta.centro_custo}
                          </Text>
                        </Td>
                        <Td>{competencia(conta.competencia)}</Td>
                        <Td>
                          <Text as="span" fontWeight={conta.atrasada ? 'bold' : undefined} color={conta.atrasada ? 'rose.600' : undefined}>
                            {dataBr(conta.data_vencimento)}
                          </Text>
                          <Text as="span" display="block" fontSize="0.5625rem" color="slate.500">
                            {conta.atrasada ? 'VENCIDA' : conta.status.replaceAll('_', ' ')}
                          </Text>
                        </Td>
                        <Td>{moeda(conta.valor_previsto)}</Td>
                        <Td>{moeda(conta.valor_pago)}</Td>
                        <Td forte>{moeda(conta.saldo_aberto)}</Td>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Box>
            </Box>

            <Text mt="10" borderTopWidth="1px" borderColor="slate.200" pt="4" textAlign="center" fontSize="0.625rem" color="slate.500">
              Emitido por {user?.nome || 'usuário'} em {new Date().toLocaleString('pt-BR')}
            </Text>
          </Box>
        </Box>

        <Flex
          justify="flex-end"
          gap="3"
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px="6"
          py="4"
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
            onClick={() => imprimir()}
            gap="2"
            rounded="xl"
            bg="blue.600"
            px="5"
            py="2.5"
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            color="white"
            shadow="sm"
            _hover={{ bg: 'blue.700' }}
            cursor="pointer"
          >
            <Icon icon="lucide:printer" width={16} height={16} />
            Imprimir / Exportar PDF
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

function Resumo({ label, valor, icon, cor = 'slate', detalhe }: { label: string; valor: string; icon: string; cor?: 'slate' | 'emerald' | 'amber' | 'rose'; detalhe?: string }) {
  const cores = {
    slate: { bg: 'slate.50', color: 'slate.800' },
    emerald: { bg: 'emerald.50', color: 'emerald.800' },
    amber: { bg: 'amber.50', color: 'amber.800' },
    rose: { bg: 'rose.50', color: 'rose.800' },
  };
  return (
    <Box rounded="xl" borderWidth="1px" borderColor="slate.200" p="4" bg={cores[cor].bg} color={cores[cor].color}>
      <Flex mb="2" align="center" gap="2">
        <Icon icon={icon} width={16} height={16} />
        <Text fontSize="0.5625rem" fontWeight="black" textTransform="uppercase" letterSpacing="widest">
          {label}
        </Text>
      </Flex>
      <Text fontSize="lg" fontWeight="black">{valor}</Text>
      {detalhe && <Text fontSize="0.625rem">{detalhe}</Text>}
    </Box>
  );
}

function Th({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <Table.ColumnHeader
      px="3"
      py="2.5"
      fontWeight="bold"
      textTransform="uppercase"
      letterSpacing="wide"
      color={light ? 'white' : 'slate.700'}
      borderColor="slate.200"
    >
      {children}
    </Table.ColumnHeader>
  );
}

function Td({ children, forte = false }: { children: React.ReactNode; forte?: boolean }) {
  return (
    <Table.Cell
      px="3"
      py="2.5"
      verticalAlign="top"
      fontWeight={forte ? 'semibold' : 'normal'}
      color="slate.900"
      borderColor="slate.200"
    >
      {children}
    </Table.Cell>
  );
}
