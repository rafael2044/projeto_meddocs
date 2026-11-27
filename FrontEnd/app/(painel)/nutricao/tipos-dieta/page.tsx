'use client';

import { useEffect, useState } from 'react';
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
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { dietaService, TipoDietaMedica } from '@/services/dietaService';
import { getApiErrorMessage } from '@/utils/apiError';

const limite = 20;
const fichaNova = { id: 0, nome: '', ativo: true };

export default function TiposDietaPage() {
  return <ProtectedRoute permission="dieta:gerenciar"><TiposDieta /></ProtectedRoute>;
}

function TiposDieta() {
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [tipos, setTipos] = useState<TipoDietaMedica[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [ficha, setFicha] = useState<TipoDietaMedica | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [revisao, setRevisao] = useState(0);

  useEffect(() => {
    let ignorar = false;
    setCarregando(true);
    setErro('');
    dietaService.listarTipos((pagina - 1) * limite, limite, busca.trim(), true).then(resposta => {
      if (ignorar) return;
      setTipos(resposta.dados);
      setTotal(resposta.total);
      setTotalPaginas(resposta.total_paginas || 1);
      if (pagina > (resposta.total_paginas || 1)) setPagina(resposta.total_paginas || 1);
    }).catch(error => {
      if (!ignorar) setErro(getApiErrorMessage(error, 'Não foi possível carregar os tipos de dieta.'));
    }).finally(() => {
      if (!ignorar) setCarregando(false);
    });
    return () => { ignorar = true; };
  }, [busca, pagina, revisao]);

  const salvar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!ficha?.nome.trim() || salvando) return;
    setSalvando(true);
    try {
      await dietaService.salvarTipo({ nome: ficha.nome.trim(), ativo: ficha.ativo }, ficha.id || undefined);
      setFicha(null);
      setRevisao(atual => atual + 1);
      toast.success('Tipo de dieta salvo.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o tipo de dieta.'));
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
            <Icon icon="lucide:list" width={32} height={32} />
          </Flex>
          <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary">
            Tipos de Dieta
          </Heading>
        </HStack>

        <Flex wrap="wrap" gap={2}>
          <Input
            aria-label="Buscar tipo de dieta"
            placeholder="Buscar tipo de dieta..."
            value={busca}
            size="sm"
            w="auto"
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.primary"
            onChange={(evento) => {
              setBusca(evento.target.value);
              setPagina(1);
            }}
          />
          <Button
            type="button"
            disabled={salvando}
            onClick={() => setFicha(fichaNova)}
            colorPalette="blue"
            size="sm"
            rounded="xl"
            fontWeight="bold"
          >
            Novo tipo
          </Button>
        </Flex>
      </Flex>

      <Box minH={0} flex="1" overflow="auto" p={{ base: 4, sm: 6 }}>
        <Stack gap={4}>
          {ficha && (
            <chakra.form
              onSubmit={salvar}
              display="flex"
              flexWrap="wrap"
              alignItems="flex-end"
              gap={3}
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              p={4}
            >
              <Box as="label" display="grid" minW="14rem" flex="1" gap={1}>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Nome do tipo de dieta
                </Text>
                <Input
                  autoFocus
                  required
                  maxLength={100}
                  value={ficha.nome}
                  disabled={salvando}
                  size="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.primary"
                  onChange={(evento) => setFicha({ ...ficha, nome: evento.target.value })}
                />
              </Box>
              <HStack as="label" gap={2} py={2} cursor="pointer">
                <chakra.input
                  type="checkbox"
                  checked={ficha.ativo}
                  disabled={salvando}
                  onChange={(evento) => setFicha({ ...ficha, ativo: evento.target.checked })}
                  h={4}
                  w={4}
                  accentColor="var(--chakra-colors-brand-600)"
                />
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Ativo
                </Text>
              </HStack>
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
                onClick={() => setFicha(null)}
              >
                Cancelar
              </Button>
            </chakra.form>
          )}

          {carregando ? (
            <TableSkeleton cols={3} />
          ) : erro ? (
            <Text role="alert" color="red.600">
              {erro}
            </Text>
          ) : tipos.length === 0 ? (
            <EmptyState title="Nenhum tipo de dieta encontrado" />
          ) : (
            <Box overflowX="auto" rounded="2xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface">
              <Table.Root size="sm" variant="line">
                <Table.Header bg={{ base: 'slate.50', _dark: 'slate.900' }}>
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader p={3}>Nome</Table.ColumnHeader>
                    <Table.ColumnHeader p={3}>Situação</Table.ColumnHeader>
                    <Table.ColumnHeader p={3}>Ação</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {tipos.map((tipo) => (
                    <Table.Row
                      key={tipo.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                    >
                      <Table.Cell p={3} fontWeight="semibold">{tipo.nome}</Table.Cell>
                      <Table.Cell p={3}>{tipo.ativo ? 'Ativo' : 'Inativo'}</Table.Cell>
                      <Table.Cell p={3}>
                        <Button
                          type="button"
                          variant="plain"
                          size="sm"
                          p={0}
                          h="auto"
                          disabled={salvando}
                          onClick={() => setFicha(tipo)}
                          fontWeight="bold"
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                        >
                          Editar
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
        </Stack>
      </Box>
    </Flex>
  );
}
