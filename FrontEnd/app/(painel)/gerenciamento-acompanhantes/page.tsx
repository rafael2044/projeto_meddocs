'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { GerenciarAcompanhanteModal } from '@/components/internacao/GerenciarAcompanhanteModal';
import { acompanhanteService } from '@/services/acompanhanteService';
import type { InternacaoAcompanhantes } from '@/types/internacao/internacao';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 20;

function GerenciamentoAcompanhantes() {
  const [busca, setBusca] = useState('');
  const [consulta, setConsulta] = useState({ termo: '', pagina: 1 });
  const [resultado, setResultado] = useState<{
    consulta: typeof consulta;
    fichas?: PaginatedResponse<InternacaoAcompanhantes>;
    erro?: string;
  }>();
  const [ficha, setFicha] = useState<InternacaoAcompanhantes>();
  const atual = resultado?.consulta === consulta ? resultado : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void acompanhanteService
      .listarInternacoesAtivas(
        consulta.termo,
        (consulta.pagina - 1) * LIMITE,
        LIMITE,
        controller.signal,
      )
      .then((fichas) => {
        if (controller.signal.aborted) return;
        const ultimaPagina = Math.max(1, fichas.total_paginas);
        if (consulta.pagina > ultimaPagina) setConsulta({ ...consulta, pagina: ultimaPagina });
        else setResultado({ consulta, fichas });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResultado({
            consulta,
            erro: getApiErrorMessage(error, 'Não foi possível carregar os pacientes internados.'),
          });
      });
    return () => controller.abort();
  }, [consulta]);

  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setConsulta({ termo: busca.trim(), pagina: 1 });
  }

  return (
    <Flex
      direction="column"
      h="calc(100vh - 5.5rem)"
      minH={0}
      gap={4}
      color="fg.primary"
    >
      <Box
        as="section"
        flexShrink={0}
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={{ base: 4, sm: 5 }}
        shadow="xs"
      >
        <Flex align="center" gap={3}>
          <Flex
            h={12}
            w={12}
            flexShrink={0}
            align="center"
            justify="center"
            rounded="2xl"
            bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
            color={{ base: 'blue.600', _dark: 'blue.400' }}
          >
            <Icon icon="lucide:users" width={24} height={24} />
          </Flex>
          <Box>
            <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
              Gerenciamento de Acompanhante
            </Heading>
            <Text mt={0.5} fontSize="xs" color="fg.muted">
              Pacientes com internação ativa
            </Text>
          </Box>
        </Flex>

        <chakra.form
          onSubmit={buscar}
          mt={4}
          display="flex"
          alignItems="flex-end"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          pt={4}
        >
          <chakra.label
            display="block"
            minW={0}
            flex={1}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Paciente ou ficha de internação
            <Box position="relative" mt={1.5}>
              <Box
                position="absolute"
                top="50%"
                left={3.5}
                transform="translateY(-50%)"
                pointerEvents="none"
                color="fg.muted"
                zIndex={1}
              >
                <Icon icon="lucide:search" width={16} height={16} />
              </Box>
              <Input
                type="search"
                value={busca}
                maxLength={150}
                placeholder="Nome do paciente ou número da ficha"
                onChange={(event) => setBusca(event.target.value)}
                w="full"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                pl={10}
                pr={3.5}
                fontSize="sm"
                fontWeight="normal"
              />
            </Box>
          </chakra.label>

          <Button
            type="submit"
            size="sm"
            rounded="xl"
            bg={{ base: 'slate.900', _dark: 'slate.100' }}
            color={{ base: 'white', _dark: 'slate.900' }}
            _hover={{ bg: { base: 'slate.800', _dark: 'white' } }}
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
          >
            Buscar
          </Button>

          <IconButton
            type="button"
            title="Limpar busca"
            aria-label="Limpar busca"
            disabled={!busca && !consulta.termo}
            onClick={() => {
              setBusca('');
              setConsulta({ termo: '', pagina: 1 });
            }}
            variant="subtle"
            colorPalette="slate"
            size="sm"
            rounded="xl"
            px={3}
            py={2}
            h="auto"
          >
            <Icon icon="lucide:rotate-ccw" width={16} height={16} />
          </IconButton>
        </chakra.form>
      </Box>

      <Flex
        as="section"
        aria-label="Pacientes internados"
        direction="column"
        minH={0}
        flex={1}
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="xs"
      >
        <Box w="full" flex={1} overflow="auto" aria-busy={!atual}>
          {!atual ? (
            <TableSkeleton cols={5} />
          ) : atual.erro ? (
            <Flex
              align="center"
              gap={3}
              p={5}
              fontSize="sm"
              color={{ base: 'rose.700', _dark: 'rose.300' }}
            >
              <Text role="alert">{atual.erro}</Text>
              <Button
                type="button"
                variant="plain"
                size="xs"
                fontWeight="semibold"
                textDecoration="underline"
                color="inherit"
                onClick={() => setConsulta({ ...consulta })}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : atual.fichas?.dados.length ? (
            <Table.Root size="sm" interactive w="full">
              <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle">
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  {['Paciente', 'Ficha', 'Enfermaria', 'Leito', 'Ações'].map((coluna) => (
                    <Table.ColumnHeader
                      key={coluna}
                      whiteSpace="nowrap"
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="none"
                    >
                      {coluna}
                    </Table.ColumnHeader>
                  ))}
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {atual.fichas.dados.map((item) => (
                  <Table.Row
                    key={item.id}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    transition="colors 0.15s"
                    _hover={{ bg: 'bg.subtle' }}
                  >
                    <Table.Cell minW={40} px={5} py={3.5} fontWeight="semibold">
                      {item.paciente.nome}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      {item.num_ficha}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      {item.enfermaria.nome}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      {item.leito.numero}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      <Button
                        type="button"
                        variant="subtle"
                        colorPalette="blue"
                        size="xs"
                        rounded="xl"
                        px={3}
                        py={2}
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        whiteSpace="nowrap"
                        aria-haspopup="dialog"
                        aria-label={`Gerenciar acompanhante de ${item.paciente.nome}, ficha ${item.num_ficha}`}
                        onClick={() => setFicha(item)}
                      >
                        <Icon icon="lucide:users" width={16} height={16} />
                        Gerenciar acompanhante
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          ) : (
            <EmptyState
              title="Nenhum paciente internado encontrado"
              description={
                consulta.termo
                  ? 'Tente outro nome ou número de ficha.'
                  : 'Não há internações ativas na unidade.'
              }
              icon={<Icon icon="lucide:bed-double" width={28} height={28} />}
            />
          )}
        </Box>
        {atual?.fichas && atual.fichas.total > 0 && (
          <chakra.footer
            px={5}
            py={3.5}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            mt="auto"
          >
            <Pagination
              paginaAtual={atual.fichas.pagina_atual}
              totalPaginas={atual.fichas.total_paginas}
              totalRegistros={atual.fichas.total}
              onPageChange={(pagina) => setConsulta({ ...consulta, pagina })}
            />
          </chakra.footer>
        )}
      </Flex>
      {ficha && (
        <GerenciarAcompanhanteModal
          key={ficha.id}
          ficha={ficha}
          fechar={() => setFicha(undefined)}
        />
      )}
    </Flex>
  );
}

export default function GerenciamentoAcompanhantesPage() {
  return (
    <ProtectedRoute permissions={['acompanhante:pagina', 'acompanhante:ler']} matchAll>
      <GerenciamentoAcompanhantes />
    </ProtectedRoute>
  );
}
