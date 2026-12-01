'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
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
            <Icon icon="lucide:users" width={20} height={20} />
          </Flex>
          <Box>
            <Flex align="center" gap={2.5} wrap="wrap">
              <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                Gerenciamento de Acompanhantes
              </Heading>
              {atual?.fichas && (
                <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                  {atual.fichas.total} {atual.fichas.total === 1 ? 'internado' : 'internados'}
                </Badge>
              )}
            </Flex>
            <Text mt={0.5} fontSize="xs" color="fg.muted">
              Pacientes com internação ativa na unidade
            </Text>
          </Box>
        </Flex>
      </Flex>

      {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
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
        <chakra.form
          onSubmit={buscar}
          px={4}
          py={3}
          display="flex"
          alignItems="center"
          gap={2}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          flexShrink={0}
        >
          <Box position="relative" flex={1} maxW="lg">
            <Box
              position="absolute"
              top="50%"
              left={3.5}
              transform="translateY(-50%)"
              pointerEvents="none"
              color="fg.muted"
              zIndex={1}
              display="flex"
            >
              <Icon icon="lucide:search" width={15} height={15} />
            </Box>
            <Input
              type="search"
              aria-label="Paciente ou ficha de internação"
              value={busca}
              maxLength={150}
              placeholder="Buscar por nome do paciente ou número da ficha..."
              onChange={(event) => setBusca(event.target.value)}
              w="full"
              h="38px"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.subtle"
              pl={9}
              pr={3.5}
              fontSize="xs"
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

          {(busca || consulta.termo) && (
            <IconButton
              type="button"
              title="Limpar busca"
              aria-label="Limpar busca"
              onClick={() => {
                setBusca('');
                setConsulta({ termo: '', pagina: 1 });
              }}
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
              <Icon icon="lucide:rotate-ccw" width={15} height={15} />
            </IconButton>
          )}
        </chakra.form>

        <Box w="full" flex={1} overflow="auto" aria-busy={!atual}>
          {!atual ? (
            <Box p={4}>
              <TableSkeleton cols={5} />
            </Box>
          ) : atual.erro ? (
            <Flex align="center" gap={3} p={6} fontSize="xs" color={{ base: 'rose.700', _dark: 'rose.300' }}>
              <Text role="alert">{atual.erro}</Text>
              <Button
                type="button"
                variant="subtle"
                colorPalette="brand"
                size="xs"
                rounded="lg"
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
                      py={3}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="none"
                      textAlign={coluna === 'Ações' ? 'right' : 'left'}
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
                    transition="background 0.15s"
                    _hover={{ bg: 'bg.subtle' }}
                  >
                    <Table.Cell minW={40} px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.primary">
                      {item.paciente.nome}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono" color="fg.secondary">
                      #{item.num_ficha}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
                      {item.setor.nome}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono" color="fg.secondary">
                      {item.leito.numero}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} textAlign="right">
                      <Button
                        type="button"
                        variant="subtle"
                        colorPalette="brand"
                        size="xs"
                        rounded="lg"
                        px={2.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        whiteSpace="nowrap"
                        cursor="pointer"
                        aria-haspopup="dialog"
                        aria-label={`Gerenciar acompanhante de ${item.paciente.nome}, ficha ${item.num_ficha}`}
                        onClick={() => setFicha(item)}
                      >
                        <Icon icon="lucide:users" width={13} height={13} />
                        Acompanhantes
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          ) : (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Nenhum paciente internado encontrado"
                description={
                  consulta.termo
                    ? 'Tente outro nome ou número de ficha.'
                    : 'Não há internações ativas na unidade.'
                }
                icon={<Icon icon="lucide:bed-double" width={28} height={28} />}
              />
            </Flex>
          )}
        </Box>

        {atual?.fichas && atual.fichas.total > 0 && (
          <chakra.footer
            px={5}
            py={3}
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
