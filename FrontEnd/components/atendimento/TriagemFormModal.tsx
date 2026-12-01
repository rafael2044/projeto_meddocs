'use client';

import { useState, useEffect, type FormEvent, type ReactNode } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
  RadioGroup,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { atendimentoService } from '@/services/atendimentoService';
import {
  Atendimento,
  StatusAtendimento,
  type ClassificacaoRisco,
  type DadosObstetricosTriagem,
  type PrioridadeLegal,
  type TipoTriagem,
} from '@/types/assistencial/atendimento';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  CLASSIFICACOES_RISCO,
  FLUXOGRAMAS_MANCHESTER,
  FLUXOGRAMAS_OBSTETRICOS,
  GLASGOW_MOTORA,
  GLASGOW_OCULAR,
  GLASGOW_VERBAL_ADULTO,
  GLASGOW_VERBAL_PEDIATRICO,
  PRIORIDADES_LEGAIS,
  TIPOS_TRIAGEM,
  calcularIdadeDetalhada,
} from './historico-saude/HistoricoSaudeConstantes';
import { EscalaDorVisual } from './historico-saude/EscalaDorVisual';
import { HistoricoSaudeCards } from './historico-saude/HistoricoSaudeCards';

interface TriagemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  atendimento: Atendimento;
}

function SecaoTriagem({
  icone,
  titulo,
  subtitulo,
  obrigatorio,
  badgeDireita,
  children,
}: {
  icone: string;
  titulo: string;
  subtitulo?: string;
  obrigatorio?: boolean;
  badgeDireita?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box
      p={5}
      rounded="2xl"
      bg="bg.subtle"
      borderWidth="1px"
      borderColor="border.subtle"
    >
      <Flex
        align="center"
        justify="space-between"
        gap={3}
        pb={3}
        mb={4}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        flexWrap="wrap"
      >
        <HStack gap={2.5}>
          <Flex
            w={7}
            h={7}
            rounded="lg"
            bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon={icone} width={16} height={16} />
          </Flex>
          <Box>
            <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
              {titulo}
              {obrigatorio && (
                <Text as="span" color="red.500" ml={1}>
                  *
                </Text>
              )}
            </Heading>
            {subtitulo && (
              <Text fontSize="11px" color="fg.muted">
                {subtitulo}
              </Text>
            )}
          </Box>
        </HStack>
        {badgeDireita}
      </Flex>
      {children}
    </Box>
  );
}

export function TriagemModal({
  isOpen,
  onClose,
  onSuccess,
  atendimento,
}: TriagemModalProps) {
  const [salvando, setSalvando] = useState(false);

  // Modelo de Triagem
  const [tipoTriagem, setTipoTriagem] = useState<TipoTriagem>('AMBULATORIAL');

  // Queixa e Fluxograma
  const [queixaPrincipal, setQueixaPrincipal] = useState('');
  const [fluxograma, setFluxograma] = useState('');

  // Sinais Vitais
  const [temperatura, setTemperatura] = useState('');
  const [frequenciaCardiaca, setFrequenciaCardiaca] = useState('');
  const [pressaoSistolica, setPressaoSistolica] = useState('');
  const [pressaoDiastolica, setPressaoDiastolica] = useState('');
  const [frequenciaRespiratoria, setFrequenciaRespiratoria] = useState('');
  const [saturacao, setSaturacao] = useState('');
  const [peso, setPeso] = useState('');
  const [altura, setAltura] = useState('');
  const [glicemia, setGlicemia] = useState('');
  const [escalaDor, setEscalaDor] = useState<number>(0);

  // Glasgow (Emergência)
  const [glasgowOcular, setGlasgowOcular] = useState('');
  const [glasgowVerbal, setGlasgowVerbal] = useState('');
  const [glasgowMotora, setGlasgowMotora] = useState('');

  // Obstétrica
  const [dum, setDum] = useState('');
  const [igSemanas, setIgSemanas] = useState('');
  const [igDias, setIgDias] = useState('');
  const [gestacoes, setGestacoes] = useState('');
  const [partos, setPartos] = useState('');
  const [abortos, setAbortos] = useState('');
  const [bcf, setBcf] = useState('');
  const [dinamicaUterina, setDinamicaUterina] = useState('');
  const [movimentosFetais, setMovimentosFetais] = useState('');
  const [perdaLiquido, setPerdaLiquido] = useState(false);
  const [sangramentoVaginal, setSangramentoVaginal] = useState(false);
  const [cefaleiaEscotomas, setCefaleiaEscotomas] = useState(false);
  const [edemaImportante, setEdemaImportante] = useState(false);
  const [obsObstetricas, setObsObstetricas] = useState('');

  // Prioridade Legal e Classificação de Risco
  const [prioridadeLegal, setPrioridadeLegal] = useState<PrioridadeLegal>('NENHUMA');
  const [classificacaoRisco, setClassificacaoRisco] = useState<ClassificacaoRisco | ''>('');

  useEffect(() => {
    if (!isOpen || !atendimento) return;

    setTipoTriagem(atendimento.tipo_triagem || 'AMBULATORIAL');
    setQueixaPrincipal(atendimento.queixa_principal || '');
    setFluxograma(atendimento.fluxograma_triagem || '');
    setTemperatura(atendimento.temperatura != null ? String(atendimento.temperatura) : '');
    setFrequenciaCardiaca(
      atendimento.frequencia_card != null ? String(atendimento.frequencia_card) : '',
    );

    if (atendimento.pressao_sistolica != null || atendimento.pressao_diastolica != null) {
      setPressaoSistolica(
        atendimento.pressao_sistolica != null ? String(atendimento.pressao_sistolica) : '',
      );
      setPressaoDiastolica(
        atendimento.pressao_diastolica != null ? String(atendimento.pressao_diastolica) : '',
      );
    } else if (atendimento.pressao_arterial?.includes('/')) {
      const [pas, pad] = atendimento.pressao_arterial.split('/');
      setPressaoSistolica(pas?.trim() || '');
      setPressaoDiastolica(pad?.trim() || '');
    } else {
      setPressaoSistolica('');
      setPressaoDiastolica('');
    }

    setFrequenciaRespiratoria(
      atendimento.frequencia_respiratoria != null ? String(atendimento.frequencia_respiratoria) : '',
    );
    setSaturacao(
      atendimento.saturacao_oxigenio != null ? String(atendimento.saturacao_oxigenio) : '',
    );
    setPeso(atendimento.peso != null ? String(atendimento.peso) : '');
    setAltura(atendimento.altura != null ? String(atendimento.altura) : '');
    setGlicemia(atendimento.glicemia != null ? String(atendimento.glicemia) : '');
    setEscalaDor(atendimento.escala_de_dor != null ? Number(atendimento.escala_de_dor) : 0);
    setGlasgowOcular(atendimento.glasgow_ocular != null ? String(atendimento.glasgow_ocular) : '');
    setGlasgowVerbal(atendimento.glasgow_verbal != null ? String(atendimento.glasgow_verbal) : '');
    setGlasgowMotora(atendimento.glasgow_motora != null ? String(atendimento.glasgow_motora) : '');
    setPrioridadeLegal(atendimento.prioridade_legal || 'NENHUMA');
    setClassificacaoRisco(atendimento.classificacao_risco || '');

    const obs = atendimento.dados_obstetricos;
    setDum(obs?.dum || '');
    setIgSemanas(obs?.idade_gestacional_semanas != null ? String(obs.idade_gestacional_semanas) : '');
    setIgDias(obs?.idade_gestacional_dias != null ? String(obs.idade_gestacional_dias) : '');
    setGestacoes(obs?.gestacoes != null ? String(obs.gestacoes) : '');
    setPartos(obs?.partos != null ? String(obs.partos) : '');
    setAbortos(obs?.abortos != null ? String(obs.abortos) : '');
    setBcf(obs?.bcf != null ? String(obs.bcf) : '');
    setDinamicaUterina(obs?.dinamica_uterina || '');
    setMovimentosFetais(obs?.movimentos_fetais || '');
    setPerdaLiquido(Boolean(obs?.perda_liquido));
    setSangramentoVaginal(Boolean(obs?.sangramento_vaginal));
    setCefaleiaEscotomas(Boolean(obs?.cefaleia_escotomas));
    setEdemaImportante(Boolean(obs?.edema_importante));
    setObsObstetricas(obs?.observacoes || '');
  }, [isOpen, atendimento]);

  if (!isOpen || !atendimento) return null;

  const isEmergencia = tipoTriagem === 'EMERGENCIA';
  const isObstetrica = tipoTriagem === 'OBSTETRICA';
  const usaClassificacaoRisco = isEmergencia || isObstetrica;

  const paciente = atendimento.paciente;
  const idade = calcularIdadeDetalhada(paciente?.data_nascimento);
  const isPediatrico = Boolean(paciente?.data_nascimento) && idade.anos < 2;
  const opcoesVerbal = isPediatrico ? GLASGOW_VERBAL_PEDIATRICO : GLASGOW_VERBAL_ADULTO;

  const pasNum = pressaoSistolica ? Number(pressaoSistolica) : null;
  const padNum = pressaoDiastolica ? Number(pressaoDiastolica) : null;
  const pamCalculada =
    pasNum != null && padNum != null && !Number.isNaN(pasNum) && !Number.isNaN(padNum)
      ? Math.round(((pasNum + 2 * padNum) / 3) * 10) / 10
      : null;

  const glasgowTotal =
    glasgowOcular && glasgowVerbal && glasgowMotora
      ? Number(glasgowOcular) + Number(glasgowVerbal) + Number(glasgowMotora)
      : null;

  const handleDumChange = (novaDum: string) => {
    setDum(novaDum);
    if (!novaDum) return;
    const dtDum = new Date(`${novaDum}T00:00:00`);
    if (Number.isNaN(dtDum.getTime())) return;
    const diffDias = Math.floor((Date.now() - dtDum.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDias >= 0 && diffDias <= 320) {
      setIgSemanas(String(Math.floor(diffDias / 7)));
      setIgDias(String(diffDias % 7));
    }
  };

  const montarDadosObstetricos = (): DadosObstetricosTriagem | null => {
    if (!isObstetrica) return null;
    return {
      dum: dum || null,
      idade_gestacional_semanas: igSemanas ? Number(igSemanas) : null,
      idade_gestacional_dias: igDias ? Number(igDias) : null,
      gestacoes: gestacoes ? Number(gestacoes) : null,
      partos: partos ? Number(partos) : null,
      abortos: abortos ? Number(abortos) : null,
      bcf: bcf ? Number(bcf) : null,
      dinamica_uterina: dinamicaUterina || null,
      movimentos_fetais: movimentosFetais || null,
      perda_liquido: perdaLiquido,
      sangramento_vaginal: sangramentoVaginal,
      cefaleia_escotomas: cefaleiaEscotomas,
      edema_importante: edemaImportante,
      observacoes: obsObstetricas.trim() || null,
    };
  };

  const montarPayload = (concluir: boolean) => {
    const pas = pressaoSistolica ? Number(pressaoSistolica) : null;
    const pad = pressaoDiastolica ? Number(pressaoDiastolica) : null;
    return {
      tipo_triagem: tipoTriagem,
      queixa_principal: queixaPrincipal.trim() || undefined,
      fluxograma_triagem: usaClassificacaoRisco ? fluxograma || null : null,
      temperatura: temperatura ? Number(temperatura) : undefined,
      frequencia_card: frequenciaCardiaca ? Number(frequenciaCardiaca) : undefined,
      pressao_sistolica: pas,
      pressao_diastolica: pad,
      pressao_arterial: pas != null && pad != null ? `${pas}/${pad}` : undefined,
      pam: pamCalculada,
      frequencia_respiratoria: frequenciaRespiratoria ? Number(frequenciaRespiratoria) : undefined,
      saturacao_oxigenio: saturacao ? Number(saturacao) : undefined,
      peso: peso ? Number(peso) : null,
      altura: altura ? Number(altura) : null,
      glicemia: glicemia ? Number(glicemia) : null,
      escala_de_dor: escalaDor,
      glasgow_ocular: isEmergencia && glasgowOcular ? Number(glasgowOcular) : null,
      glasgow_verbal: isEmergencia && glasgowVerbal ? Number(glasgowVerbal) : null,
      glasgow_motora: isEmergencia && glasgowMotora ? Number(glasgowMotora) : null,
      glasgow_total: isEmergencia ? glasgowTotal : null,
      prioridade_legal: prioridadeLegal,
      classificacao_risco: usaClassificacaoRisco
        ? ((classificacaoRisco || null) as ClassificacaoRisco | null)
        : null,
      dados_obstetricos: montarDadosObstetricos(),
      ...(concluir
        ? {
            data_termino_triagem: new Date().toISOString(),
            status: StatusAtendimento.AGUARDANDO_ATENDIMENTO,
          }
        : {
            status: StatusAtendimento.EM_TRIAGEM,
          }),
    };
  };

  const handleSalvarRascunho = async () => {
    setSalvando(true);
    try {
      await atendimentoService.update(atendimento.id, montarPayload(false));
      toast.success('Rascunho da triagem salvo!');
      onSuccess?.();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao salvar rascunho da triagem.'));
    } finally {
      setSalvando(false);
    }
  };

  const handleConcluir = async (e: FormEvent) => {
    e.preventDefault();
    if (!queixaPrincipal.trim()) {
      toast.error('Descreva a queixa principal do paciente.');
      return;
    }
    if (usaClassificacaoRisco && !fluxograma) {
      toast.error('Selecione o fluxograma de triagem.');
      return;
    }
    if (isEmergencia && (!glasgowOcular || !glasgowVerbal || !glasgowMotora)) {
      toast.error('Preencha todos os campos da Escala de Glasgow.');
      return;
    }
    if (usaClassificacaoRisco && !classificacaoRisco) {
      toast.error('Selecione a classificação de risco do paciente.');
      return;
    }

    setSalvando(true);
    try {
      await atendimentoService.update(atendimento.id, montarPayload(true));
      toast.success('Triagem concluída! Paciente encaminhado para a fila médica.');
      onSuccess?.();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao concluir triagem.'));
    } finally {
      setSalvando(false);
    }
  };

  const inputStyles = {
    size: 'sm' as const,
    rounded: 'xl',
    bg: 'bg.surface',
    borderColor: 'border.subtle',
    color: 'fg.primary',
    fontSize: 'sm',
  };

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'semibold',
    color: 'fg.secondary',
    mb: 1.5,
  };

  const dataNascimentoFmt = paciente?.data_nascimento
    ? new Date(`${paciente.data_nascimento.slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR')
    : '—';
  const entradaFmt = atendimento.criado_em
    ? new Date(atendimento.criado_em).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  const listaFluxogramas = isObstetrica ? FLUXOGRAMAS_OBSTETRICOS : FLUXOGRAMAS_MANCHESTER;
  const classificacoesExibidas = isObstetrica
    ? CLASSIFICACOES_RISCO.filter((c) => c.valor !== 'FLUXO_BRANCO')
    : CLASSIFICACOES_RISCO;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.65)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
      color="fg.primary"
      overflow="hidden"
    >
      <Flex
        as="form"
        onSubmit={handleConcluir}
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="6xl"
        h="94vh"
        direction="column"
        overflow="hidden"
      >
        {/* CABEÇALHO + SELETOR DE MODELO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="mdi:clipboard-vitals" width={24} height={24} />
            </Flex>
            <Box>
              <Flex align="center" gap={2} flexWrap="wrap">
                <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {TIPOS_TRIAGEM.find((t) => t.valor === tipoTriagem)?.label || 'Triagem'}
                </Heading>
                <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="11px">
                  Ficha #{atendimento.num_ficha}
                </Badge>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {atendimento.especialidade?.nome
                  ? `Especialidade: ${atendimento.especialidade.nome}`
                  : TIPOS_TRIAGEM.find((t) => t.valor === tipoTriagem)?.descricao}
              </Text>
            </Box>
          </HStack>

          <HStack gap={2.5} ml="auto">
            <Box w={{ base: '200px', sm: '230px' }}>
              {(() => {
                const _col1 = createListCollection({ items: [...TIPOS_TRIAGEM.map((t) => ({ value: String(t.valor), label: String(t.label) }))] });
                return (
                  <Select.Root collection={_col1} value={String((tipoTriagem) ?? '') !== '' ? [String(tipoTriagem)] : []} onValueChange={(details) => {
                    const novo = (details.value[0] ?? '') as TipoTriagem;
                    setTipoTriagem(novo);
                    setFluxograma('');
                  }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle" fontSize="xs" fontWeight="semibold">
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

            <IconButton
              type="button"
              variant="ghost"
              size="sm"
              rounded="lg"
              color="fg.muted"
              disabled={salvando}
              onClick={onClose}
              aria-label="Fechar"
              title="Fechar"
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </HStack>
        </Flex>

        {/* CORPO COM SCROLL SEGURO */}
        <Box flex={1} overflowY="auto" p={{ base: 4, sm: 6 }}>
          <Stack gap={5}>
            {/* 1. Informações do Paciente */}
            <SecaoTriagem icone="lucide:user-round" titulo="Informações do Paciente">
              <SimpleGrid columns={{ base: 2, md: 3, lg: 5 }} gap={4}>
                <Box>
                  <Text fontSize="11px" color="fg.muted">Nome</Text>
                  <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                    {paciente?.nome || '—'}
                    {paciente?.sexo ? ` (${paciente.sexo})` : ''}
                  </Text>
                  {paciente?.numero_prontuario && (
                    <Text fontSize="11px" color="fg.muted">
                      Prontuário: {paciente.numero_prontuario}
                    </Text>
                  )}
                </Box>
                <Box>
                  <Text fontSize="11px" color="fg.muted">Data de Nascimento</Text>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    {dataNascimentoFmt}
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="11px" color="fg.muted">Idade</Text>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    {idade.textoCompleto}
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="11px" color="fg.muted">Senha</Text>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    {atendimento.senha?.codigo || `#${atendimento.num_ficha}`}
                  </Text>
                </Box>
                <Box>
                  <Text fontSize="11px" color="fg.muted">Data/Hora de Entrada</Text>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    {entradaFmt}
                  </Text>
                </Box>
              </SimpleGrid>
            </SecaoTriagem>

            {/* 2. Queixa Principal */}
            <SecaoTriagem
              icone="lucide:message-square-text"
              titulo="Queixa Principal"
              obrigatorio
            >
              <Textarea
                rows={3}
                maxLength={1000}
                rounded="xl"
                bg="bg.surface"
                borderColor="border.subtle"
                fontSize="sm"
                placeholder="Descreva a queixa principal do paciente..."
                value={queixaPrincipal}
                onChange={(e) => setQueixaPrincipal(e.target.value)}
              />
              <Text fontSize="11px" color="fg.muted" textAlign="right" mt={1}>
                {queixaPrincipal.length}/1000
              </Text>
            </SecaoTriagem>

            {/* 3. Fluxograma (apenas Emergência e Obstétrica) */}
            {usaClassificacaoRisco && (
              <SecaoTriagem
                icone="lucide:git-branch"
                titulo={isObstetrica ? 'Fluxograma Obstétrico' : 'Fluxograma'}
                subtitulo={
                  isObstetrica
                    ? 'Acolhimento e Classificação de Risco em Obstetrícia'
                    : 'Protocolo de Manchester'
                }
                obrigatorio
              >
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: '', label: "Selecionar fluxograma..." }, ...listaFluxogramas.map((f) => ({ value: String(f), label: String(f) }))] });
                  return (
                    <Select.Root collection={_col2} value={[String((fluxograma) ?? '')]} onValueChange={(details) => setFluxograma((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle" fontSize="sm">
                          <Select.ValueText placeholder="Selecionar fluxograma..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {_col2.items.map((item) => (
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
              </SecaoTriagem>
            )}

            {/* 4. Avaliação Obstétrica (apenas Obstétrica) */}
            {isObstetrica && (
              <SecaoTriagem
                icone="lucide:baby"
                titulo="Avaliação Obstétrica"
                subtitulo="Idade gestacional, paridade, vitalidade fetal e sinais de alerta"
              >
                <Stack gap={4}>
                  <SimpleGrid columns={{ base: 2, md: 3, lg: 6 }} gap={3.5}>
                    <Box>
                      <chakra.label {...labelStyles}>DUM</chakra.label>
                      <Input
                        type="date"
                        value={dum}
                        onChange={(e) => handleDumChange(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                    <Box>
                      <chakra.label {...labelStyles}>IG (Semanas)</chakra.label>
                      <Input
                        type="number"
                        min={0}
                        max={45}
                        placeholder="Ex.: 38"
                        value={igSemanas}
                        onChange={(e) => setIgSemanas(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                    <Box>
                      <chakra.label {...labelStyles}>IG (Dias)</chakra.label>
                      <Input
                        type="number"
                        min={0}
                        max={6}
                        placeholder="0–6"
                        value={igDias}
                        onChange={(e) => setIgDias(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                    <Box>
                      <chakra.label {...labelStyles}>Gestações (G)</chakra.label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={gestacoes}
                        onChange={(e) => setGestacoes(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                    <Box>
                      <chakra.label {...labelStyles}>Partos (P)</chakra.label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={partos}
                        onChange={(e) => setPartos(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                    <Box>
                      <chakra.label {...labelStyles}>Abortos (A)</chakra.label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={abortos}
                        onChange={(e) => setAbortos(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 1, md: 3 }} gap={3.5}>
                    <Box>
                      <chakra.label {...labelStyles}>BCF (bpm)</chakra.label>
                      <Input
                        type="number"
                        placeholder="Ex.: 140"
                        value={bcf}
                        onChange={(e) => setBcf(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                    <Box>
                      <chakra.label {...labelStyles}>Dinâmica Uterina</chakra.label>
                      {(() => {
                        const _col3 = createListCollection({ items: [{ value: '', label: "Selecionar..." }, { value: "AUSENTE", label: "Ausente" }, { value: "IRREGULAR", label: "Irregular" }, { value: "REGULAR", label: "Regular (Trabalho de parto)" }, { value: "HIPERTONIA", label: "Hipertonia / Taquissistolia" }] });
                        return (
                          <Select.Root collection={_col3} value={[String((dinamicaUterina) ?? '')]} onValueChange={(details) => setDinamicaUterina((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                                <Select.ValueText placeholder="Selecionar..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col3.items.map((item) => (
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
                    <Box>
                      <chakra.label {...labelStyles}>Movimentos Fetais</chakra.label>
                      {(() => {
                        const _col4 = createListCollection({ items: [{ value: '', label: "Selecionar..." }, { value: "PRESENTES", label: "Presentes / Normais" }, { value: "DIMINUIDOS", label: "Diminuídos" }, { value: "AUSENTES", label: "Ausentes" }] });
                        return (
                          <Select.Root collection={_col4} value={[String((movimentosFetais) ?? '')]} onValueChange={(details) => setMovimentosFetais((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                                <Select.ValueText placeholder="Selecionar..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col4.items.map((item) => (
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
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 2, md: 4 }} gap={2.5}>
                    {[
                      { label: 'Perda de líquido', checked: perdaLiquido, onChange: setPerdaLiquido },
                      { label: 'Sangramento vaginal', checked: sangramentoVaginal, onChange: setSangramentoVaginal },
                      { label: 'Cefaleia / Escotomas', checked: cefaleiaEscotomas, onChange: setCefaleiaEscotomas },
                      { label: 'Edema importante', checked: edemaImportante, onChange: setEdemaImportante },
                    ].map((sinal) => (
                      <chakra.label
                        key={sinal.label}
                        display="flex"
                        alignItems="center"
                        gap={2}
                        p={2.5}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor={sinal.checked ? 'rose.400' : 'border.subtle'}
                        bg={sinal.checked ? { base: 'rose.50', _dark: 'rose.950/30' } : 'bg.surface'}
                        cursor="pointer"
                        fontSize="xs"
                        fontWeight="medium"
                      >
                        <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(sinal.checked)} onCheckedChange={(details) => sinal.onChange(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                        {sinal.label}
                      </chakra.label>
                    ))}
                  </SimpleGrid>

                  <Box>
                    <chakra.label {...labelStyles}>Observações Obstétricas</chakra.label>
                    <Textarea
                      rows={2}
                      rounded="xl"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      fontSize="sm"
                      placeholder="Anotações adicionais da avaliação obstétrica..."
                      value={obsObstetricas}
                      onChange={(e) => setObsObstetricas(e.target.value)}
                    />
                  </Box>
                </Stack>
              </SecaoTriagem>
            )}

            {/* 5. Sinais Vitais + Escala de Dor */}
            <SecaoTriagem
              icone="lucide:activity"
              titulo="Sinais Vitais"
              subtitulo="Parâmetros fisiológicos e avaliação de dor"
              obrigatorio
            >
              <Stack gap={4}>
                <SimpleGrid columns={{ base: 2, md: 3, lg: 5 }} gap={3.5}>
                  <Box>
                    <chakra.label {...labelStyles}>Temperatura (°C)</chakra.label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="Ex.: 36.5"
                      value={temperatura}
                      onChange={(e) => setTemperatura(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Freq. Cardíaca (bpm)</chakra.label>
                    <Input
                      type="number"
                      placeholder="Ex.: 80"
                      value={frequenciaCardiaca}
                      onChange={(e) => setFrequenciaCardiaca(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Sistólica (mmHg)</chakra.label>
                    <Input
                      type="number"
                      placeholder="Ex.: 120"
                      value={pressaoSistolica}
                      onChange={(e) => setPressaoSistolica(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Diastólica (mmHg)</chakra.label>
                    <Input
                      type="number"
                      placeholder="Ex.: 80"
                      value={pressaoDiastolica}
                      onChange={(e) => setPressaoDiastolica(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>PAM (mmHg)</chakra.label>
                    <Input
                      readOnly
                      value={pamCalculada != null ? String(pamCalculada) : ''}
                      placeholder="Automático"
                      {...inputStyles}
                      bg="bg.muted"
                      color="fg.muted"
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Freq. Respiratória (rpm)</chakra.label>
                    <Input
                      type="number"
                      placeholder="Ex.: 16"
                      value={frequenciaRespiratoria}
                      onChange={(e) => setFrequenciaRespiratoria(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Saturação O₂ (%)</chakra.label>
                    <Input
                      type="number"
                      placeholder="Ex.: 98"
                      value={saturacao}
                      onChange={(e) => setSaturacao(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Peso (kg)</chakra.label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="Ex.: 70.5"
                      value={peso}
                      onChange={(e) => setPeso(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Altura (cm)</chakra.label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="Ex.: 170"
                      value={altura}
                      onChange={(e) => setAltura(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                  <Box>
                    <chakra.label {...labelStyles}>Glicemia (mg/dL)</chakra.label>
                    <Input
                      type="number"
                      placeholder="Ex.: 95"
                      value={glicemia}
                      onChange={(e) => setGlicemia(e.target.value)}
                      {...inputStyles}
                    />
                  </Box>
                </SimpleGrid>

                <EscalaDorVisual valor={escalaDor} onChange={setEscalaDor} />
              </Stack>
            </SecaoTriagem>

            {/* 6. Histórico de Saúde Persistente */}
            <SecaoTriagem
              icone="lucide:folder-heart"
              titulo="Histórico de Saúde"
              subtitulo="Informações salvas permanentemente no prontuário do paciente"
            >
              <HistoricoSaudeCards
                pacienteId={atendimento.paciente_id}
                paciente={paciente}
              />
            </SecaoTriagem>

            {/* 7. Escala de Glasgow (apenas Emergência) */}
            {isEmergencia && (
              <SecaoTriagem
                icone="lucide:brain"
                titulo="Escala de Glasgow"
                obrigatorio
                badgeDireita={
                  <HStack gap={2}>
                    <Badge variant="outline" rounded="full" px={2.5} py={0.5} fontSize="11px">
                      {isPediatrico ? 'Pediátrico (< 2 anos)' : 'Adulto (≥ 2 anos)'}
                    </Badge>
                    {glasgowTotal != null && (
                      <Badge
                        colorPalette={
                          glasgowTotal <= 8 ? 'red' : glasgowTotal <= 12 ? 'amber' : 'green'
                        }
                        variant="solid"
                        rounded="full"
                        px={2.5}
                        py={0.5}
                        fontSize="11px"
                      >
                        Total: {glasgowTotal}/15
                      </Badge>
                    )}
                  </HStack>
                }
              >
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
                  <Box>
                    <chakra.label {...labelStyles}>Abertura Ocular (E)</chakra.label>
                    {(() => {
                      const _col5 = createListCollection({ items: [{ value: '', label: "Selecionar..." }, ...GLASGOW_OCULAR.map((op) => ({ value: String(op.valor), label: String(op.label) }))] });
                      return (
                        <Select.Root collection={_col5} value={[String((glasgowOcular) ?? '')]} onValueChange={(details) => setGlasgowOcular((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                              <Select.ValueText placeholder="Selecionar..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col5.items.map((item) => (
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
                  <Box>
                    <chakra.label {...labelStyles}>Resposta Verbal (V)</chakra.label>
                    {(() => {
                      const _col6 = createListCollection({ items: [{ value: '', label: "Selecionar..." }, ...opcoesVerbal.map((op) => ({ value: String(op.valor), label: String(op.label) }))] });
                      return (
                        <Select.Root collection={_col6} value={[String((glasgowVerbal) ?? '')]} onValueChange={(details) => setGlasgowVerbal((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                              <Select.ValueText placeholder="Selecionar..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col6.items.map((item) => (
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
                  <Box>
                    <chakra.label {...labelStyles}>Resposta Motora (M)</chakra.label>
                    {(() => {
                      const _col7 = createListCollection({ items: [{ value: '', label: "Selecionar..." }, ...GLASGOW_MOTORA.map((op) => ({ value: String(op.valor), label: String(op.label) }))] });
                      return (
                        <Select.Root collection={_col7} value={[String((glasgowMotora) ?? '')]} onValueChange={(details) => setGlasgowMotora((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger rounded="xl" bg="bg.surface" borderColor="border.subtle">
                              <Select.ValueText placeholder="Selecionar..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col7.items.map((item) => (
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
                </SimpleGrid>
              </SecaoTriagem>
            )}

            {/* 8. Prioridades Legais */}
            <SecaoTriagem
              icone="lucide:scale"
              titulo="Prioridades Legais"
              obrigatorio
            >
              <SimpleGrid columns={{ base: 2, md: 4, lg: 7 }} gap={2.5}>
                {PRIORIDADES_LEGAIS.map((prio) => {
                  const selecionado = prioridadeLegal === prio.valor;
                  return (
                    <chakra.label
                      key={prio.valor}
                      display="flex"
                      alignItems="flex-start"
                      gap={2}
                      p={2.5}
                      rounded="xl"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      borderColor={selecionado ? 'brand.500' : 'border.subtle'}
                      bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/30' } : 'bg.surface'}
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={selecionado ? String('on') : ''} onValueChange={() => setPrioridadeLegal(prio.valor)} name="prioridade_legal" mt={0.5}><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Box lineHeight="tight">
                        <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                          {prio.label}
                        </Text>
                        {prio.lei && (
                          <Text fontSize="10px" color="fg.muted" mt={0.5}>
                            {prio.lei}
                          </Text>
                        )}
                      </Box>
                    </chakra.label>
                  );
                })}
              </SimpleGrid>
            </SecaoTriagem>

            {/* 9. Procedimento SIGTAP + Classificação de Risco (apenas Emergência e Obstétrica) */}
            {usaClassificacaoRisco && (
              <>
                <SecaoTriagem icone="lucide:file-badge" titulo="Procedimento SIGTAP">
                  <HStack gap={2.5} flexWrap="wrap">
                    <Badge variant="outline" fontFamily="mono" rounded="md" px={2.5} py={1} fontSize="xs">
                      0301060118
                    </Badge>
                    <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                      Acolhimento com Classificação de Risco
                    </Text>
                  </HStack>
                </SecaoTriagem>

                <SecaoTriagem
                  icone="lucide:siren"
                  titulo={
                    isObstetrica
                      ? 'Classificação de Risco Obstétrica'
                      : 'Prioridade de Triagem Rápida (Classificação de Risco)'
                  }
                  obrigatorio
                >
                  <SimpleGrid
                    columns={{ base: 2, sm: 3, lg: isObstetrica ? 5 : 6 }}
                    gap={3}
                  >
                    {classificacoesExibidas.map((cls) => {
                      const selecionado = classificacaoRisco === cls.valor;
                      return (
                        <chakra.button
                          key={cls.valor}
                          type="button"
                          display="flex"
                          flexDirection="column"
                          alignItems="center"
                          justifyContent="center"
                          gap={1}
                          rounded="xl"
                          borderWidth="2px"
                          p={3}
                          textAlign="center"
                          cursor="pointer"
                          transition="all 0.15s"
                          bg={selecionado ? undefined : 'bg.surface'}
                          borderColor={selecionado ? undefined : 'border.subtle'}
                          style={
                            selecionado
                              ? {
                                  borderColor: cls.corHex,
                                  backgroundColor: `${cls.corHex}18`,
                                  boxShadow: `0 0 0 2px ${cls.corHex}33`,
                                }
                              : undefined
                          }
                          _hover={{ borderColor: 'border.emphasized' }}
                          onClick={() => setClassificacaoRisco(cls.valor)}
                        >
                          <Box
                            w={3}
                            h={3}
                            rounded="full"
                            style={{ backgroundColor: cls.corHex }}
                          />
                          <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                            {cls.label}
                          </Text>
                          <Text fontSize="11px" color="fg.muted">
                            {cls.tempo}
                          </Text>
                        </chakra.button>
                      );
                    })}
                  </SimpleGrid>
                </SecaoTriagem>
              </>
            )}
          </Stack>
        </Box>

        {/* RODAPÉ FIXO */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          align="center"
          gap={2.5}
          flexShrink={0}
          flexWrap="wrap"
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            disabled={salvando}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            borderColor="border.subtle"
            bg="bg.surface"
            disabled={salvando}
            onClick={handleSalvarRascunho}
          >
            <Icon icon="lucide:save" width={15} height={15} />
            Salvar Rascunho
          </Button>
          <Button
            type="submit"
            colorPalette="brand"
            size="sm"
            rounded="xl"
            px={5}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            boxShadow="xs"
            gap={2}
            disabled={salvando}
          >
            {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:check-circle-2" width={16} height={16} />}
            {salvando ? 'Salvando...' : 'Concluir Triagem'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
