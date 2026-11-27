'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { AtendimentoViewModal } from '@/components/atendimento/AtendimentoViewModal';
import { InternacaoViewModal } from '@/components/internacao/InternacaoViewModal';
import { PrescricaoViewModal } from '@/components/prescricao/PrescricaoViewModal';
import { InfoModal } from '@/components/InfoModal';
import { api } from '@/services/api';
import { atendimentoService } from '@/services/atendimentoService';
import { internacaoService } from '@/services/internacaoService';
import { prescricaoService } from '@/services/prescricaoService';
import type { Paciente } from '@/types/assistencial/paciente';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

type PacienteResumo = Pick<Paciente, 'id' | 'nome' | 'numero_prontuario' | 'data_nascimento'>;
type Aba = { id: string; titulo: string };
type Resumo = { paciente: PacienteResumo; abas: Aba[] };
type Registro = {
  id: number;
  data: string;
  ficha: number | null;
  profissional: string | null;
  status: string | null;
  descricao: string | null;
  data_internacao: string | null;
  leito: string | null;
  enfermaria: string | null;
};

const limite = 15;
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

function useConsulta<T>(url: string | null, pagina = 1, busca?: string) {
  const [resultado, setResultado] = useState<{ chave: string; dados?: T; erro?: string }>();
  const chave = JSON.stringify([url, pagina, busca]);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    void api.get<T>(url, {
      signal: controller.signal,
      params: { busca, skip: (pagina - 1) * limite, limit: limite },
    }).then(({ data }) => setResultado({ chave, dados: data })).catch(error => {
      if (!controller.signal.aborted) setResultado({ chave, erro: getApiErrorMessage(error, 'Não foi possível carregar os dados.') });
    });
    return () => controller.abort();
  }, [url, pagina, busca, chave]);
  return resultado?.chave === chave ? resultado : undefined;
}

function Tabela({ colunas, children, carregando, erro, vazio, paginacao }: {
  colunas: string[];
  children: ReactNode;
  carregando?: boolean;
  erro?: string;
  vazio: string;
  paginacao?: { dados: PaginatedResponse<unknown>; alterar: (pagina: number) => void };
}) {
  return (
    <Flex
      as="section"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      shadow="xs"
      minH={0}
      flex={1}
      direction="column"
      overflow="hidden"
    >
      <Box w="full" flex={1} overflow="auto">
        {erro ? (
          <Text role="alert" p={5} fontSize="sm" color="red.600" _dark={{ color: 'red.400' }}>
            {erro}
          </Text>
        ) : carregando ? (
          <TableSkeleton rows={5} cols={colunas.length} />
        ) : !paginacao?.dados.dados.length ? (
          <EmptyState
            title={vazio}
            description=""
            icon={<Icon icon="lucide:folder-heart" width={28} height={28} />}
          />
        ) : (
          <Table.Root size="sm" w="full">
            <Table.Header
              position="sticky"
              top={0}
              zIndex={10}
              bg="bg.subtle"
            >
              <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                {colunas.map(coluna => (
                  <Table.ColumnHeader
                    key={coluna}
                    scope="col"
                    px={5}
                    py={3.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.muted"
                  >
                    {coluna}
                  </Table.ColumnHeader>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body fontSize="sm">{children}</Table.Body>
          </Table.Root>
        )}
      </Box>
      {paginacao && paginacao.dados.total > 0 && (
        <Box
          as="footer"
          px={5}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          flexShrink={0}
          mt="auto"
        >
          <Pagination
            paginaAtual={paginacao.dados.pagina_atual}
            totalPaginas={paginacao.dados.total_paginas}
            totalRegistros={paginacao.dados.total}
            onPageChange={paginacao.alterar}
          />
        </Box>
      )}
    </Flex>
  );
}

function Registros({ resumo }: { resumo: Resumo }) {
  const [aba, setAba] = useState(resumo.abas[0]?.id);
  const [pagina, setPagina] = useState(1);
  const [selecionado, setSelecionado] = useState<Registro>();
  const resposta = useConsulta<PaginatedResponse<Registro>>(
    aba ? `/api/v1/prontuario/${resumo.paciente.id}/${aba}` : null, pagina,
  );
  return (
    <>
      {resumo.abas.length > 0 && (
        <Flex
          as="nav"
          aria-label="Registros do prontuário"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          shadow="xs"
          flexShrink={0}
          gap={1}
          overflowX="auto"
          p={2}
        >
          {resumo.abas.map(item => (
            <chakra.button
              key={item.id}
              type="button"
              aria-pressed={aba === item.id}
              rounded="xl"
              px={3}
              py={2}
              fontSize="xs"
              fontWeight="semibold"
              whiteSpace="nowrap"
              cursor="pointer"
              color="blue.700"
              bg={aba === item.id ? 'blue.100' : 'transparent'}
              _hover={{ bg: 'blue.50' }}
              _dark={{
                color: 'blue.400',
                bg: aba === item.id ? 'blue.900/30' : 'transparent',
                _hover: { bg: 'blue.950' },
              }}
              _focusVisible={{ boxShadow: '0 0 0 2px #3b82f6' }}
              onClick={() => { if (aba !== item.id) { setAba(item.id); setPagina(1); } }}
            >
              {item.titulo}
            </chakra.button>
          ))}
        </Flex>
      )}
      <Tabela
        colunas={['Data', 'Ficha', 'Profissional', 'Status', 'Ações']}
        carregando={!!aba && !resposta}
        erro={resposta?.erro}
        vazio={aba ? 'Nenhum registro nesta aba' : 'Nenhuma aba disponível para seu perfil'}
        paginacao={resposta?.dados && { dados: resposta.dados, alterar: setPagina }}
      >
        {resposta?.dados?.dados.map(registro => (
          <Table.Row
            key={registro.id}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            _hover={{ bg: 'bg.subtle' }}
          >
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
              {dataHora.format(new Date(registro.data))}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>{registro.ficha ?? '—'}</Table.Cell>
            <Table.Cell px={5} py={3.5}>{registro.profissional ?? '—'}</Table.Cell>
            <Table.Cell px={5} py={3.5}>{registro.status?.replaceAll('_', ' ') ?? '—'}</Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                rounded="xl"
                px={3}
                py={2}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color="blue.700"
                _hover={{ bg: 'blue.50' }}
                _dark={{ color: 'blue.400', _hover: { bg: 'blue.950' } }}
                onClick={() => setSelecionado(registro)}
              >
                Ver detalhes
              </Button>
            </Table.Cell>
          </Table.Row>
        ))}
      </Tabela>
      {selecionado && aba && (
        <Detalhes
          tipo={aba}
          registro={selecionado}
          paciente={resumo.paciente}
          fechar={() => setSelecionado(undefined)}
        />
      )}
    </>
  );
}

const carregarDetalhes = {
  atendimentos: atendimentoService.get_by_id,
  internacoes: internacaoService.get_by_id,
  prescricoes: prescricaoService.buscarPorId,
};

type Detalhe =
  | { tipo: 'atendimentos'; dados: Awaited<ReturnType<typeof atendimentoService.get_by_id>> }
  | { tipo: 'internacoes'; dados: Awaited<ReturnType<typeof internacaoService.get_by_id>> }
  | { tipo: 'prescricoes'; dados: Awaited<ReturnType<typeof prescricaoService.buscarPorId>> };

function Detalhes({ tipo, registro, paciente, fechar }: {
  tipo: string; registro: Registro; paciente: PacienteResumo; fechar: () => void;
}) {
  const [detalhe, setDetalhe] = useState<Detalhe>();
  const [erro, setErro] = useState('');
  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        let resultado: Detalhe;
        if (tipo === 'atendimentos') resultado = { tipo, dados: await carregarDetalhes.atendimentos(registro.id) };
        else if (tipo === 'internacoes') resultado = { tipo, dados: await carregarDetalhes.internacoes(registro.id) };
        else if (tipo === 'prescricoes') resultado = { tipo, dados: await carregarDetalhes.prescricoes(registro.id) };
        else return;
        if (ativo) setDetalhe(resultado);
      } catch (e) {
        if (ativo) setErro(getApiErrorMessage(e, 'Não foi possível carregar os detalhes.'));
      }
    }
    void carregar();
    return () => { ativo = false; };
  }, [tipo, registro.id]);

  if (detalhe?.tipo === 'atendimentos') return <AtendimentoViewModal isOpen onClose={fechar} atendimento={detalhe.dados} />;
  if (detalhe?.tipo === 'internacoes') return <InternacaoViewModal isOpen onClose={fechar} internacao={detalhe.dados} />;
  if (detalhe?.tipo === 'prescricoes') return (
    <PrescricaoViewModal
      isOpen
      onClose={fechar}
      prescricao={detalhe.dados}
      internacao={{
        paciente,
        data_internacao: registro.data_internacao ?? registro.data,
        leito: registro.leito ? { numero: registro.leito } : undefined,
        enfermaria: registro.enfermaria ? { nome: registro.enfermaria } : undefined,
      }}
    />
  );
  return (
    <InfoModal isOpen title={tipo === 'evolucoes' ? 'Evolução' : 'Detalhes do registro'} onClose={fechar}>
      {tipo === 'evolucoes' ? (
        <>
          <Text mb={3} fontSize="xs" color="fg.muted">
            {dataHora.format(new Date(registro.data))} · {registro.profissional ?? '—'}
          </Text>
          <Box maxH="55vh" overflowY="auto" whiteSpace="pre-wrap" wordBreak="break-word">
            {registro.descricao}
          </Box>
        </>
      ) : (
        <Text role={erro ? 'alert' : 'status'}>{erro || 'Carregando detalhes…'}</Text>
      )}
    </InfoModal>
  );
}

function Prontuario() {
  const [entrada, setEntrada] = useState('');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [paciente, setPaciente] = useState<PacienteResumo>();
  const lista = useConsulta<PaginatedResponse<PacienteResumo>>(
    busca && !paciente ? '/api/v1/prontuario/pacientes' : null, pagina, busca,
  );
  const resumo = useConsulta<Resumo>(paciente ? `/api/v1/prontuario/${paciente.id}` : null);

  function pesquisar(event: FormEvent) {
    event.preventDefault();
    setPagina(1);
    setBusca(entrada.trim());
  }

  return (
    <Flex
      as="main"
      h="calc(100vh - 5.5rem)"
      minH={0}
      direction="column"
      gap={4}
      color="fg.primary"
    >
      <Box
        as="header"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="xs"
        flexShrink={0}
        p={{ base: 4, sm: 5 }}
      >
        <Flex wrap="wrap" align="center" gap={3}>
          <Flex
            as="span"
            h={12}
            w={12}
            flexShrink={0}
            align="center"
            justify="center"
            rounded="2xl"
            bg="blue.100"
            color="blue.600"
            _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
          >
            <Icon icon="lucide:folder-heart" width={24} height={24} />
          </Flex>
          <Box flex={1}>
            <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight">
              {paciente?.nome ?? 'Prontuário do Paciente'}
            </Heading>
            {paciente && (
              <Text mt={0.5} fontSize="xs" color="fg.muted">
                Prontuário {paciente.numero_prontuario} · Nascimento {paciente.data_nascimento.split('-').reverse().join('/')}
              </Text>
            )}
          </Box>
          {paciente && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              rounded="xl"
              px={3}
              py={2}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              color="blue.700"
              _hover={{ bg: 'blue.50' }}
              _dark={{ color: 'blue.400', _hover: { bg: 'blue.950' } }}
              onClick={() => setPaciente(undefined)}
            >
              Trocar paciente
            </Button>
          )}
        </Flex>
        {!paciente && (
          <chakra.form
            onSubmit={pesquisar}
            mt={4}
            display="flex"
            flexWrap="wrap"
            alignItems="flex-end"
            gap={3}
            borderTopWidth="1px"
            borderColor="border.subtle"
            pt={4}
          >
            <chakra.label minW={48} flex={1} fontSize="xs" fontWeight="semibold">
              Nome, CPF ou número de prontuário
              <Input
                required
                type="search"
                maxLength={150}
                value={entrada}
                onChange={e => setEntrada(e.target.value)}
                mt={1.5}
                display="block"
                w="full"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={3.5}
                py={2}
                h="auto"
                fontSize="sm"
                _focus={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                }}
              />
            </chakra.label>
            <Button
              type="submit"
              rounded="xl"
              colorPalette="blue"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              px={4}
              py={2}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              color="white"
            >
              Buscar
            </Button>
          </chakra.form>
        )}
      </Box>
      {paciente ? (
        resumo?.dados ? (
          <Registros key={paciente.id} resumo={resumo.dados} />
        ) : (
          <Text role={resumo?.erro ? 'alert' : 'status'} p={4} fontSize="sm">
            {resumo?.erro || 'Carregando prontuário…'}
          </Text>
        )
      ) : (
        <Tabela
          colunas={['Paciente', 'Prontuário', 'Ações']}
          vazio={busca ? 'Nenhum paciente encontrado' : 'Busque um paciente'}
          carregando={!!busca && !lista}
          erro={lista?.erro}
          paginacao={lista?.dados && { dados: lista.dados, alterar: setPagina }}
        >
          {lista?.dados?.dados.map(item => (
            <Table.Row
              key={item.id}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              _hover={{ bg: 'bg.subtle' }}
            >
              <Table.Cell px={5} py={3.5}>{item.nome}</Table.Cell>
              <Table.Cell px={5} py={3.5}>{item.numero_prontuario}</Table.Cell>
              <Table.Cell px={5} py={3.5}>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  rounded="xl"
                  px={3}
                  py={2}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="blue.700"
                  _hover={{ bg: 'blue.50' }}
                  _dark={{ color: 'blue.400', _hover: { bg: 'blue.950' } }}
                  onClick={() => setPaciente(item)}
                >
                  Abrir prontuário
                </Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Tabela>
      )}
    </Flex>
  );
}

export default function ProntuarioPage() {
  return <ProtectedRoute permission="paciente:ler"><Prontuario /></ProtectedRoute>;
}
