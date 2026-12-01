'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  Spinner,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { DietaFormModal } from '@/components/nutricao/DietaFormModal';
import { DietaCatalogo, dietaService } from '@/services/dietaService';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 20;

export default function DietasPage() {
  return (
    <ProtectedRoute permission="dieta:gerenciar">
      <CadastroDietas />
    </ProtectedRoute>
  );
}

function CadastroDietas() {
  const [buscaInput, setBuscaInput] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [dados, setDados] = useState<DietaCatalogo[]>([]);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [produtoEditando, setProdutoEditando] = useState<DietaCatalogo | null>(null);

  const temFiltrosAtivos = Boolean(buscaInput || buscaAplicada);

  const carregarDietas = useCallback(async (pagina: number, termo: string) => {
    setLoading(true);
    setErro('');
    try {
      const resposta = await dietaService.listar((pagina - 1) * LIMITE, LIMITE, termo.trim());
      setDados(resposta.dados);
      const ultimaPagina = Math.max(1, resposta.total_paginas || 1);
      setTotalPaginas(ultimaPagina);
      setTotalRegistros(resposta.total);
      if (pagina > ultimaPagina) {
        setPaginaAtual(ultimaPagina);
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as dietas.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregarDietas(paginaAtual, buscaAplicada);
  }, [paginaAtual, buscaAplicada, carregarDietas]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBuscaAplicada(buscaInput);
  };

  const limparFiltros = () => {
    setBuscaInput('');
    setBuscaAplicada('');
    setPaginaAtual(1);
  };

  return (
    <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
      {/* CABEÇALHO MINIMALISTA */}
      <Flex
        direction={{ base: 'column', sm: 'row' }}
        align={{ base: 'stretch', sm: 'center' }}
        justify="space-between"
        gap={3}
        flexShrink={0}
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
            <Icon icon="lucide:utensils" width={20} height={20} />
          </Flex>
          <Box>
            <Flex align="center" gap={2.5} wrap="wrap">
              <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                Dietas
              </Heading>
              {!loading && !erro && (
                <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                  {totalRegistros} {totalRegistros === 1 ? 'produto' : 'produtos'}
                </Badge>
              )}
            </Flex>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              Catálogo de produtos nutricionais e classificação de via de dieta
            </Text>
          </Box>
        </Flex>

        <Flex wrap="wrap" align="center" gap={2} justify="flex-end">
          <IconButton
            type="button"
            aria-label="Atualizar lista"
            title="Atualizar lista"
            variant="outline"
            size="sm"
            h="36px"
            w="36px"
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            cursor="pointer"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            onClick={() => void carregarDietas(paginaAtual, buscaAplicada)}
            disabled={loading}
          >
            {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
          </IconButton>
        </Flex>
      </Flex>

      {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
      <Flex
        flex="1"
        direction="column"
        minH={0}
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xs"
        overflow="hidden"
      >
        <Flex
          as="form"
          onSubmit={handleBusca}
          px={4}
          py={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="center"
          gap={2}
          flexShrink={0}
        >
          <Box position="relative" flex="1" maxW="md">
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
              type="text"
              aria-label="Buscar produto da Nutrição"
              placeholder="Buscar produto..."
              value={buscaInput}
              onChange={(e) => setBuscaInput(e.target.value)}
              pl={9}
              pr={3.5}
              h="38px"
              fontSize="xs"
              rounded="xl"
              bg="bg.subtle"
              borderColor="border.subtle"
              _focus={{
                bg: 'bg.surface',
                borderColor: 'brand.500',
                boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
              }}
            />
          </Box>
          <Button
            type="submit"
            size="sm"
            h="38px"
            px={4}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            variant="subtle"
            colorPalette="brand"
            cursor="pointer"
          >
            <Icon icon="lucide:search" width={14} height={14} />
            Buscar
          </Button>
          {temFiltrosAtivos && (
            <IconButton
              type="button"
              aria-label="Limpar Filtros"
              title="Limpar Filtros"
              onClick={limparFiltros}
              variant="outline"
              size="sm"
              h="38px"
              w="38px"
              rounded="xl"
              borderColor="border.subtle"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Icon icon="lucide:filter-x" width={15} height={15} />
            </IconButton>
          )}
        </Flex>

        <Box flex="1" overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={4}>
              <TableSkeleton rows={8} cols={5} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Flex w={12} h={12} rounded="2xl" bg={{ base: 'rose.50', _dark: 'rose.950/40' }} color="rose.500" align="center" justify="center" mb={3}>
                <Icon icon="lucide:alert-triangle" width={24} height={24} />
              </Flex>
              <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                {erro}
              </Text>
              <Button
                type="button"
                onClick={() => void carregarDietas(paginaAtual, buscaAplicada)}
                mt={3}
                size="sm"
                h="36px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                variant="subtle"
                colorPalette="brand"
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : dados.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Nenhum produto da Nutrição encontrado"
                description="Não há produtos nutricionais para os filtros selecionados."
                icon={<Icon icon="lucide:utensils" width={24} height={24} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" interactive stickyHeader>
              <Table.Header>
                <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                  <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Produto
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Unidade
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                    Tipo
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={36}>
                    Cadastro
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={36}>
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {dados.map((item) => (
                  <Table.Row key={item.produto_id} _hover={{ bg: 'bg.subtle' }} transition="background 0.15s">
                    <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.primary">
                      {item.nome}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
                      {item.unidade_dispensacao || '—'}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                      {item.dieta ? (
                        <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                          {item.dieta.tipo === 'ORAL' ? 'Oral' : 'Enteral'}
                        </Badge>
                      ) : (
                        <Text fontSize="xs" color="fg.muted">—</Text>
                      )}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                      <Badge
                        colorPalette={!item.ativo ? 'gray' : item.dieta ? 'emerald' : 'amber'}
                        variant="subtle"
                        rounded="full"
                        px={2.5}
                        py={0.5}
                        fontSize="2xs"
                        fontWeight="semibold"
                      >
                        {!item.ativo ? 'Produto inativo' : item.dieta ? 'Completo' : 'Pendente'}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                      <Button
                        type="button"
                        variant="subtle"
                        colorPalette="brand"
                        size="xs"
                        rounded="lg"
                        px={2.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        cursor="pointer"
                        onClick={() => {
                          setProdutoEditando(item);
                          setIsModalOpen(true);
                        }}
                      >
                        <Icon icon={item.dieta ? 'lucide:pencil' : 'lucide:plus-circle'} width={13} height={13} />
                        {item.dieta ? 'Editar ficha' : 'Completar'}
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {!loading && !erro && (
          <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0} mt="auto">
            <Pagination
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              totalRegistros={totalRegistros}
              onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
            />
          </Box>
        )}
      </Flex>

      <DietaFormModal
        isOpen={isModalOpen}
        produto={produtoEditando}
        onClose={() => {
          setIsModalOpen(false);
          setProdutoEditando(null);
        }}
        onSuccess={(atualizado) => {
          setDados((atuais) => atuais.map((item) => (item.produto_id === atualizado.produto_id ? atualizado : item)));
        }}
      />
    </Flex>
  );
}
