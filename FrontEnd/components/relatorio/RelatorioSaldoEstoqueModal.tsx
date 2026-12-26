'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useRef, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  IconButton,
  Input,
  Table,
  Text,
} from '@chakra-ui/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import { RelatorioEstoqueResponse } from '@/types/relatorios/relatorios';
import { Icon } from '@iconify/react';

interface RelatorioSaldoEstoqueModalProps {
  isOpen: boolean;
  onClose: () => void;
  dados: RelatorioEstoqueResponse | null;
}

export function RelatorioSaldoEstoqueModal({ isOpen, onClose, dados }: RelatorioSaldoEstoqueModalProps) {
  const [busca, setBusca] = useState('');
  const componentRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Relatorio_Saldo_Estoque_${new Date().getTime()}`,
  });

  if (!isOpen || !dados) return null;

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
  };

  const itensFiltrados = dados.itens.filter(item =>
    item.nome.toLowerCase().includes(busca.toLowerCase())
  );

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
        {/* Cabeçalho - Oculto na Impressão */}
        <Flex
          px="6"
          py="4"
          borderBottomWidth="1px"
          borderColor="slate.200"
          justify="space-between"
          align="center"
          bg="slate.50"
          flexShrink={0}
          _print={{ display: 'none' }}
        >
          <Flex align="center" gap="3.5">
            <Flex
              w="11"
              h="11"
              rounded="xl"
              bg="blue.100"
              align="center"
              justify="center"
              color="blue.600"
              flexShrink={0}
            >
              <Icon icon="lucide:package-open" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="slate.800" lineHeight="tight">
                Relatório de Saldo Patrimonial
              </Heading>
              <Text fontSize="xs" color="slate.500" mt="0.5">
                Conferência de inventário e valor patrimonial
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

        {/* Filtro Rápido - Oculto na Impressão */}
        <Flex
          px="6"
          py="3"
          bg="slate.50"
          borderBottomWidth="1px"
          borderColor="slate.200"
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ sm: 'center' }}
          gap="3"
          _print={{ display: 'none' }}
        >
          <Box position="relative" flex="1" maxW="md">
            <Box
              position="absolute"
              left="3.5"
              top="50%"
              transform="translateY(-50%)"
              color="slate.400"
              pointerEvents="none"
              zIndex="1"
            >
              <Icon icon="lucide:search" width={16} height={16} />
            </Box>
            <Input
              type="text"
              placeholder="Filtrar produtos por nome..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              w="full"
              pl="10"
              pr="3.5"
              py="2"
              h="auto"
              bg="white"
              borderWidth="1px"
              borderColor="slate.200"
              rounded="xl"
              fontSize="sm"
              color="slate.900"
              _placeholder={{ color: 'slate.400' }}
              outline="none"
              _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
            />
          </Box>
          <Text fontSize="xs" fontWeight="semibold" color="slate.500">
            {itensFiltrados.length} {itensFiltrados.length === 1 ? 'item listado' : 'itens listados'}
          </Text>
        </Flex>

        {/* ÁREA DE IMPRESSÃO */}
        <Box flex="1" overflow="auto" bg="white" p="8" _print={{ p: '0' }}>
          <style>{`
            @media print {
              @page { margin: 5mm; size: landscape; }
              body { background: white !important; color: black !important; }
              .no-print { display: none !important; }
            }
          `}</style>

          <Box ref={componentRef} bg="white" w="full">
            <CabecalhoInstituicao />

            {/* Título do Relatório na Impressão */}
            <Box textAlign="center" borderBottomWidth="2px" borderColor="slate.900" pb="4" mb="8">
              <Heading as="h1" fontSize="2xl" fontWeight="bold" textTransform="uppercase" letterSpacing="tighter">
                Relatório de Saldo e Valor Patrimonial
              </Heading>
              <Text fontSize="xs" mt="1" color="slate.600" textTransform="uppercase" fontWeight="medium">
                Documento de Conferência de Inventário - {process.env.NEXT_PUBLIC_APP_NAME || 'ClinicSmart'}
              </Text>
              <Flex justify="center" gap="6" mt="2" fontSize="0.625rem" fontWeight="bold" color="slate.500" textTransform="uppercase">
                <Flex as="span" align="center" gap="1">
                  <Icon icon="lucide:calendar" width={12} height={12} />
                  Gerado em: {new Date(dados.data_geracao).toLocaleString('pt-BR')}
                </Flex>
              </Flex>
            </Box>

            {/* Resumo Financeiro */}
            <Grid templateColumns="repeat(2, 1fr)" gap="4" mb="8">
              <Box p="4" bg="slate.50" borderWidth="1px" borderColor="slate.200" rounded="xl">
                <Text as="span" fontSize="0.625rem" fontWeight="black" color="slate.500" textTransform="uppercase" letterSpacing="widest" display="block" mb="1">
                  Valor Patrimonial Total
                </Text>
                <Text as="b" fontSize="2xl" fontWeight="black" color="slate.900">
                  {formatarMoeda(dados.valor_total_patrimonial)}
                </Text>
              </Box>
              <Box p="4" bg="slate.50" borderWidth="1px" borderColor="slate.200" rounded="xl">
                <Text as="span" fontSize="0.625rem" fontWeight="black" color="slate.500" textTransform="uppercase" letterSpacing="widest" display="block" mb="1">
                  Quantidade de Itens
                </Text>
                <Text as="b" fontSize="2xl" fontWeight="black" color="slate.900">
                  {dados.quantidade_produtos} Produtos
                </Text>
              </Box>
            </Grid>

            {/* Tabela */}
            <Table.Root w="full" textAlign="left" fontSize="0.6875rem" borderCollapse="collapse" borderWidth="1px" borderColor="slate.200" bg="white" color="slate.900">
              <Table.Header>
                <Table.Row bg="slate.100" borderBottomWidth="1px" borderColor="slate.300">
                  <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" color="slate.800">Cód.</Table.ColumnHeader>
                  <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" color="slate.800">Descrição do Produto</Table.ColumnHeader>
                  <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" color="slate.800">Un.</Table.ColumnHeader>
                  <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" textAlign="right" color="blue.700">Saldo</Table.ColumnHeader>
                  <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" borderRightWidth="1px" borderColor="slate.200" textAlign="right" color="slate.800">V. Unitário</Table.ColumnHeader>
                  <Table.ColumnHeader p="3" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" textAlign="right" color="slate.800">Total</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {itensFiltrados.map(item => (
                  <Table.Row key={item.id} borderBottomWidth="1px" borderColor="slate.200" _hover={{ bg: 'slate.50' }} transition="colors 0.15s" bg="white">
                    <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100" color="slate.500" fontWeight="medium">
                      {String(item.id).padStart(5, '0')}
                    </Table.Cell>
                    <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100">
                      <Box fontWeight="bold" textTransform="uppercase">{item.nome}</Box>
                      <Box fontSize="0.5625rem" color="slate.400" fontWeight="medium" textTransform="uppercase">
                        {item.categoria_nome || 'SEM CATEGORIA'} • {item.estoque_padrao_nome || 'SEM ESTOQUE PADRÃO'}
                      </Box>
                    </Table.Cell>
                    <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100" textTransform="uppercase" color="slate.500" fontWeight="bold">
                      {item.unidade_nome}
                    </Table.Cell>
                    <Table.Cell
                      p="3"
                      borderRightWidth="1px"
                      borderColor="slate.100"
                      textAlign="right"
                      fontWeight="black"
                      fontSize="xs"
                      color={item.estoque_atual <= 0 ? 'red.600' : 'slate.900'}
                      bg={item.estoque_atual <= 0 ? 'red.50' : undefined}
                    >
                      {Number(item.estoque_atual).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                    </Table.Cell>
                    <Table.Cell p="3" borderRightWidth="1px" borderColor="slate.100" textAlign="right" color="slate.600">
                      {formatarMoeda(item.valor_unitario)}
                    </Table.Cell>
                    <Table.Cell p="3" textAlign="right" fontWeight="black" color="slate.900" bg="slate.50">
                      {formatarMoeda(item.valor_total_estoque)}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>

            {/* Rodapé de Assinatura na Impressão */}
            <Box mt="16" display="none" _print={{ display: 'block' }}>
              <Flex justify="space-between" gap="12">
                <Box flex="1" textAlign="center">
                  <Box borderTopWidth="1px" borderColor="slate.400" mt="8" mb="1" />
                  <Text fontSize="0.5625rem" textTransform="uppercase" fontWeight="bold" color="slate.500">Responsável pelo Inventário</Text>
                </Box>
                <Box flex="1" textAlign="center">
                  <Box borderTopWidth="1px" borderColor="slate.400" mt="8" mb="1" />
                  <Text fontSize="0.5625rem" textTransform="uppercase" fontWeight="bold" color="slate.500">Data e Visto</Text>
                </Box>
              </Flex>
              <Text fontSize="0.5rem" color="slate.400" mt="12" textAlign="center" fontStyle="italic">
                Documento extraído do Sistema ClinicSmart
              </Text>
            </Box>
          </Box>
        </Box>

        {/* Rodapé de Ações - Oculto na Impressão */}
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
            px="5"
            py="2.5"
            h="auto"
            bg="blue.600"
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            rounded="xl"
            gap="2"
            shadow="sm"
            _hover={{ bg: 'blue.700' }}
            cursor="pointer"
          >
            <Icon icon="lucide:printer" width={16} height={16} /> Imprimir Relatório
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
