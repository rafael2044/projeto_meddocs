'use client';

import { rotuloSituacaoPrescricao } from '@/utils/prescricaoVigencia';


import { formatarTerapiaInalatoria } from '@/utils/terapiaInalatoria';
import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useState, useRef, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { ComponenteSolucao, Prescricao, ItemTipo } from '@/types/internacao/prescricao';
import { Internacao } from '@/types/internacao/internacao';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { exportToPDF } from '@/utils/pdfExport';
import { Icon } from '@iconify/react';
import { InterConsultaViewModal } from './InterConsultaViewModal';
import { configuracaoService } from '@/services/configuracaoService';
import type { OrientacaoImpressao } from '@/types/core/configuracao';

interface PrescricaoViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  prescricao: Prescricao;
  internacao: Pick<Internacao, 'data_internacao'> & {
    paciente?: Pick<NonNullable<Internacao['paciente']>, 'id' | 'nome' | 'numero_prontuario' | 'data_nascimento'>;
    leito?: { numero: string };
    setor?: { nome: string };
  };
}

export function PrescricaoViewModal({ isOpen, onClose, prescricao, internacao }: PrescricaoViewModalProps) {
  const [copiado, setCopiado] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [interConsultaSelecionada, setInterConsultaSelecionada] = useState<number | null>(null);

  const componentRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const [orientacao, setOrientacao] = useState<OrientacaoImpressao>('portrait');
  const [carregandoImpressao, setCarregandoImpressao] = useState(true);
  const [erroImpressao, setErroImpressao] = useState('');
  const [tentativaImpressao, setTentativaImpressao] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    setCarregandoImpressao(true);
    setErroImpressao('');
    configuracaoService.obterImpressao(controller.signal)
      .then((config) => {
        if (!controller.signal.aborted) setOrientacao(config.prescricao_orientacao);
      })
      .catch(() => {
        if (!controller.signal.aborted) setErroImpressao('Não foi possível carregar a orientação da impressão.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setCarregandoImpressao(false);
      });
    return () => controller.abort();
  }, [isOpen, tentativaImpressao]);

  const paisagem = orientacao === 'landscape';

  // Função auxiliar para garantir que detalhes_json seja um objeto
  const getDetalhes = (item: any) => {
    if (!item.detalhes_json) return {};
    if (typeof item.detalhes_json === 'string') {
      try {
        return JSON.parse(item.detalhes_json);
      } catch (e) {
        console.error('Erro ao parsear detalhes_json:', e);
        return {};
      }
    }
    return item.detalhes_json;
  };

  // Função para formatar as informações de exibição de um item reconstruindo a partir do detalhes_json se necessário
  const formatItemInfo = (it: any) => {
    const d = getDetalhes(it);
    const tipo = it.item_tipo;
    if (tipo === ItemTipo.INALACAO) return { ...formatarTerapiaInalatoria(d), hInicio: '' };

    // 1. DOSE
    let dose = d.dose || '';
    if (!dose) {
      if (d.dose_quantidade || d.doseQuantidade) dose = `${d.dose_quantidade || d.doseQuantidade} ${d.dose_unidade || d.doseUnidade || ''}`.trim();
      else if (d.quantidade) dose = `${d.quantidade} UN ${d.volume ? `(${d.volume}mL)` : ''}`.trim();
      else if (d.quantidade_exame) dose = `Quantidade: ${d.quantidade_exame}`;
    }
    if (dose === 'N/A') dose = '';

    // 2. VIA
    let via = d.via || d.via_original || '';
    if (via === 'N/A') via = '';

    // 3. FREQUÊNCIA
    let freq = d.frequencia || d.frequencia_original || '';
    if (tipo === 'HEMOTERAPIA' && !freq) {
      freq = (d.utilizar_frequencia || d.utilizarFrequencia) ? (d.frequencia_original || 'ACM') : 'Dose Única';
    }
    if (freq === 'N/A' || freq === 'ACM') freq = '';

    // 4. ORIENTAÇÃO / OBS
    let obs = d.orientacao || d.orientacao_original || '';
    if (d.reconstituicao && !obs.includes(d.reconstituicao)) {
      obs = [obs, `RECONST: ${d.reconstituicao}`].filter(Boolean).join(' | ');
    }

    // Reconstrução de orientações baseada no tipo para dados que não tem string formatada no banco
    if (tipo === 'HEMOTERAPIA') {
      const extras = [];
      const tipoSang = d.tipo_sanguineo || d.tipoSanguineo;
      const nivUrg = d.nivel_urgencia || d.nivelUrgencia;
      const diag = d.diagnostico;
      const indicacoes = d.indicacoes;

      if (tipoSang) extras.push(`Tipo Sanguíneo: ${tipoSang}`);
      if (nivUrg) extras.push(`Urgência: ${nivUrg}`);
      if (diag) extras.push(`Diagnóstico: ${diag}`);
      if (indicacoes?.length > 0) extras.push(`Indicações: ${indicacoes.join(', ')}`);

      const extraStr = extras.join(' | ');
      if (extraStr && !obs.toUpperCase().includes((tipoSang || '---').toUpperCase())) {
        obs = `${extraStr}${obs ? ` - Observação: ${obs}` : ''}`;
      }
    } else if (tipo === 'EXAME') {
      const extras = [];
      const hrCol = d.hr_coleta || d.hrColeta;
      const urg = d.urgencia;
      const leito = d.realiza_no_leito || d.realizaNoLeito;
      const cid = d.cid_selecionado || d.cidSelecionado;

      if (hrCol) extras.push(`Hora da Coleta: ${hrCol}`);
      if (urg) extras.push('Urgência');
      if (leito) extras.push('Realizar no Leito');
      if (cid?.codigo) extras.push(`Suspeita (CID): ${cid.codigo}`);

      const extraStr = extras.join(' | ');
      if (extraStr && !obs.toUpperCase().includes('HORA DA COLETA:')) {
        obs = `${extraStr}${obs ? ` | Observação: ${obs}` : ''}`;
      }
    } else if (tipo === ItemTipo.SORO) {
      const infusao = [];
      if (d.infusao_volume_ml) infusao.push(`Volume de infusão: ${d.infusao_volume_ml} ML`);
      if (d.infusao_horas || d.infusao_minutos) {
        const tempo = [
          d.infusao_horas && `${d.infusao_horas} h`,
          d.infusao_minutos && `${d.infusao_minutos} min`,
        ].filter(Boolean).join(' ');
        infusao.push(`Tempo de infusão: ${tempo}`);
      }
      if (d.velocidade) infusao.push(`Velocidade: ${d.velocidade}`);
      if (d.bomba_infusao) infusao.push('Em bomba de infusão');
      if (d.componentes_solucao?.length) {
        const componentes = (d.componentes_solucao as ComponenteSolucao[])
          .map(componente => `${componente.nome} (${componente.dose_quantidade} ${componente.dose_unidade})`);
        infusao.push(`Componentes da solução: ${componentes.join(' + ')}`);
      }
      obs = [...infusao, obs].filter(Boolean).join(' | ');
    }

    // 5. HORÁRIO INÍCIO
    const hInicio = it.horario_inicio || d.horario_inicio || d.horarioInicio || '';

    return { dose, via, freq, obs, hInicio };
  };

  const handleCopy = () => {
    const texto = `
PRESCRIÇÃO MÉDICA - ${internacao.paciente?.nome}
Data: ${new Date(prescricao.criado_em).toLocaleString('pt-BR')}
Profissional: ${prescricao.profissional?.nome} (${prescricao.profissional?.conselho?.sigla}: ${prescricao.profissional?.registro_conselho})

ITENS:
${prescricao.itens.map(it => {
  const { dose, via, freq, obs, hInicio } = formatItemInfo(it);
  let linha = `- ${it.item_nome || (it as any).medicamento_nome} | ${dose} | ${via} | ${freq}`;
  if (hInicio) linha += ` (Início: ${hInicio})`;
  if (obs) linha += ` | Observação: ${obs}`;
  return linha;
}).join('\n')}

ORIENTAÇÕES GERAIS:
${prescricao.orientacoes_gerais || 'Nenhuma'}
    `.trim();

    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
    toast.success('Texto copiado para a área de transferência');
  };

  const handleDownloadPDF = async () => {
    if (!componentRef.current || carregandoImpressao || erroImpressao) return;
    setIsDownloading(true);
    const toastId = toast.loading('Gerando arquivo PDF...');

    try {
      const fileName = `Prescricao_Medica_${internacao.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}_ID${prescricao.id}`;
      await exportToPDF(componentRef.current, fileName, { orientation: orientacao });
      toast.success('Download concluído!', { id: toastId });
    } catch (error) {
      toast.error('Erro ao gerar PDF para download.', { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    pageStyle: `@page { margin: 5mm; size: A4 ${orientacao}; } body { background: white !important; -webkit-print-color-adjust: exact; }`,
    documentTitle: `Prescricao_Medica_${internacao.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}_ID${prescricao.id}`,
    onBeforePrint: () => {
      toast.success('Preparando documento...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Documento pronto para impressão/PDF!', { id: 'pdf-toast' });
    }
  });

  if (!isOpen) return null;

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'CLINICSMART';
  const clinicname = process.env.NEXT_PUBLIC_CLINIC_NAME;

  // Agrupamento lógico dos itens para impressão (Medicações, Soros, Dietas, etc)
  const itensAgrupados = {
    'MEDICAÇÃO': prescricao.itens.filter(i => i.item_tipo === ItemTipo.MEDICACAO),
    'SOLUÇÕES': prescricao.itens.filter(i => i.item_tipo === ItemTipo.SORO),
    'HEMOTERAPIA': prescricao.itens.filter(i => i.item_tipo === ItemTipo.HEMOTERAPIA),
    'DIETA': prescricao.itens.filter(i => i.item_tipo === ItemTipo.DIETA || i.item_tipo === ItemTipo.DIETA_ENTERAL),
    'OXIGENOTERAPIA E INALAÇÃO': prescricao.itens.filter(i => i.item_tipo === ItemTipo.INALACAO),
    'EXAME': prescricao.itens.filter(i => i.item_tipo === ItemTipo.EXAME),
    'PROCEDIMENTO': prescricao.itens.filter(i => i.item_tipo === ItemTipo.PROCEDIMENTO),
    'MONITORIZAÇÃO': prescricao.itens.filter(i => i.item_tipo === ItemTipo.MONITORIZACAO),
    'INTER-CONSULTA': prescricao.itens.filter(i => i.item_tipo === ItemTipo.INTER_CONSULTA),
    'OUTROS': prescricao.itens.filter(i => ![
      ItemTipo.MEDICACAO, ItemTipo.SORO, ItemTipo.HEMOTERAPIA, ItemTipo.DIETA,
      ItemTipo.DIETA_ENTERAL, ItemTipo.INALACAO, ItemTipo.EXAME,
      ItemTipo.PROCEDIMENTO, ItemTipo.MONITORIZACAO, ItemTipo.INTER_CONSULTA
    ].includes(i.item_tipo))
  };

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={70}
        align="center"
        justify="center"
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p={4}
        color="slate.900"
        overflow="hidden"
        css={{
          '@media print': {
            padding: 0,
            background: 'white',
          },
        }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          rounded="3xl"
          shadow="2xl"
          w="full"
          maxW={paisagem ? 'calc(297mm + 104px)' : '5xl'}
          h="calc(100dvh - 32px)"
          minH={0}
          minW={0}
          overflow="hidden"
          css={{
            '@media print': {
              boxShadow: 'none',
              border: 'none',
              borderRadius: 0,
              width: '100%',
              maxWidth: 'none',
              height: 'auto',
              overflow: 'visible',
            },
          }}
        >
          {/* Cabeçalho do Modal */}
          <Flex
            px={8}
            py={5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
            justify="space-between"
            align="center"
            flexShrink={0}
            css={{ '@media print': { display: 'none' } }}
          >
            <HStack gap={3} wrap="wrap">
              <Box color="blue.600">
                <Icon icon="lucide:file-text" width={24} height={24} />
              </Box>
              <Heading as="h2" fontSize="xl" fontWeight="black" color="fg.primary" textTransform="uppercase" letterSpacing="tight">
                Prescrição Médica
              </Heading>
              <Badge
                colorPalette="blue"
                variant="subtle"
                px={3}
                py={1}
                fontSize="xs"
                rounded="xl"
                letterSpacing="widest"
              >
                #{prescricao.id}
              </Badge>
              <Badge
                colorPalette="slate"
                variant="subtle"
                px={3}
                py={1}
                fontSize="xs"
                rounded="xl"
                letterSpacing="widest"
              >
                {rotuloSituacaoPrescricao(prescricao)}
              </Badge>
            </HStack>
            <IconButton
              type="button"
              variant="outline"
              onClick={onClose}
              aria-label="Fechar modal"
              rounded="xl"
              bg={{ base: 'white', _dark: 'slate.800' }}
              borderColor="border.subtle"
              color="fg.muted"
              _hover={{ color: 'red.600', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
              shadow="sm"
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          <Box
            p={{ base: 4, sm: 10 }}
            overflow="auto"
            minH={0}
            minW={0}
            bg={{ base: 'rgba(226, 232, 240, 0.5)', _dark: 'slate.950' }}
            flex="1"
            css={{
              '@media print': {
                padding: 0,
                background: 'white',
                overflow: 'visible',
              },
            }}
          >
            <Flex w="max-content" minW="100%" justify="center" align="flex-start"
              css={{ '@media print': { width: '100%', minWidth: 0 } }}>
              {/* CONTAINER PARA IMPRESSÃO/DOWNLOAD */}
              <Box
                w="fit-content"
                flexShrink={0}
                borderWidth="1px"
                borderColor="slate.200"
                shadow="2xl"
                css={{
                  '@media print': {
                    width: '100%',
                    boxShadow: 'none',
                    border: 'none',
                  },
                }}
              >
                <Box
                  ref={componentRef}
                  className="print-area"
                  bg="white"
                  color="black"
                  p={{ base: 4, sm: 8 }}
                  shadow="sm"
                  borderWidth="1px"
                  borderColor="slate.300"
                  w={paisagem ? '297mm' : '210mm'}
                  minH={paisagem ? '210mm' : '297mm'}
                  h="fit-content"
                  fontSize="xs"
                  fontFamily="body"
                  lineHeight="tight"
                  css={{
                    '@media print': {
                      fontSize: '11px',
                      boxShadow: 'none',
                      border: 'none',
                      padding: 0,
                      margin: 0,
                      width: '100%',
                      minHeight: 0,
                    },
                  }}
                >
                  <CabecalhoInstituicao />

                  {/* CONTAINER PRINCIPAL */}
                  <Flex direction="column" borderWidth="2px" borderColor="black" w="full" h="full" minH={paisagem ? '188mm' : '275mm'} bg="white">
                    {/* Cabeçalho da Impressão */}
                    <Flex borderBottomWidth="2px" borderColor="black" flexShrink={0}>
                      <Flex direction="column" justify="center" w="50%" p={2} borderRightWidth="2px" borderColor="black">

                        <Text fontSize="10px">PRESCRIÇÃO MÉDICA - INTERNAÇÃO</Text>
                      </Flex>
                      <Grid w="50%" p={2} templateColumns="repeat(2, 1fr)" gap={1} fontSize="11px">
                        <Box>Prontuário: <b>{internacao.paciente?.numero_prontuario || internacao.paciente?.id || 'N/A'}</b></Box>
                        <Box>Data Internação: <b>{new Date(internacao.data_internacao).toLocaleDateString('pt-BR')}</b></Box>
                        <Box>Data Prescrição: <b>{new Date(prescricao.criado_em).toLocaleString('pt-BR')}</b></Box>
                        <Box>Vigência: <b>{prescricao.vigencia_fim ? new Date(prescricao.vigencia_fim).toLocaleString('pt-BR') : 'N/I'}</b></Box>
                        <Box>Acomodação: <b>{internacao.leito?.numero || 'N/A'} - {internacao.setor?.nome}</b></Box>
                      </Grid>
                    </Flex>

                    {prescricao.status === 'CANCELADA' && (
                      <Box borderBottomWidth="2px" borderColor="black" bg="red.100" p={2} textAlign="center" fontWeight="black" textTransform="uppercase" color="red.700">
                        Prescrição cancelada{prescricao.motivo_cancelamento ? ` — ${prescricao.motivo_cancelamento}` : ''}
                      </Box>
                    )}

                    {/* Dados do Paciente */}
                    <Flex direction="column" borderBottomWidth="2px" borderColor="black" flexShrink={0}>
                      <Flex borderBottomWidth="1px" borderColor="black" bg="gray.100">
                        <Box w="66.666%" p={1} borderRightWidth="1px" borderColor="black">
                          Paciente: <Box as="b" textTransform="uppercase">{internacao.paciente?.nome}</Box>
                        </Box>
                        <Box w="33.333%" p={1}>
                          Nasc.: <b>{internacao.paciente?.data_nascimento ? new Date(internacao.paciente.data_nascimento).toLocaleDateString('pt-BR') : '--'}</b>
                        </Box>
                      </Flex>
                    </Flex>

                    {/* Área de Itens Prescritos */}
                    <Flex direction="column" flex="1">
                      <Box fontWeight="bold" p={1} borderBottomWidth="1px" borderColor="black" bg="gray.200" textTransform="uppercase" textAlign="center" fontSize="10px" letterSpacing="widest" flexShrink={0}>
                        ITENS E CONDUTAS PRESCRITAS
                      </Box>

                      <Stack p={4} gap={4} flex="1">
                        {Object.entries(itensAgrupados).map(([grupo, itens]) => {
                          if (itens.length === 0) return null;
                          return (
                            <Box key={grupo} mb={4}>
                              <Heading as="h3" fontWeight="bold" fontSize="11px" textDecoration="underline" mb={1}>
                                {grupo}:
                              </Heading>
                              <Table.Root size="sm" w="full" fontSize="11px" mt={2} mb={2} bg="white" color="black">
                                <Table.Header>
                                  <Table.Row borderBottomWidth="1px" borderColor="gray.300" bg="transparent">
                                    <Table.ColumnHeader py={1} w={8} textAlign="center" color="black" fontSize="11px">#</Table.ColumnHeader>
                                    <Table.ColumnHeader py={1} color="black" fontSize="11px">Descrição do Item</Table.ColumnHeader>
                                    <Table.ColumnHeader py={1} w={40} color="black" fontSize="11px">Dose / Via</Table.ColumnHeader>
                                    <Table.ColumnHeader py={1} w={32} color="black" fontSize="11px">Frequência / Horário</Table.ColumnHeader>
                                  </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                  {itens.map((item, index) => {
                                    const { dose, via, freq, obs, hInicio } = formatItemInfo(item);
                                    const cancelado = Boolean(item.cancelado);

                                    return (
                                      <Table.Row
                                        key={item.id || index}
                                        borderBottomWidth="1px"
                                        borderColor="gray.100"
                                        bg={cancelado ? 'red.50' : 'transparent'}
                                      >
                                        <Table.Cell
                                          py={1.5}
                                          textAlign="center"
                                          fontWeight="bold"
                                          color={cancelado ? 'gray.500' : 'black'}
                                          textDecoration={cancelado ? 'line-through' : 'none'}
                                        >
                                          {index + 1}
                                        </Table.Cell>
                                        <Table.Cell py={1.5} pr={2} color={cancelado ? 'gray.500' : 'black'}>
                                          <Box
                                            as="span"
                                            fontWeight="bold"
                                            textTransform="uppercase"
                                            textDecoration={cancelado ? 'line-through' : 'none'}
                                          >
                                            {item.item_nome || (item as any).medicamento_nome}
                                          </Box>
                                          {cancelado && (
                                            <Box
                                              as="span"
                                              ml={1.5}
                                              px={1.5}
                                              py={0.5}
                                              rounded="sm"
                                              bg="red.600"
                                              color="white"
                                              fontSize="9px"
                                              fontWeight="bold"
                                              textTransform="uppercase"
                                            >
                                              CANCELADO
                                            </Box>
                                          )}
                                          {obs && (
                                            <Text
                                              fontSize="9px"
                                              fontStyle="italic"
                                              color="gray.600"
                                              mt={0.5}
                                              ml={2}
                                              textDecoration={cancelado ? 'line-through' : 'none'}
                                            >
                                              Obs: {obs}
                                            </Text>
                                          )}
                                          {cancelado && (
                                            <Text fontSize="9px" color="red.700" fontWeight="semibold" mt={0.5}>
                                              Cancelado
                                              {item.cancelado_em
                                                ? ` em ${new Date(item.cancelado_em).toLocaleString('pt-BR')}`
                                                : ''}
                                              {item.cancelado_por_nome ? ` por ${item.cancelado_por_nome}` : ''}
                                              {item.motivo_cancelamento ? ` — ${item.motivo_cancelamento}` : ''}
                                            </Text>
                                          )}
                                        </Table.Cell>
                                        <Table.Cell
                                          py={1.5}
                                          textTransform="uppercase"
                                          fontWeight="medium"
                                          color={cancelado ? 'gray.500' : 'black'}
                                          textDecoration={cancelado ? 'line-through' : 'none'}
                                        >
                                          {dose} {via && dose ? `- ${via}` : via}
                                        </Table.Cell>
                                        <Table.Cell
                                          py={1.5}
                                          textTransform="uppercase"
                                          fontWeight="medium"
                                          color={cancelado ? 'gray.500' : 'black'}
                                          textDecoration={cancelado ? 'line-through' : 'none'}
                                        >
                                          {freq || '--'}
                                          {hInicio && (
                                            <Text fontSize="9px" color={cancelado ? 'gray.500' : 'blue.600'} fontWeight="bold">
                                              Início: {hInicio}
                                            </Text>
                                          )}
                                        </Table.Cell>
                                      </Table.Row>
                                    );
                                  })}
                                </Table.Body>
                              </Table.Root>
                            </Box>
                          );
                        })}

                        {prescricao.orientacoes_gerais && (
                          <Box mt={6} borderWidth="1px" borderColor="gray.300" p={2} rounded="sm" bg="gray.50">
                            <Heading as="h3" fontWeight="bold" fontSize="11px" textDecoration="underline" mb={1}>
                              ORIENTAÇÕES GERAIS DA ENFERMAGEM:
                            </Heading>
                            <Text whiteSpace="pre-wrap" fontSize="11px" fontStyle="italic">
                              {prescricao.orientacoes_gerais}
                            </Text>
                          </Box>
                        )}
                      </Stack>
                    </Flex>

                    {/* ASSINATURAS com mt-auto */}
                    <Flex
                      direction={{ base: 'column', sm: 'row' }}
                      mt="auto"
                      flexShrink={0}
                      borderTopWidth="2px"
                      borderColor="black"
                    >
                      <Flex
                        direction="column"
                        align="center"
                        justify="flex-end"
                        textAlign="center"
                        w={{ base: 'full', sm: '50%' }}
                        p={4}
                        pt={12}
                        borderBottomWidth={{ base: '1px', sm: 0 }}
                        borderRightWidth={{ base: 0, sm: '1px' }}
                        borderColor="black"
                      >
                        <Box w="75%" borderTopWidth="1px" borderColor="black" mb={1} />
                        <Text fontWeight="bold" fontSize="11px">ASSINATURA DA ENFERMAGEM</Text>
                      </Flex>
                      <Flex
                        direction="column"
                        align="center"
                        justify="flex-end"
                        textAlign="center"
                        w={{ base: 'full', sm: '50%' }}
                        p={4}
                        pt={12}
                        bg="gray.50"
                      >
                        <Box w="75%" borderTopWidth="1px" borderColor="black" mb={1} />
                        <Text fontWeight="bold" fontSize="11px" textTransform="uppercase">Dr(a). {prescricao.profissional?.nome}</Text>
                        <Text fontSize="10px">{prescricao.profissional?.conselho?.sigla} {prescricao.profissional?.registro_conselho}</Text>
                      </Flex>
                    </Flex>
                  </Flex>

                  <Flex mt={2} fontSize="9px" color="gray.500" justify="space-between">
                    <Text>Impresso por: {user?.nome}</Text>
                    <Text>Data Hora impressão: {new Date().toLocaleString('pt-BR')}</Text>
                  </Flex>
                </Box>
              </Box>
            </Flex>
          </Box>

          {/* Botões do Footer */}
          {(carregandoImpressao || erroImpressao) && (
            <Flex px={8} py={3} align="center" gap={3} flexShrink={0} bg="bg.subtle" css={{ '@media print': { display: 'none' } }}>
              <Text role={erroImpressao ? 'alert' : 'status'} fontSize="xs" color={erroImpressao ? { base: 'rose.600', _dark: 'rose.400' } : 'fg.muted'}>
                {erroImpressao || 'Carregando configuração de impressão…'}
              </Text>
              {erroImpressao && <Button size="xs" variant="outline" rounded="sm" onClick={() => setTentativaImpressao((value) => value + 1)}>Tentar novamente</Button>}
            </Flex>
          )}
          <Flex
            px={8}
            py={5}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
            wrap="wrap"
            justify="flex-end"
            flexShrink={0}
            gap={3}
            css={{ '@media print': { display: 'none' } }}
          >
            <Button
              type="button"
              variant="outline"
              onClick={handleCopy}
              px={6}
              py={3}
              rounded="xl"
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
              bg={copiado ? { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.2)' } : 'bg.surface'}
              color={copiado ? 'emerald.600' : 'fg.secondary'}
              borderColor={copiado ? 'emerald.200' : 'border.strong'}
              _hover={{ bg: { base: 'slate.50', _dark: 'slate.800' } }}
            >
              <Icon icon="lucide:copy" width={16} height={16} />
              {copiado ? 'Copiado!' : 'Copiar Texto'}
            </Button>
            <Button
              type="button"
              variant="subtle"
              onClick={handleDownloadPDF}
              disabled={isDownloading || carregandoImpressao || !!erroImpressao}
              px={6}
              py={3}
              bg={{ base: 'slate.100', _dark: 'slate.800' }}
              color="fg.secondary"
              _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
              fontWeight="black"
              fontSize="10px"
              textTransform="uppercase"
              letterSpacing="0.3em"
              rounded="xl"
            >
              <Icon icon="lucide:download" width={16} height={16} />
              {isDownloading ? 'Gerando...' : 'Baixar PDF'}
            </Button>
            <Button
              type="button"
              onClick={() => gerarPDF()}
              disabled={isDownloading || carregandoImpressao || !!erroImpressao}
              px={8}
              py={3}
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              color="white"
              fontWeight="black"
              fontSize="10px"
              textTransform="uppercase"
              letterSpacing="0.3em"
              rounded="xl"
              shadow="lg"
            >
              <Icon icon="lucide:printer" width={16} height={16} />
              Imprimir Prescrição
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
