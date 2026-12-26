'use client';

import { permissaoEscala } from '@/config/permissoesEscalas';
import { useEffect, useId, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { Badge, Box, Button, Flex, Heading, Input, SimpleGrid, Stack, Table, Text, chakra } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can, useCan } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { escalaAssistencialService, type RegistroEscala } from '@/services/escalaAssistencialService';
import type { PontuacoesMaddox } from '@/types/internacao/maddox';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';
import { grausMaddox } from './maddox';

const limite = 15;
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });
function agoraLocal() {
  const agora = new Date();
  return { data: `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`, hora: `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}` };
}
const controle = { h: '38px', rounded: 'sm', bg: 'bg.surface', borderColor: 'border.subtle', fontFamily: 'mono', fontVariantNumeric: 'tabular-nums', fontSize: 'sm' } as const;

export function PainelMaddox({ valores, setValores, internacaoId, dataInternacao, ativa, salvando, setSalvando }: {
  valores: Partial<PontuacoesMaddox>;
  setValores: Dispatch<SetStateAction<Partial<PontuacoesMaddox>>>;
  internacaoId: number;
  dataInternacao?: string;
  ativa: boolean;
  salvando: boolean;
  setSalvando: Dispatch<SetStateAction<boolean>>;
}) {
  const id = useId();
  const podeLer = useCan({ permission: permissaoEscala('maddox', 'ler') });
  const podeCriar = useCan({ permission: permissaoEscala('maddox', 'criar') });
  const [inicial] = useState(agoraLocal);
  const [data, setData] = useState(inicial.data);
  const [hora, setHora] = useState(inicial.hora);
  const [pagina, setPagina] = useState(1);
  const [recarregar, setRecarregar] = useState(0);
  const [carregando, setCarregando] = useState(podeLer);
  const [erro, setErro] = useState('');
  const [erroLista, setErroLista] = useState('');
  const [historico, setHistorico] = useState<PaginatedResponse<RegistroEscala<'maddox'>> | null>(null);
  const grauValido = Number.isInteger(valores.grau) && valores.grau! >= 0 && valores.grau! <= 5;
  const minimo = dataInternacao ? (() => { const d = new Date(dataInternacao); return Number.isNaN(d.getTime()) ? undefined : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })() : undefined;

  useEffect(() => {
    if (!podeLer) return;
    const ctrl = new AbortController();
    setCarregando(true);
    setErroLista('');
    escalaAssistencialService.listar(internacaoId, 'maddox', (pagina - 1) * limite, limite, ctrl.signal)
      .then((res) => { if (!ctrl.signal.aborted) setHistorico(res); })
      .catch((error) => { if (!ctrl.signal.aborted) setErroLista(getApiErrorMessage(error, 'Não foi possível carregar o histórico de Maddox.')); })
      .finally(() => { if (!ctrl.signal.aborted) setCarregando(false); });
    return () => ctrl.abort();
  }, [internacaoId, pagina, recarregar, podeLer]);

  async function salvar(event: FormEvent) {
    event.preventDefault();
    if (!ativa || !podeCriar || salvando || !grauValido || !data || !hora) return;
    setErro('');
    const instante = new Date(`${data}T${hora}:00`);
    if (Number.isNaN(instante.getTime()) || instante > new Date() || (minimo && data < minimo)) {
      setErro('Informe uma data e hora válidas entre a data da internação e o momento atual.');
      return;
    }
    setSalvando(true);
    try {
      await escalaAssistencialService.criar(internacaoId, 'maddox', { grau: valores.grau!, data_hora_registro: instante.toISOString() });
      toast.success('Avaliação de Maddox registrada com sucesso.');
      setValores({});
      const atual = agoraLocal(); setData(atual.data); setHora(atual.hora);
      setPagina(1); setRecarregar((valor) => valor + 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível registrar a avaliação de Maddox.'));
    } finally { setSalvando(false); }
  }

  return <Box flex={1} minH={0} overflowY="auto" p={{ base: 4, sm: 6 }}>
    <Stack gap={6}>
      {ativa && <Can permission={permissaoEscala('maddox', 'criar')}>
        <chakra.form onSubmit={salvar} borderWidth="1px" borderColor="border.subtle" rounded="sm" overflow="hidden">
          <Box bg="bg.subtle" px={4} py={3} borderBottomWidth="1px" borderColor="border.subtle">
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.1em" color="fg.muted">01 / NOVA AVALIAÇÃO</Text>
            <Heading as="h3" mt={1} fontSize="lg" fontWeight="700" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Maddox (Flebite)</Heading>
          </Box>
          <Stack gap={4} p={4}>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
              <Box><chakra.label htmlFor={`${id}-data`} display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1.5}>DATA DO REGISTRO *</chakra.label><Input {...controle} id={`${id}-data`} type="date" required min={minimo} max={agoraLocal().data} value={data} disabled={salvando} onChange={(e) => setData(e.target.value)} /></Box>
              <Box><chakra.label htmlFor={`${id}-hora`} display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1.5}>HORA DO REGISTRO *</chakra.label><Input {...controle} id={`${id}-hora`} type="time" required value={hora} disabled={salvando} onChange={(e) => setHora(e.target.value)} /></Box>
            </SimpleGrid>
            <chakra.fieldset border={0} p={0} minW={0} disabled={salvando}>
              <chakra.legend fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={2}>GRAU * / SELECIONE APENAS UMA OPÇÃO</chakra.legend>
              <Stack gap={2}>{grausMaddox.map((descricao, grau) => {
                const selecionado = valores.grau === grau;
                return <chakra.label key={grau} display="flex" alignItems="flex-start" gap={3} p={3} rounded="sm" borderWidth="1px" borderLeftWidth="3px" cursor={salvando ? 'not-allowed' : 'pointer'}
                  bg={selecionado ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'bg.surface'} borderColor={selecionado ? { base: 'brand.600', _dark: 'brand.400' } : 'border.subtle'}
                  _hover={{ bg: 'bg.subtle' }} _focusWithin={{ outline: '2px solid', outlineColor: 'border.strong', outlineOffset: '2px' }}>
                  <chakra.input type="radio" name={`${id}-grau`} value={grau} checked={selecionado} required disabled={salvando} onChange={() => setValores({ grau })} mt={1} />
                  <Box><Text fontFamily="mono" fontSize="xs" fontWeight="700" fontVariantNumeric="tabular-nums">Grau {grau}</Text><Text fontSize="xs" color="fg.secondary" mt={1}>{descricao}</Text></Box>
                </chakra.label>;
              })}</Stack>
            </chakra.fieldset>
            {erro && <Box role="alert" borderWidth="1px" borderLeftWidth="3px" rounded="sm" borderColor={{ base: 'rose.600', _dark: 'rose.400' }} color={{ base: 'rose.600', _dark: 'rose.400' }} p={3} fontSize="xs">{erro}</Box>}
          </Stack>
          <Flex justify="space-between" align="center" gap={3} px={4} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle">
            <Text fontSize="xs" color="fg.muted">* Campos obrigatórios</Text>
            <Button type="submit" h="36px" rounded="sm" fontSize="xs" loading={salvando} disabled={!grauValido || !data || !hora || salvando}
              bg={{ base: 'brand.600', _dark: 'brand.500' }} color="white" _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}><Icon icon="lucide:save" width={15} height={15} />Salvar avaliação</Button>
          </Flex>
        </chakra.form>
      </Can>}
      <Can permission={permissaoEscala('maddox', 'ler')}>
        <Box as="section" borderWidth="1px" borderColor="border.subtle" rounded="sm" overflow="hidden">
          <Flex justify="space-between" align="center" gap={3} px={4} py={3} bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
            <Box><Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.1em" color="fg.muted">02 / HISTÓRICO DA INTERNAÇÃO</Text><Text fontSize="xs" color="fg.secondary" mt={1}>{historico ? `${historico.total} avaliação(ões)` : 'Registros de Maddox'}</Text></Box>
            <Button type="button" variant="outline" size="xs" rounded="sm" disabled={carregando} onClick={() => setRecarregar((valor) => valor + 1)}><Icon icon="lucide:refresh-cw" width={14} height={14} />Atualizar</Button>
          </Flex>
          {carregando ? <Box p={4}><TableSkeleton rows={3} cols={4} /></Box> : erroLista ? <Box p={4} role="alert"><Text fontSize="xs" color={{ base: 'rose.600', _dark: 'rose.400' }}>{erroLista}</Text><Button type="button" variant="outline" size="xs" rounded="sm" mt={3} onClick={() => setRecarregar((valor) => valor + 1)}>Tentar novamente</Button></Box> : !historico?.dados.length ? <EmptyState title="Nenhuma avaliação de Maddox" description="Não há registros desta escala para a internação selecionada." icon={<Icon icon="lucide:syringe" width={28} height={28} />} /> : <>
            <Box overflowX="auto"><Table.Root size="sm" css={{ '& th': { fontFamily: 'mono', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'fg.muted' } }}>
              <Table.Header bg="bg.subtle"><Table.Row>{['Data / hora', 'Responsável', 'Grau', 'Descrição'].map((titulo) => <Table.ColumnHeader key={titulo} px={4} py={3}>{titulo}</Table.ColumnHeader>)}</Table.Row></Table.Header>
              <Table.Body>{historico.dados.map((registro) => <Table.Row key={registro.id} _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}>
                <Table.Cell px={4} py={3} whiteSpace="nowrap" fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs">{dataHora.format(new Date(registro.data_hora_registro))}</Table.Cell>
                <Table.Cell px={4} py={3} fontSize="xs">{registro.usuario.nome}</Table.Cell>
                <Table.Cell px={4} py={3}><Badge rounded="sm" colorPalette="brand" fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="10px" whiteSpace="nowrap">Grau {registro.grau}</Badge></Table.Cell>
                <Table.Cell px={4} py={3} fontSize="xs" color="fg.secondary" minW="220px">{registro.descricao}</Table.Cell>
              </Table.Row>)}</Table.Body>
            </Table.Root></Box>
            {historico.total > limite && <Box px={4} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle"><Pagination paginaAtual={historico.pagina_atual} totalPaginas={historico.total_paginas} totalRegistros={historico.total} onPageChange={setPagina} /></Box>}
          </>}
        </Box>
      </Can>
      {!podeLer && !podeCriar && <Text fontSize="sm" color="fg.muted">Você não possui permissão para consultar ou registrar avaliações.</Text>}
    </Stack>
  </Box>;
}
