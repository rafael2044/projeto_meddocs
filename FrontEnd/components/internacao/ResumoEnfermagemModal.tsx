'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Badge, Box, Button, Dialog, Flex, Grid, Heading, HStack, IconButton, Portal, Spinner, Stack, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/contexts/AuthContext';
import { acessosResumoEnfermagem, permissaoResumoEnfermagem } from '@/config/permissoesEscalas';
import { internacaoService } from '@/services/internacaoService';
import { semanticaScore } from '@/components/escalas-assistenciais/PainelEscala';
import { classificarFugulin } from '@/components/escalas-assistenciais/fugulin';
import { getApiErrorMessage } from '@/utils/apiError';
import type { Internacao } from '@/types/internacao/internacao';
import type { HistoricoEnfermagem, ResumoEnfermagem, ResumoRegistroEscala } from '@/types/internacao/resumoEnfermagem';
import type { TipoEscala } from '@/services/escalaAssistencialService';

interface Props {
  internacao: Internacao;
  onClose: () => void;
  onHistorico: (secao: HistoricoEnfermagem) => void;
}
const nomesEscalas: Record<TipoEscala, string> = { glasgow: 'Glasgow (GCS-P)', braden: 'Braden', news: 'NEWS · protocolo local', fugulin: 'Fugulin', maddox: 'Maddox' };
const dataHora = (valor: string) => new Date(valor).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
const registroCivil = (registro: { data_registro: string; hora_registro: string }) => `${registro.data_registro.split('-').reverse().join('/')} ${registro.hora_registro.slice(0, 5)}`;
const numero = (valor: string | number) => Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function classificacao(tipo: TipoEscala, registro: ResumoRegistroEscala) {
  if (registro.score_total === 'NT') return 'Não testável';
  if (tipo === 'maddox') return registro.descricao || '';
  if (tipo === 'fugulin') return registro.classificacao || classificarFugulin(registro.score_total).rotulo;
  return semanticaScore(tipo, registro.score_total, Object.values(registro.pontos_parciais || {}).includes(3)).descricao;
}

export function ResumoEnfermagemModal(props: Props) {
  const { hasPermissions } = useAuth();
  if (!hasPermissions([permissaoResumoEnfermagem], true) || !acessosResumoEnfermagem.some((permissoes) => hasPermissions(permissoes, true))) return null;
  return <ConteudoResumoEnfermagem {...props} />;
}

function ConteudoResumoEnfermagem({ internacao, onClose, onHistorico }: Props) {
  const [dados, setDados] = useState<ResumoEnfermagem | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [revisao, setRevisao] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setDados(null); setErro(''); setCarregando(true);
    internacaoService.resumoEnfermagem(internacao.id, controller.signal)
      .then((resumo) => { if (!controller.signal.aborted) setDados(resumo); })
      .catch((error) => { if (!controller.signal.aborted) setErro(getApiErrorMessage(error, 'Não foi possível consultar o resumo da enfermagem.')); })
      .finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => controller.abort();
  }, [internacao.id, revisao]);

  function historico(secao: HistoricoEnfermagem) { onClose(); onHistorico(secao); }
  function secao(titulo: string, chave: HistoricoEnfermagem, conteudo: ReactNode) {
    return <Box as="section" borderWidth="1px" borderColor="border.subtle" rounded="sm" overflow="hidden">
      <Flex px={4} py={3} bg="bg.subtle" align="center" justify="space-between" gap={3} wrap="wrap">
        <Heading as="h3" fontSize="md" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>{titulo}</Heading>
        <Button size="xs" variant="outline" rounded="sm" onClick={() => historico(chave)}>Ver histórico<Icon icon="lucide:arrow-up-right" width={13} height={13} /></Button>
      </Flex><Box p={4}>{conteudo}</Box>
    </Box>;
  }
  function autoria(momento: string, nome?: string) {
    return <Text fontSize="11px" color="fg.muted" fontFamily="mono" fontVariantNumeric="tabular-nums" mb={3}>{momento} · {nome || 'Responsável não informado'}</Text>;
  }
  const semRegistro = <Text fontSize="sm" color="fg.muted">Sem registro.</Text>;
  const sinal = dados?.sinais_vitais;
  const balanco = dados?.balanco_hidrico;
  const evolucao = dados?.evolucao_enfermagem;
  const textoEvolucao = evolucao ? [evolucao.descricao, evolucao.subjetivo && `Subjetivo: ${evolucao.subjetivo}`, evolucao.objetivo && `Objetivo: ${evolucao.objetivo}`, evolucao.avaliacao && `Avaliação: ${evolucao.avaliacao}`, evolucao.plano && `Plano: ${evolucao.plano}`].filter(Boolean).join('\n\n') : '';

  return <Dialog.Root open onOpenChange={({ open }) => { if (!open) onClose(); }}>
    <Portal>
      <Dialog.Backdrop bg="blackAlpha.600" backdropFilter="blur(2px)" zIndex={1500} />
      <Dialog.Positioner zIndex={1500} p={4} display="flex" alignItems="center" justifyContent="center">
        <Dialog.Content maxW="4xl" w="full" maxH="90vh" m={0} display="flex" flexDirection="column" bg="bg.surface" color="fg.primary" borderWidth="1px" borderColor="border.subtle" borderTopWidth="2.5px" borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }} rounded="md" shadow="xl" overflow="hidden" style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
          <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" gap={4} flexShrink={0}>
            <Box><Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.18em" color={{ base: 'brand.600', _dark: 'brand.400' }}>ASSISTÊNCIA · CONSULTA DE ENFERMAGEM</Text>
              <Dialog.Title fontSize="2xl" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Resumo da Enfermagem</Dialog.Title>
              <Dialog.Description fontSize="xs" color="fg.secondary">{internacao.paciente?.nome} · Ficha {internacao.num_ficha}</Dialog.Description>
            </Box><IconButton aria-label="Fechar resumo" size="xs" variant="ghost" rounded="sm" onClick={onClose}><Icon icon="lucide:x" width={16} height={16} /></IconButton>
          </Flex>
          <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
            {carregando ? <HStack role="status" justify="center" p={8}><Spinner size="sm" /><Text fontSize="sm">Consultando registros…</Text></HStack> : erro ? <Text role="alert" color={{ base: 'rose.600', _dark: 'rose.400' }}>{erro}</Text> : dados && <Stack gap={4}>
              <Box bg="bg.subtle" borderLeftWidth="3px" borderLeftColor="brand.600" p={3} rounded="sm"><Text fontSize="xs">Cada avaliação tem seu próprio horário. As informações abaixo pertencem somente a esta internação e às seções que você pode consultar.</Text><Text mt={1} fontSize="11px" color="fg.muted" fontFamily="mono">Consulta em {dataHora(dados.consultado_em)}</Text></Box>
              {dados.acessos.sinais_vitais && secao('Últimos sinais vitais', 'sinais_vitais', sinal ? <>
                {autoria(registroCivil(sinal), sinal.profissional?.nome)}
                <Grid templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }} gap={3}>
                  {[
                    ['PA', `${sinal.pas}/${sinal.pad} mmHg`], ['PAM', `${numero(sinal.pam)} mmHg`],
                    ['Frequência cardíaca', `${sinal.frequencia_cardiaca} bpm`], ['Frequência respiratória', `${sinal.frequencia_respiratoria} irpm`],
                    ['Temperatura', `${numero(sinal.temperatura)} °C`], ['SpO₂', `${sinal.saturacao_o2}%`], ['Glicemia', `${sinal.glicemia} mg/dL`], ['Dor', `${sinal.escala_dor}/10`],
                  ].map(([rotulo, valor]) => <Box key={rotulo}><Text fontFamily="mono" fontSize="10px" color="fg.muted" textTransform="uppercase">{rotulo}</Text><Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="sm">{valor}</Text></Box>)}
                </Grid>{sinal.observacoes && <Text mt={3} fontSize="xs" whiteSpace="pre-wrap">{sinal.observacoes}</Text>}
              </> : semRegistro)}
              {dados.acessos.balanco_hidrico && secao('Balanço hídrico · últimas 24 horas', 'balanco_hidrico', balanco ? <>
                <Text fontFamily="mono" fontSize="11px" mb={3}>{dataHora(balanco.inicio)} até {dataHora(balanco.fim)}</Text>
                {!balanco.quantidade_registros ? <Text fontSize="sm" color="fg.muted">Sem registro neste período.</Text> : <>
                  {balanco.ultimo_registro && autoria(`Último: ${registroCivil(balanco.ultimo_registro)}`, balanco.ultimo_registro.profissional?.nome)}
                  {balanco.registros_com_volume ? <Grid templateColumns="repeat(3, 1fr)" gap={3}>{[['Ganhos', balanco.ganhos_ml], ['Perdas', balanco.perdas_ml], ['Saldo', balanco.saldo_ml]].map(([nome, valor]) => <Box key={nome}><Text fontFamily="mono" fontSize="10px" color="fg.muted">{nome}</Text><Text fontFamily="mono" fontVariantNumeric="tabular-nums">{numero(valor)} mL</Text></Box>)}</Grid> : <Text fontSize="sm" color="fg.muted">Sem volumes em mL registrados no período.</Text>}
                  {!!balanco.registros_com_peso && <Text mt={3} fontSize="xs">Registros em peso: ganhos {numero(balanco.ganhos_g)} g · perdas {numero(balanco.perdas_g)} g · saldo {numero(balanco.saldo_g)} g. Não somados aos volumes em mL.</Text>}
                  {!!balanco.registros_sem_medida && <Text mt={2} fontSize="xs" color="fg.muted">{balanco.registros_sem_medida} registro(s) sem volume ou peso, consultáveis no histórico.</Text>}
                  <Text mt={2} fontSize="11px" color="fg.muted">{balanco.quantidade_registros} registro(s) no período.</Text>
                </>}
              </> : semRegistro)}
              {dados.acessos.escalas.length > 0 && <Box><Heading as="h3" fontSize="lg" mb={3} style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Avaliações mais recentes por escala</Heading><Stack gap={3}>
                {dados.acessos.escalas.map((tipo) => {
                  const registro = dados.escalas[tipo];
                  return <Box key={tipo}>{secao(nomesEscalas[tipo], tipo, registro ? <>
                    {autoria(dataHora(registro.data_hora_registro), registro.usuario?.nome)}
                    <Badge colorPalette="brand" rounded="sm" fontFamily="mono">{registro.score_total === 'NT' ? 'Não testável' : `${tipo === 'maddox' ? 'Grau' : 'Pontuação'}: ${registro.score_total}`}</Badge>
                    <Text mt={2} fontSize="sm">{classificacao(tipo, registro)}</Text>
                  </> : semRegistro)}</Box>;
                })}
              </Stack></Box>}
              {dados.acessos.evolucao_enfermagem && secao('Última evolução de enfermagem', 'evolucao_enfermagem', evolucao ? <>
                {autoria(dataHora(evolucao.data_registro), evolucao.profissional?.nome)}
                <Text fontSize="sm" whiteSpace="pre-wrap">{textoEvolucao.slice(0, 240)}{textoEvolucao.length > 240 ? '…' : ''}</Text>
                {textoEvolucao.length > 240 && <Box as="details" mt={3}><Box as="summary" cursor="pointer" fontSize="xs" color={{ base: 'brand.600', _dark: 'brand.400' }}>Ler evolução completa</Box><Text mt={2} fontSize="sm" whiteSpace="pre-wrap">{textoEvolucao}</Text></Box>}
              </> : semRegistro)}
            </Stack>}
          </Box>
          <HStack px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end" flexShrink={0}>
            <Button variant="outline" rounded="sm" size="sm" disabled={carregando} onClick={() => setRevisao((valor) => valor + 1)}><Icon icon="lucide:refresh-cw" width={15} height={15} />{erro ? 'Tentar novamente' : 'Atualizar'}</Button>
            <Button colorPalette="brand" rounded="sm" size="sm" onClick={onClose}>Fechar</Button>
          </HStack>
        </Dialog.Content>
      </Dialog.Positioner>
    </Portal>
  </Dialog.Root>;
}
