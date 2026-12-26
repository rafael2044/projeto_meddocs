'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Box, Button, Dialog, Flex, Grid, HStack, IconButton, Input, NativeSelect, Portal, Spinner, Table, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { useAuth } from '@/contexts/AuthContext';
import { agendamentoService } from '@/services/agendamentoService';
import type { Agendamento } from '@/types/assistencial/agendamento';
import { TipoSenha, type FilaSenha } from '@/types/assistencial/filaSenha';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCPF } from '@/utils/masks';

interface Props {
  senha: FilaSenha;
  onSelecionar: (agendamento: Agendamento | null) => void;
}
type Filtros = { data: string; tipo_busca: 'nome' | 'cpf' | 'prontuario'; busca: string };
type Resultado = Awaited<ReturnType<typeof agendamentoService.buscarParaSenha>>;
function dataLocal() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const dataHora = (agenda: Agendamento) => new Date(agenda.data_hora).toLocaleString('pt-BR');

export function AgendamentoSenhaModal({ senha, onSelecionar }: Props) {
  const { hasPermission } = useAuth();
  const podeConsultar = hasPermission('agendamento:ler');
  const [filtros, setFiltros] = useState<Filtros>(() => ({ data: dataLocal(), tipo_busca: 'nome', busca: '' }));
  const [aplicados, setAplicados] = useState(filtros);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [carregando, setCarregando] = useState(podeConsultar);
  const [confirmando, setConfirmando] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const buscaAbort = useRef<AbortController | null>(null);
  const confirmarAbort = useRef<AbortController | null>(null);
  const finalizado = useRef(false);
  const ocupado = carregando || confirmando !== null;

  const buscar = useCallback(async (pagina: number, parametros: Filtros) => {
    if (!parametros.data) { setErro('Selecione a data dos agendamentos.'); return; }
    buscaAbort.current?.abort();
    const ctrl = new AbortController(); buscaAbort.current = ctrl;
    setCarregando(true); setErro(''); setResultado(null); setAplicados(parametros);
    try {
      const dados = await agendamentoService.buscarParaSenha(senha.id, parametros, pagina, ctrl.signal);
      if (!ctrl.signal.aborted) setResultado(dados);
    } catch (error) { if (!ctrl.signal.aborted) setErro(getApiErrorMessage(error, 'Não foi possível buscar os agendamentos.')); }
    finally { if (!ctrl.signal.aborted) setCarregando(false); }
  }, [senha.id]);

  useEffect(() => {
    if (podeConsultar) void buscar(1, { data: dataLocal(), tipo_busca: 'nome', busca: '' });
    return () => { buscaAbort.current?.abort(); confirmarAbort.current?.abort(); };
  }, [buscar, podeConsultar]);

  function continuar(agenda: Agendamento | null) {
    if (finalizado.current) return;
    finalizado.current = true;
    buscaAbort.current?.abort(); confirmarAbort.current?.abort();
    onSelecionar(agenda);
  }

  async function confirmar(agenda: Agendamento) {
    if (ocupado || !resultado || finalizado.current) return;
    const ctrl = new AbortController(); confirmarAbort.current = ctrl;
    setConfirmando(agenda.id); setErro('');
    try {
      const atualizada = await agendamentoService.confirmarParaSenha(agenda.id, senha.id, resultado.checkin_obrigatorio && agenda.status === 'AGENDADO', ctrl.signal);
      if (!ctrl.signal.aborted) continuar(atualizada);
    } catch (error) { if (!ctrl.signal.aborted) setErro(getApiErrorMessage(error, 'Não foi possível selecionar o agendamento.')); }
    finally { if (!ctrl.signal.aborted) setConfirmando(null); }
  }

  return <Dialog.Root open closeOnEscape={confirmando === null} closeOnInteractOutside={confirmando === null} onOpenChange={({ open }) => { if (!open && confirmando === null) continuar(null); }}>
    <Portal>
      <Dialog.Backdrop bg="blackAlpha.600" backdropFilter="blur(2px)" zIndex={1500} />
      <Dialog.Positioner zIndex={1500} p={4} display="flex" alignItems="center" justifyContent="center">
        <Dialog.Content w="full" maxW="5xl" maxH="90vh" m={0} display="flex" flexDirection="column" overflow="hidden" bg="bg.surface" color="fg.primary" rounded="md" borderWidth="1px" borderColor="border.subtle" borderTopWidth="2.5px" borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }} shadow="xl" style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
          <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" gap={4} flexShrink={0}>
            <Box>
              <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.18em" color={{ base: 'brand.600', _dark: 'brand.400' }}>RECEPÇÃO · SENHA CHAMADA</Text>
              <Dialog.Title fontSize="2xl" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Selecionar agendamento</Dialog.Title>
              <Dialog.Description fontSize="xs" color="fg.muted" mt={1}>Escolha um paciente agendado ou feche esta lista para abrir uma ficha vazia. A senha será mantida.</Dialog.Description>
              <HStack gap={2} mt={3}><Badge colorPalette="brand" rounded="sm" fontFamily="mono">Senha {senha.codigo}</Badge><Badge rounded="sm" fontFamily="mono">{senha.tipo === TipoSenha.EXAME ? 'Exames' : 'Consultas'}</Badge></HStack>
            </Box>
            <IconButton aria-label="Fechar lista e abrir ficha sem agendamento" title="Abrir ficha sem agendamento" type="button" variant="ghost" size="xs" rounded="sm" disabled={confirmando !== null} onClick={() => continuar(null)}><Icon icon="lucide:x" width={16} height={16} /></IconButton>
          </Flex>
          <Box px={6} py={5} flex={1} minH={0} overflowY="auto">
            {!podeConsultar ? <Text fontSize="sm" color="fg.muted">Seu cargo não possui permissão para consultar agendamentos. Você pode continuar sem agendamento.</Text> : <>
              <Grid templateColumns={{ base: '1fr', md: '1fr 1fr 2fr auto' }} gap={3} alignItems="end">
                <Box><Text fontFamily="mono" fontSize="10px" mb={1} color="fg.muted">DATA</Text><Input aria-label="Data dos agendamentos" type="date" h="38px" rounded="sm" value={filtros.data} disabled={ocupado} onChange={(e) => setFiltros({ ...filtros, data: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void buscar(1, filtros); } }} /></Box>
                <Box><Text fontFamily="mono" fontSize="10px" mb={1} color="fg.muted">BUSCAR POR</Text><NativeSelect.Root disabled={ocupado}><NativeSelect.Field aria-label="Tipo de busca de agendamento" h="38px" rounded="sm" value={filtros.tipo_busca} onChange={(e) => setFiltros({ ...filtros, tipo_busca: e.target.value as Filtros['tipo_busca'], busca: '' })}><option value="nome">Nome</option><option value="cpf">CPF</option><option value="prontuario">Prontuário</option></NativeSelect.Field><NativeSelect.Indicator /></NativeSelect.Root></Box>
                <Box><Text fontFamily="mono" fontSize="10px" mb={1} color="fg.muted">TERMO</Text><Input aria-label="Nome, CPF ou prontuário do agendamento" h="38px" rounded="sm" value={filtros.busca} disabled={ocupado} onChange={(e) => setFiltros({ ...filtros, busca: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void buscar(1, filtros); } }} /></Box>
                <Button type="button" h="38px" rounded="sm" size="xs" colorPalette="brand" disabled={ocupado} onClick={() => void buscar(1, filtros)}><Icon icon="lucide:search" width={14} height={14} />Buscar</Button>
              </Grid>
              {carregando && <Flex role="status" gap={2} p={8} justify="center" align="center"><Spinner size="sm" /><Text fontSize="sm">Carregando pacientes agendados…</Text></Flex>}
              {resultado && !resultado.total && <Box textAlign="center" py={8}><Icon icon="lucide:calendar-clock" width={26} height={26} /><Text mt={3} fontSize="sm" color="fg.muted">Nenhum agendamento disponível nesta data para o tipo da senha.</Text><Text fontSize="xs" color="fg.muted" mt={1}>Você pode abrir uma ficha sem agendamento pelo botão abaixo ou fechando esta lista.</Text></Box>}
              {resultado && resultado.total > 0 && <>
                <Text mt={4} fontSize="11px" fontFamily="mono" color="fg.muted">{resultado.total} agendamento(s) disponível(is)</Text>
                <Box overflowX="auto" mt={2} borderWidth="1px" borderColor="border.subtle" rounded="sm"><Table.Root size="sm" interactive>
                  <Table.Header bg="bg.subtle"><Table.Row>{['Data / hora', 'Paciente', 'Especialidade / profissional', 'Situação', 'Ação'].map((nome) => <Table.ColumnHeader key={nome} fontFamily="mono" fontSize="10px" textTransform="uppercase">{nome}</Table.ColumnHeader>)}</Table.Row></Table.Header>
                  <Table.Body>{resultado.dados.map((agenda) => {
                    const precisaChegada = resultado.checkin_obrigatorio && agenda.status === 'AGENDADO';
                    const podeConfirmar = !precisaChegada || hasPermission('agendamento:atualizar_status');
                    return <Table.Row key={agenda.id}>
                      <Table.Cell fontFamily="mono" fontSize="11px" whiteSpace="nowrap">{dataHora(agenda)}</Table.Cell>
                      <Table.Cell><Text fontSize="sm" fontWeight="semibold">{agenda.paciente?.nome || agenda.nome_paciente}</Text><Text fontSize="11px" color="fg.muted">{maskCPF(agenda.paciente?.cpf || agenda.cpf_paciente || '')}</Text>{!agenda.paciente_id && <Badge mt={1} rounded="sm" colorPalette="amber" fontSize="10px">Sem cadastro vinculado</Badge>}</Table.Cell>
                      <Table.Cell><Text fontSize="xs">{agenda.especialidade?.nome}</Text><Text fontSize="11px" color="fg.muted">{agenda.profissional?.nome}</Text></Table.Cell>
                      <Table.Cell><Badge rounded="sm" fontFamily="mono" fontSize="10px" colorPalette={agenda.status === 'AGENDADO' ? 'amber' : 'brand'}>{agenda.status === 'AGENDADO' ? 'Agendado' : 'Chegada registrada'}</Badge></Table.Cell>
                      <Table.Cell><Button type="button" size="xs" rounded="sm" variant="outline" disabled={ocupado || !podeConfirmar} onClick={() => void confirmar(agenda)}>{confirmando === agenda.id ? <Spinner size="xs" /> : null}{precisaChegada ? 'Registrar chegada e prosseguir' : 'Selecionar e prosseguir'}</Button>{!podeConfirmar && <Text mt={1} fontSize="10px" color="fg.muted">Seu cargo não pode registrar chegada.</Text>}</Table.Cell>
                    </Table.Row>;
                  })}</Table.Body>
                </Table.Root></Box>
                <Box mt={4}><Pagination paginaAtual={resultado.pagina_atual} totalPaginas={resultado.total_paginas} totalRegistros={resultado.total} onPageChange={(pagina) => { if (!ocupado) void buscar(pagina, aplicados); }} /></Box>
              </>}
            </>}
            {erro && <Box mt={4} p={3} borderWidth="1px" borderColor="border.subtle" borderLeftWidth="3px" borderLeftColor="rose.600" rounded="sm"><Text role="alert" fontSize="xs" color={{ base: 'rose.600', _dark: 'rose.400' }}>{erro}</Text>{!carregando && podeConsultar && <Button mt={2} type="button" size="xs" variant="outline" rounded="sm" disabled={confirmando !== null} onClick={() => void buscar(1, filtros)}>Tentar novamente</Button>}</Box>}
          </Box>
          <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" gap={3} align="center" justify="space-between" wrap="wrap" flexShrink={0}>
            <Text fontSize="xs" color="fg.muted">Fechar esta lista abre uma ficha vazia, com a senha {senha.codigo}.</Text>
            <Button type="button" h="36px" rounded="sm" colorPalette="brand" disabled={confirmando !== null} onClick={() => continuar(null)}>Abrir ficha sem agendamento<Icon icon="lucide:arrow-right" width={14} height={14} /></Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Positioner>
    </Portal>
  </Dialog.Root>;
}
