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
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { faturamentoService } from '@/services/faturamentoService';
import { Procedimento } from '@/types/assistencial/procedimento';
import { getApiErrorMessage } from '@/utils/apiError';

const moeda = (valor: number) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const csvSeguro = (valor: string | number | boolean) => {
  let texto = String(valor ?? '');
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
};

export default function ValoresProcedimentosPage() {
  const [itens, setItens] = useState<Procedimento[]>([]);
  const [valores, setValores] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [buscaInput, setBuscaInput] = useState('');
  const [busca, setBusca] = useState('');
  const [salvando, setSalvando] = useState<number | null>(null);
  const [exportando, setExportando] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [total, setTotal] = useState(0);
  const limite = 25;

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const resposta = await faturamentoService.procedimentos(pagina, limite, busca);
      setItens(resposta.dados);
      setTotal(resposta.total);
      setTotalPaginas(resposta.total_paginas);
      setValores((v) => ({
        ...v,
        ...Object.fromEntries(resposta.dados.map((item) => [item.id, String(Number(item.valor).toFixed(2))])),
      }));
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os procedimentos.'));
    } finally {
      setLoading(false);
    }
  }, [pagina, busca]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const pesquisar = (event: FormEvent) => {
    event.preventDefault();
    setPagina(1);
    setBusca(buscaInput.trim());
  };

  const salvar = async (item: Procedimento) => {
    setSalvando(item.id);
    try {
      const atualizado = await faturamentoService.atualizarValor(item.id, Number(valores[item.id] || 0));
      setItens((lista) => lista.map((p) => (p.id === item.id ? atualizado : p)));
      setValores((v) => ({ ...v, [item.id]: String(Number(atualizado.valor).toFixed(2)) }));
      toast.success(`Valor de ${item.nome} atualizado.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível atualizar o valor.'));
    } finally {
      setSalvando(null);
    }
  };

  const exportar = async () => {
    setExportando(true);
    try {
      const primeira = await faturamentoService.procedimentos(1, 5000, busca);
      const dados = [...primeira.dados];
      for (let atual = 2; atual <= primeira.total_paginas; atual += 1) {
        dados.push(...(await faturamentoService.procedimentos(atual, 5000, busca)).dados);
      }
      const linhas = [
        ['Código', 'Procedimento', 'Descrição', 'Status', 'Valor (R$)'].map(csvSeguro).join(';'),
        ...dados.map((item) =>
          [
            item.codigo,
            item.nome,
            item.descricao || '',
            item.ativo ? 'Ativo' : 'Inativo',
            Number(item.valor).toFixed(2).replace('.', ','),
          ]
            .map(csvSeguro)
            .join(';'),
        ),
      ];
      const blob = new Blob([`\uFEFF${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `procedimentos-faturamento-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`${dados.length} procedimento(s) exportado(s).`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível exportar os procedimentos.'));
    } finally {
      setExportando(false);
    }
  };

  return (
    <ProtectedRoute permission="faturamento:pagina">
      <Flex h="calc(100vh - 5.5rem)" minH={0} direction="column" gap={4} color="fg.primary">
        <Flex
          as="header"
          flexShrink={0}
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ lg: 'center' }}
          gap={4}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.50', _dark: 'blue.950' }}
              borderWidth="1px"
              borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:badge-dollar-sign" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Valores de procedimentos
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Tabela utilizada como sugestão no faturamento
              </Text>
            </Box>
          </HStack>

          <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'center' }} gap={2.5}>
            <chakra.form onSubmit={pesquisar} position="relative" w={{ base: 'full', sm: '72' }}>
              <Box
                position="absolute"
                left={3.5}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                pointerEvents="none"
                zIndex={1}
              >
                <Icon icon="lucide:search" width={16} height={16} />
              </Box>
              <Input
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                placeholder="Buscar procedimento"
                w="full"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                py={2.5}
                pl={10}
                pr={4}
                fontSize="sm"
                fontWeight="medium"
                _focus={{ bg: 'bg.surface', borderColor: 'blue.500' }}
              />
            </chakra.form>

            <Button
              type="button"
              disabled={exportando || total === 0}
              onClick={() => void exportar()}
              variant="subtle"
              colorPalette="emerald"
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
              px={4}
              py={2.5}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              gap={2}
            >
              <Icon icon="lucide:file-spreadsheet" width={16} height={16} />
              {exportando ? 'Exportando...' : 'Exportar CSV'}
            </Button>
          </Flex>
        </Flex>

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
              <TableSkeleton rows={8} cols={4} />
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
                title="Nenhum procedimento encontrado"
                description="Tente ajustar os termos da busca."
                icon={<Icon icon="lucide:badge-dollar-sign" width={28} height={28} />}
              />
            ) : (
              <Table.Root size="sm" minW="700px">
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
                      Código
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Procedimento
                    </Table.ColumnHeader>
                    <Table.ColumnHeader w="56" px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Valor padrão
                    </Table.ColumnHeader>
                    <Table.ColumnHeader w="32" px={5} py={3.5} textAlign="right" fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {itens.map((item) => (
                    <Table.Row
                      key={item.id}
                      transition="background 0.15s"
                      _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}
                    >
                      <Table.Cell
                        px={5}
                        py={3.5}
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.muted"
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        {item.codigo}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                          {item.nome}
                        </Text>
                        {item.descricao && (
                          <Text fontSize="xs" color="fg.muted" mt={0.5}>
                            {item.descricao}
                          </Text>
                        )}
                        {!item.ativo && (
                          <Badge
                            mt={1}
                            colorPalette="red"
                            variant="subtle"
                            rounded="full"
                            px={2}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="semibold"
                            borderWidth="1px"
                            borderColor={{ base: 'red.200', _dark: 'red.800' }}
                          >
                            Inativo
                          </Badge>
                        )}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Flex
                          align="center"
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.subtle"
                          px={3}
                          transition="all 0.15s"
                          _focusWithin={{
                            bg: 'bg.surface',
                            borderColor: 'blue.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        >
                          <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.muted">
                            R$
                          </Text>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={valores[item.id] ?? moeda(Number(item.valor))}
                            onChange={(e) => setValores((v) => ({ ...v, [item.id]: e.target.value }))}
                            border="none"
                            bg="transparent"
                            px={2}
                            py={2}
                            textAlign="right"
                            fontSize="sm"
                            fontWeight="bold"
                            color="fg.primary"
                            fontVariantNumeric="tabular-nums"
                            _focus={{ boxShadow: 'none', outline: 'none' }}
                          />
                        </Flex>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} textAlign="right" borderColor="border.subtle">
                        <Button
                          type="button"
                          size="xs"
                          disabled={salvando === item.id}
                          onClick={() => void salvar(item)}
                          colorPalette="blue"
                          rounded="xl"
                          px={4}
                          py={2}
                          h="auto"
                          fontSize="xs"
                          fontWeight="semibold"
                          shadow="xs"
                        >
                          {salvando === item.id ? 'Salvando...' : 'Salvar'}
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ))}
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
      </Flex>
    </ProtectedRoute>
  );
}
