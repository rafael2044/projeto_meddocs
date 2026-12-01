'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Stack,
  Table,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { DietaCadastro, DietaCatalogo, dietaService } from '@/services/dietaService';
import { getApiErrorMessage } from '@/utils/apiError';

const limite = 20;

export default function DietasPage() {
  return <ProtectedRoute permission="dieta:gerenciar"><CadastroDietas /></ProtectedRoute>;
}

function CadastroDietas() {
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [dados, setDados] = useState<DietaCatalogo[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [produto, setProduto] = useState<DietaCatalogo | null>(null);
  const [ficha, setFicha] = useState<DietaCadastro>({ tipo: 'ORAL' });
  const [salvando, setSalvando] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (produto && dialogo.current && !dialogo.current.open) {
      dialogo.current.showModal();
    }
  }, [produto]);

  useEffect(() => {
    let ignorar = false;
    setCarregando(true);
    setErro('');
    dietaService.listar((pagina - 1) * limite, limite, busca.trim()).then(resposta => {
      if (ignorar) return;
      setDados(resposta.dados);
      setTotal(resposta.total);
      setTotalPaginas(resposta.total_paginas || 1);
    }).catch(error => {
      if (!ignorar) setErro(getApiErrorMessage(error, 'Não foi possível carregar as dietas.'));
    }).finally(() => {
      if (!ignorar) setCarregando(false);
    });
    return () => { ignorar = true; };
  }, [busca, pagina]);

  const abrir = (item: DietaCatalogo) => {
    setProduto(item);
    setFicha(item.dieta ?? { tipo: 'ORAL' });
  };

  const salvar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!produto || salvando) return;
    setSalvando(true);
    try {
      const atualizado = await dietaService.salvar(produto.produto_id, ficha);
      setDados(atuais => atuais.map(item => item.produto_id === atualizado.produto_id ? atualizado : item));
      setProduto(null);
      toast.success('Ficha de dieta salva.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar a dieta.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      as="section"
      h="calc(100vh - 5rem)"
      minH={0}
      direction="column"
      overflow="hidden"
      color="fg.primary"
    >
      <Flex
        as="header"
        wrap="wrap"
        align="center"
        justify="space-between"
        gap={4}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        p={6}
      >
        <HStack gap={3}>
          <Flex
            rounded="lg"
            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
            p={2}
            color={{ base: 'blue.600', _dark: 'blue.400' }}
            align="center"
            justify="center"
          >
            <Icon icon="lucide:utensils" width={32} height={32} />
          </Flex>
          <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary">
            Dietas
          </Heading>
        </HStack>

        <Box position="relative">
          <Flex
            position="absolute"
            left={3}
            top="50%"
            transform="translateY(-50%)"
            color="fg.muted"
            pointerEvents="none"
            zIndex={1}
          >
            <Icon icon="lucide:search" width={16} height={16} />
          </Flex>
          <Input
            aria-label="Buscar produto da Nutrição"
            placeholder="Buscar produto..."
            pl={9}
            pr={3}
            size="sm"
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.primary"
            value={busca}
            onChange={(event) => {
              setBusca(event.target.value);
              setPagina(1);
            }}
          />
        </Box>
      </Flex>

      {produto && (
        <chakra.dialog
          ref={dialogo}
          aria-labelledby="dieta-dialogo-titulo"
          onCancel={(event) => {
            event.preventDefault();
            if (!salvando) setProduto(null);
          }}
          m="auto"
          w="91.6667%"
          maxW="lg"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          color="fg.primary"
          shadow="xl"
          p={0}
          css={{ '&::backdrop': { backgroundColor: 'rgba(2, 6, 23, 0.6)' } }}
        >
          <chakra.form onSubmit={salvar} p={6}>
            <Stack gap={5}>
              <Stack gap={1}>
                <Heading as="h2" id="dieta-dialogo-titulo" fontSize="lg" fontWeight="bold" color="fg.primary">
                  {produto.dieta ? 'Editar ficha da dieta' : 'Completar cadastro da dieta'}
                </Heading>
                <Text fontSize="sm" color="fg.muted">
                  {produto.nome} · {produto.unidade_dispensacao}
                </Text>
              </Stack>

              <Flex wrap="wrap" align="flex-end" gap={4}>
                <Box as="label" display="grid" gap={1}>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    Tipo de dieta
                  </Text>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: "ORAL", label: "Oral" }, { value: "ENTERAL", label: "Enteral" }] });
                    return (
                      <Select.Root collection={_col1} value={String((ficha.tipo) ?? '') !== '' ? [String(ficha.tipo)] : []} onValueChange={(details) => setFicha({ ...ficha, tipo: (details.value[0] ?? '') as DietaCadastro['tipo'] })} disabled={salvando} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                            <Select.ValueText placeholder='Selecione...' truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col1.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                  <Select.ItemText>{item.label}</Select.ItemText>
                                  <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                </Select.Item>
                              ))}
                            </Select.Content>
                          </Select.Positioner>
                        </Portal>
                      </Select.Root>
                    );
                  })()}
                </Box>
              </Flex>

              <HStack gap={2}>
                <Button
                  type="submit"
                  disabled={salvando}
                  colorPalette="blue"
                  size="sm"
                  rounded="xl"
                  fontWeight="bold"
                >
                  {salvando ? 'Salvando...' : 'Salvar'}
                </Button>
                <Button
                  type="button"
                  disabled={salvando}
                  variant="outline"
                  size="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.primary"
                  onClick={() => setProduto(null)}
                >
                  Cancelar
                </Button>
              </HStack>
            </Stack>
          </chakra.form>
        </chakra.dialog>
      )}

      <Box minH={0} flex="1" overflow="auto" p={{ base: 4, sm: 6 }}>
        {carregando ? (
          <TableSkeleton cols={5} />
        ) : erro ? (
          <Text role="alert" color="red.600">
            {erro}
          </Text>
        ) : dados.length === 0 ? (
          <EmptyState title="Nenhum produto da Nutrição encontrado" />
        ) : (
          <Box overflowX="auto" rounded="2xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface">
            <Table.Root size="sm" variant="line">
              <Table.Header bg={{ base: 'slate.50', _dark: 'slate.900' }}>
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  <Table.ColumnHeader p={3}>Produto</Table.ColumnHeader>
                  <Table.ColumnHeader p={3}>Unidade</Table.ColumnHeader>
                  <Table.ColumnHeader p={3}>Tipo</Table.ColumnHeader>
                  <Table.ColumnHeader p={3}>Cadastro</Table.ColumnHeader>
                  <Table.ColumnHeader p={3}>Ação</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {dados.map((item) => (
                  <Table.Row
                    key={item.produto_id}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    _hover={{ bg: { base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                  >
                    <Table.Cell p={3} fontWeight="semibold">{item.nome}</Table.Cell>
                    <Table.Cell p={3}>{item.unidade_dispensacao || '—'}</Table.Cell>
                    <Table.Cell p={3}>{item.dieta?.tipo === 'ORAL' ? 'Oral' : item.dieta ? 'Enteral' : '—'}</Table.Cell>
                    <Table.Cell p={3}>{!item.ativo ? 'Produto inativo' : item.dieta ? 'Completo' : 'Pendente'}</Table.Cell>
                    <Table.Cell p={3}>
                      <Button
                        type="button"
                        variant="plain"
                        size="sm"
                        p={0}
                        h="auto"
                        disabled={salvando}
                        onClick={() => abrir(item)}
                        fontWeight="bold"
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                      >
                        {item.dieta ? 'Editar ficha' : 'Completar cadastro'}
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
            <Box borderTopWidth="1px" borderColor="border.subtle" p={3}>
              <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} totalRegistros={total} onPageChange={setPagina} />
            </Box>
          </Box>
        )}
      </Box>
    </Flex>
  );
}
