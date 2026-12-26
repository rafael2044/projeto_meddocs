'use client';

import { useEffect, useState } from 'react';
import { Badge, Box, Button, Flex, Heading, Stack, Table, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/contexts/AuthContext';
import { Pagination } from '@/components/Pagination';
import { internacaoService } from '@/services/internacaoService';
import { getApiErrorMessage } from '@/utils/apiError';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type { RegistroAlta } from '@/types/internacao';

const LIMITE = 10;
const dataHora = (valor: string | null) => valor ? new Date(valor).toLocaleString('pt-BR') : 'Não informado no registro original';

export function HistoricoAltasInternacao({ internacaoId, refreshKey = 0 }: { internacaoId: number; refreshKey?: number }) {
  const { hasPermissions } = useAuth();
  const podeMedica = hasPermissions(['alta_medica:pagina', 'alta_medica:ler'], true);
  const podeHospitalar = hasPermissions(['alta_hospitalar:pagina', 'alta_hospitalar:ler'], true);
  const [aberto, setAberto] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState<PaginatedResponse<RegistroAlta> | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!aberto || (!podeMedica && !podeHospitalar)) return;
    const controller = new AbortController();
    setResultado(null);
    setErro('');
    setCarregando(true);
    internacaoService.historicoAltas(internacaoId, (pagina - 1) * LIMITE, LIMITE, controller.signal)
      .then((dados) => { if (!controller.signal.aborted) setResultado(dados); })
      .catch((error) => { if (!controller.signal.aborted) setErro(getApiErrorMessage(error, 'Não foi possível carregar o histórico de altas.')); })
      .finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => controller.abort();
  }, [aberto, internacaoId, pagina, refreshKey, tentativa, podeMedica, podeHospitalar]);

  if (!podeMedica && !podeHospitalar) return null;
  return (
    <Box borderTopWidth="1px" borderColor="border.subtle" bg="bg.surface" style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
      <Flex px={{ base: 5, md: 7 }} py={2} align="center" justify="space-between" gap={3}>
        <Box>
          <Heading as="h3" fontSize="md" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Histórico de altas</Heading>
          <Text fontSize="11px" color="fg.muted">Registros e cancelamentos desta internação, conforme suas permissões.</Text>
        </Box>
        <Button size="xs" variant="outline" rounded="sm" aria-expanded={aberto} onClick={() => setAberto((valor) => !valor)}>
          <Icon icon={aberto ? 'lucide:chevron-up' : 'lucide:history'} width={14} height={14} />{aberto ? 'Recolher' : 'Consultar'}
        </Button>
      </Flex>
      {aberto && <Box maxH="280px" overflow="auto" borderTopWidth="1px" borderColor="border.subtle">
        {carregando ? <Text role="status" p={4} fontSize="sm">Carregando histórico…</Text> : erro ? <Box p={4}>
          <Text role="alert" color="rose.600" fontSize="sm">{erro}</Text>
          <Button mt={2} size="xs" variant="outline" rounded="sm" onClick={() => setTentativa((valor) => valor + 1)}>Tentar novamente</Button>
        </Box> : !resultado?.dados.length ? <Text p={4} color="fg.muted" fontSize="sm">Nenhuma alta registrada para consulta.</Text> : <>
          <Table.Root size="sm" css={{ '& thead th': { fontFamily: 'mono', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em' } }}>
            <Table.Header bg="bg.subtle"><Table.Row>
              <Table.ColumnHeader>Tipo / situação</Table.ColumnHeader><Table.ColumnHeader>Data efetiva / registro</Table.ColumnHeader><Table.ColumnHeader>Responsável / cargo</Table.ColumnHeader><Table.ColumnHeader>Detalhes</Table.ColumnHeader>
            </Table.Row></Table.Header>
            <Table.Body>{resultado.dados.map((registro) => <Table.Row key={registro.id}>
              <Table.Cell verticalAlign="top">
                <Text fontSize="xs" fontWeight="semibold">{registro.tipo === 'MEDICA' ? 'Alta médica' : 'Alta hospitalar'}</Text>
                <Badge rounded="sm" fontFamily="mono" fontSize="10px" colorPalette={registro.cancelado_em ? 'rose' : 'brand'}>{registro.cancelado_em ? 'Cancelada' : 'Registrada'}</Badge>
                {registro.legado && <Text mt={1} fontSize="10px" color="fg.muted">Registro legado</Text>}
              </Table.Cell>
              <Table.Cell verticalAlign="top" fontFamily="mono" fontSize="11px" fontVariantNumeric="tabular-nums">
                <Text>{dataHora(registro.data_efetiva)}</Text><Text color="fg.muted">Gravado: {dataHora(registro.registrado_em)}</Text>
              </Table.Cell>
              <Table.Cell verticalAlign="top" fontSize="xs"><Text>{registro.responsavel_nome || 'Autoria desconhecida'}</Text><Text color="fg.muted">{registro.cargo_nome}</Text></Table.Cell>
              <Table.Cell verticalAlign="top" minW="240px">
                <Box as="details"><Box as="summary" cursor="pointer" fontSize="xs" color="brand.600">Consultar registro</Box>
                  <Stack gap={2} mt={2} fontSize="xs">
                    {registro.condicao && <Text>Condição: {registro.condicao}</Text>}
                    {registro.cid_codigo && <Text>CID: {registro.cid_codigo}</Text>}
                    {registro.diagnostico && <Text whiteSpace="pre-wrap">Diagnóstico: {registro.diagnostico}</Text>}
                    {registro.resumo && <Text whiteSpace="pre-wrap">Resumo: {registro.resumo}</Text>}
                    {registro.orientacoes && <Text whiteSpace="pre-wrap">Orientações: {registro.orientacoes}</Text>}
                    {registro.cancelado_em && <Box bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" borderLeftWidth="3px" borderLeftColor="rose.600" rounded="sm" p={3}>
                      <Text fontWeight="semibold">Cancelamento</Text><Text fontFamily="mono" fontVariantNumeric="tabular-nums">{dataHora(registro.cancelado_em)}</Text>
                      <Text>{registro.cancelado_por_nome || 'Autoria desconhecida'}{registro.cancelamento_cargo_nome ? ` · ${registro.cancelamento_cargo_nome}` : ''}</Text>
                      <Text whiteSpace="pre-wrap">{registro.motivo_cancelamento}</Text>
                    </Box>}
                  </Stack>
                </Box>
              </Table.Cell>
            </Table.Row>)}</Table.Body>
          </Table.Root>
          <Box p={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle"><Pagination paginaAtual={resultado.pagina_atual} totalPaginas={resultado.total_paginas} totalRegistros={resultado.total} onPageChange={setPagina} /></Box>
        </>}
      </Box>}
    </Box>
  );
}
