'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  Input,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { FaturarAtendimentoModal } from '@/components/faturamento/FaturarAtendimentoModal';
import { faturamentoService, SituacaoFaturamento } from '@/services/faturamentoService';
import { FaturamentoPendente } from '@/types/financeiro/faturamento';
import { getApiErrorMessage } from '@/utils/apiError';

export default function FaturamentoPage() {
  const [itens, setItens] = useState<FaturamentoPendente[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [buscaInput, setBuscaInput] = useState('');
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<SituacaoFaturamento>('PENDENTE');
  const [selecionado, setSelecionado] = useState<number | null>(null);
  const [abrindo, setAbrindo] = useState<number | null>(null);
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const resposta = await faturamentoService.fichas(pagina, 25, busca, situacao);
      setItens(resposta.dados);
      setTotal(resposta.total);
      setTotalPaginas(resposta.total_paginas);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as fichas de faturamento.'));
    } finally {
      setLoading(false);
    }
  }, [pagina, busca, situacao]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const pesquisar = (event: FormEvent) => {
    event.preventDefault();
    setPagina(1);
    setBusca(buscaInput.trim());
  };

  const alterarSituacao = (valor: SituacaoFaturamento) => {
    setPagina(1);
    setSituacao(valor);
  };

  const abrirFicha = async (item: FaturamentoPendente) => {
    if (item.status === 'FATURAMENTO_FINALIZADO') {
      setSelecionado(item.id);
      return;
    }
    setAbrindo(item.id);
    setErro('');
    try {
      if (item.status === 'ATENDIMENTO_FINALIZADO') await faturamentoService.iniciar(item.id);
      setSelecionado(item.id);
      await carregar();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível iniciar o faturamento desta ficha.'));
    } finally {
      setAbrindo(null);
    }
  };

  const vazio =
    situacao === 'PENDENTE'
      ? 'Nenhuma ficha aguardando faturamento'
      : situacao === 'FATURADA'
        ? 'Nenhuma ficha faturada encontrada'
        : 'Nenhuma ficha encontrada';

  const opcoes: { valor: SituacaoFaturamento; rotulo: string; icone: string }[] = [
    { valor: 'PENDENTE', rotulo: 'Pendentes', icone: 'lucide:clock-3' },
    { valor: 'FATURADA', rotulo: 'Faturadas', icone: 'lucide:circle-check-big' },
    { valor: 'TODAS', rotulo: 'Todas as fichas', icone: 'lucide:files' },
  ];

  return (
    <ProtectedRoute permission="faturamento:pagina">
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
              <Icon icon="lucide:clipboard-check" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Faturamento de Atendimentos
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Conferência e histórico das fichas clínicas
              </Text>
            </Box>
          </Flex>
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
          <Flex direction={{ base: 'column', md: 'row' }} justify="space-between" align={{ base: 'stretch', md: 'center' }} gap={3}>
            <Flex display="inline-flex" wrap="wrap" gap={1} rounded="xl" bg="bg.subtle" p={1}>
              {opcoes.map((opcao) => {
                const ativo = situacao === opcao.valor;
                return (
                  <chakra.button
                    key={opcao.valor}
                    type="button"
                    onClick={() => alterarSituacao(opcao.valor)}
                    display="flex"
                    alignItems="center"
                    gap={1.5}
                    rounded="lg"
                    px={3}
                    py={1.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={ativo ? 'bg.surface' : 'transparent'}
                    color={ativo ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.secondary'}
                    shadow={ativo ? 'xs' : 'none'}
                    _hover={ativo ? undefined : { color: 'fg.primary' }}
                  >
                    <Icon icon={opcao.icone} width={14} height={14} />
                    {opcao.rotulo}
                  </chakra.button>
                );
              })}
            </Flex>

            <chakra.form onSubmit={pesquisar} position="relative" w={{ base: 'full', md: '72' }}>
              <Box
                position="absolute"
                left={3.5}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                pointerEvents="none"
                zIndex={1}
                display="flex"
              >
                <Icon icon="lucide:search" width={15} height={15} />
              </Box>
              <Input
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                placeholder="Paciente ou nº da ficha"
                w="full"
                h="38px"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                pl={9}
                pr={4}
                fontSize="xs"
                _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
              />
            </chakra.form>
          </Flex>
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
          <Box as="main" flex="1" overflow="auto">
            {loading ? (
              <TableSkeleton rows={8} cols={7} />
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
            ) : itens.length === 0 ? (
              <EmptyState
                title={vazio}
                description="Tente alterar os filtros ou a pesquisa."
                icon={<Icon icon="lucide:inbox" width={28} height={28} />}
              />
            ) : (
              <Table.Root size="sm" minW="950px">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Ficha
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Profissional
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Conclusão clínica
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Situação
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} textAlign="right" fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Valor faturado
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} textAlign="right" fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {itens.map((item) => {
                    const faturada = item.status === 'FATURAMENTO_FINALIZADO';
                    const emFaturamento = item.status === 'FATURAMENTO_PENDENTE';
                    const badgePalette = faturada ? 'emerald' : emFaturamento ? 'blue' : 'amber';
                    return (
                      <Table.Row
                        key={item.id}
                        transition="background 0.15s"
                        _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}
                      >
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          fontWeight="bold"
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          #{item.num_ficha}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="sm" fontWeight="semibold" color="fg.primary" borderColor="border.subtle">
                          {item.paciente_nome}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" borderColor="border.subtle">
                          {item.profissional_nome}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          color="fg.secondary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {item.data_termino ? new Date(item.data_termino).toLocaleString('pt-BR') : '—'}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Badge
                            colorPalette={badgePalette}
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="semibold"
                            borderWidth="1px"
                            borderColor={{
                              base: `${badgePalette}.200`,
                              _dark: `${badgePalette}.800`,
                            }}
                          >
                            {faturada ? 'Faturada' : emFaturamento ? 'Em faturamento' : 'Aguardando faturamento'}
                          </Badge>
                          {faturada && item.fechado_em && (
                            <Text mt={1} fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                              {new Date(item.fechado_em).toLocaleString('pt-BR')}
                            </Text>
                          )}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          textAlign="right"
                          fontSize="sm"
                          fontWeight="bold"
                          color="fg.primary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {faturada
                            ? Number(item.valor_total || 0).toLocaleString('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              })
                            : '—'}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right" borderColor="border.subtle">
                          <Button
                            type="button"
                            size="xs"
                            disabled={abrindo === item.id}
                            onClick={() => void abrirFicha(item)}
                            rounded="xl"
                            px={4}
                            py={2}
                            h="auto"
                            fontSize="xs"
                            fontWeight="semibold"
                            colorPalette={faturada ? 'slate' : 'blue'}
                            shadow="xs"
                          >
                            {faturada
                              ? 'Visualizar'
                              : abrindo === item.id
                                ? 'Iniciando...'
                                : emFaturamento
                                  ? 'Continuar faturamento'
                                  : 'Faturar atendimento'}
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && total > 0 && (
            <Box
              as="footer"
              flexShrink={0}
              mt="auto"
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              px={5}
              py={3.5}
            >
              <Pagination
                paginaAtual={pagina}
                totalPaginas={totalPaginas}
                totalRegistros={total}
                onPageChange={setPagina}
              />
            </Box>
          )}
        </Flex>

        {selecionado && (
          <FaturarAtendimentoModal
            atendimentoId={selecionado}
            onClose={() => setSelecionado(null)}
            onFinalizado={() => {
              setSelecionado(null);
              void carregar();
            }}
          />
        )}
      </Flex>
    </ProtectedRoute>
  );
}
