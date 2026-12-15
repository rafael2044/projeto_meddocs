'use client';

import { useState, useEffect } from 'react';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { TipoDosagem, ViaAdministracao } from '@/types/estoque/medicamento';
import { BaseItemFormModal } from './BaseItemFormModal';
import { AntimicrobianoFormStep } from './AntimicrobianoFormStep';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { medicamentoService } from '@/services/medicamentoService';
import type { Medicamento } from '@/types/estoque/medicamento';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
  RadioGroup,
  Checkbox,
} from '@chakra-ui/react';

interface MedicacaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  dosagens?: any[];
  produtoMedicacaoId?: number;
  viasAdministracao?: any[];
  initialData?: any;
  is_antimicrobiano?: boolean;
  is_psicotropico?: boolean;
}

const ATALHOS_FREQUENCIA = [
  { label: '4/4h', tipo: 'DE', valor: '4' },
  { label: '6/6h', tipo: 'DE', valor: '6' },
  { label: '8/8h', tipo: 'DE', valor: '8' },
  { label: '12/12h', tipo: 'DE', valor: '12' },
  { label: '24/24h', tipo: 'DE', valor: '24' },
  { label: '1x/dia', tipo: 'VEZES', valor: '1' },
  { label: 'Contínua', tipo: 'CONTINUA', valor: '' },
];

export function MedicacaoFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  itemTipo,
  dosagens,
  produtoMedicacaoId,
  viasAdministracao: viasAdministracaoProp,
  initialData,
  is_antimicrobiano,
  is_psicotropico,
}: MedicacaoFormModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [medicacaoData, setMedicacaoData] = useState<any>(null);
  const [loadingDados, setLoadingDados] = useState(true);

  const detalhesIniciais = initialData?.detalhes_json || initialData;
  const antiEfetivo = !!(is_antimicrobiano || detalhesIniciais?.is_antimicrobiano);
  const [receituarioConfirmado, setReceituarioConfirmado] = useState(false);
  const horarioInicio =
    detalhesIniciais?.horario_inicio ||
    detalhesIniciais?.horarioInicio ||
    initialData?.horario_inicio ||
    '';

  const [doseQuantidade, setDoseQuantidade] = useState('');
  const [doseUnidade, setDoseUnidade] = useState('');
  const [via, setVia] = useState('');
  const [frequenciaTipo, setFrequenciaTipo] = useState('DE');
  const [frequenciaValor, setFrequenciaValor] = useState('');
  const [prioridade, setPrioridade] = useState('Nenhuma');
  const [mostrarReconstituicao, setMostrarReconstituicao] = useState(false);
  const [diluicao, setDiluicao] = useState('');
  const [usarDiluicao, setUsarDiluicao] = useState(false);
  const [cadastro, setCadastro] = useState<{
    produtoId: number;
    medicamento?: Medicamento;
    erro?: boolean;
  }>();
  const [diluenteId, setDiluenteId] = useState('');
  const [volumeDiluente, setVolumeDiluente] = useState('');
  const [dosagemDiluenteId, setDosagemDiluenteId] = useState('');
  const [observacoesDiluicao, setObservacoesDiluicao] = useState('');
  const [erroDiluicao, setErroDiluicao] = useState('');
  const cadastroAtual = cadastro?.produtoId === produtoMedicacaoId ? cadastro : undefined;
  const medicamento = cadastroAtual?.medicamento;
  const psicoEfetivo =
    medicamento?.produto.is_psicotropico ?? !!(is_psicotropico || detalhesIniciais?.is_psicotropico);
  const diluicaoAtiva = medicamento?.permite_diluicao && usarDiluicao;
  const diluente = medicamento?.diluentes.find(
    (item) => item.is_diluente && String(item.produto_id) === diluenteId
  );
  const dosagensDiluente = (diluente?.dosagens ?? []).filter((item) => item.tipo_dosagem?.ativo);
  const dosagemDiluente = dosagensDiluente.find(
    (item) => String(item.tipo_dosagem_id) === dosagemDiluenteId
  );

  useEffect(() => {
    if (!isOpen || !produtoMedicacaoId) return;
    let cancelado = false;
    medicamentoService
      .listar(0, 1, produtoMedicacaoId)
      .then(({ dados }) => {
        if (!cancelado) setCadastro({ produtoId: produtoMedicacaoId, medicamento: dados[0] });
      })
      .catch(() => {
        if (!cancelado) setCadastro({ produtoId: produtoMedicacaoId, erro: true });
      });
    return () => {
      cancelado = true;
    };
  }, [isOpen, produtoMedicacaoId]);

  const [velocidade, setVelocidade] = useState('');
  const [orientacao, setOrientacao] = useState('');

  const [tiposDosagem, setTiposDosagem] = useState<TipoDosagem[]>([]);
  const [viasAdministracao, setViasAdministracao] = useState<ViaAdministracao[]>([]);

  useEffect(() => {
    const carregarDados = async () => {
      setLoadingDados(true);
      try {
        if (viasAdministracaoProp && viasAdministracaoProp.length > 0) {
          const viasDoProduto = viasAdministracaoProp
            .map((v: any) => v.via_administracao || v)
            .filter((v: ViaAdministracao) => v && v.ativo !== false);
          setViasAdministracao(viasDoProduto);
        } else {
          const viaResponse = await viaAdministracaoService.listar(0, 1000);
          setViasAdministracao((viaResponse.dados || []).filter((v: ViaAdministracao) => v.ativo));
        }

        if (dosagens && dosagens.length > 0) {
          const dosagensDoProduto = dosagens
            .map((d: any) => d.tipo_dosagem)
            .filter((td: TipoDosagem) => td && td.ativo);
          setTiposDosagem(dosagensDoProduto);
        } else {
          const tiposDosagemResponse = await tipoDosagemService.listar(0, 1000, undefined, true);
          setTiposDosagem(tiposDosagemResponse.dados || []);
        }
      } catch (error) {
        console.error('Erro ao carregar dados de medicação:', error);
      } finally {
        setLoadingDados(false);
      }
    };
    if (isOpen) carregarDados();
  }, [isOpen, dosagens, viasAdministracaoProp]);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setMedicacaoData(null);
      setReceituarioConfirmado(false);
      setMostrarReconstituicao(false);
      const diluicaoInicial = (initialData?.detalhes_json || initialData)?.diluicao_configurada;
      setUsarDiluicao(!!diluicaoInicial);
      setDiluenteId(String(diluicaoInicial?.produto_id ?? ''));
      setVolumeDiluente(String(diluicaoInicial?.volume ?? ''));
      setDosagemDiluenteId(String(diluicaoInicial?.tipo_dosagem_id ?? ''));
      setObservacoesDiluicao(diluicaoInicial?.observacoes ?? '');
      setErroDiluicao('');
      if (initialData) {
        const detalhes = initialData.detalhes_json || initialData;
        setDoseQuantidade(detalhes.dose_quantidade || detalhes.doseQuantidade || '');
        setDoseUnidade(detalhes.dose_unidade || detalhes.doseUnidade || '');
        setVia(detalhes.via_original || initialData.via_original || initialData.via || '');
        setFrequenciaTipo(detalhes.frequencia_tipo || detalhes.frequenciaTipo || 'DE');
        setFrequenciaValor(detalhes.frequencia_valor || detalhes.frequenciaValor || '');
        setPrioridade(detalhes.prioridade || initialData.prioridade || 'Nenhuma');
        setDiluicao(diluicaoInicial ? '' : detalhes.diluicao || initialData.diluicao || '');
        setVelocidade(detalhes.velocidade || initialData.velocidade || '');
        setOrientacao(
          detalhes.orientacao_original ||
            initialData.orientacao_original ||
            initialData.orientacao ||
            ''
        );
      } else {
        setDoseQuantidade('');
        setDoseUnidade('MG');
        setVia('VO');
        setFrequenciaTipo('DE');
        setFrequenciaValor('');
        setPrioridade('Nenhuma');
        setDiluicao('');
        setVelocidade('');
        setOrientacao('');
      }
    }
  }, [isOpen, initialData]);

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();

    setErroDiluicao('');
    if (produtoMedicacaoId && (!cadastroAtual || cadastroAtual.erro)) {
      setErroDiluicao('Não foi possível confirmar os dados cadastrais do medicamento.');
      return;
    }
    if (psicoEfetivo && !receituarioConfirmado) {
      setErroDiluicao('Confirme a emissão do receituário de controle especial.');
      return;
    }
    if (
      diluicaoAtiva &&
      (!diluente || !dosagemDiluente || !(Number(volumeDiluente) > 0) || !observacoesDiluicao.trim())
    ) {
      setErroDiluicao(
        'Selecione o diluente e a unidade de dosagem e informe um volume positivo e as observações.'
      );
      return;
    }
    const diluicaoConfigurada =
      diluicaoAtiva && diluente && dosagemDiluente
        ? {
            produto_id: diluente.produto_id,
            volume: volumeDiluente,
            tipo_dosagem_id: dosagemDiluente.tipo_dosagem_id,
            nome: diluente.nome || diluente.produto.nome,
            unidade: dosagemDiluente.tipo_dosagem?.nome,
            observacoes: observacoesDiluicao.trim(),
          }
        : undefined;
    const textoDiluicao = diluicaoConfigurada
      ? `${diluicaoConfigurada.volume} ${diluicaoConfigurada.unidade} de ${diluicaoConfigurada.nome}${
          diluicaoConfigurada.observacoes ? ` (${diluicaoConfigurada.observacoes})` : ''
        }`
      : diluicao;
    let frequenciaFinal = '';
    if (frequenciaTipo === 'DE') frequenciaFinal = `DE ${frequenciaValor} EM ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'VEZES') frequenciaFinal = `${frequenciaValor} VEZES AO DIA`;
    else if (frequenciaTipo === 'AS') frequenciaFinal = `ÀS ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'CONTINUA') frequenciaFinal = 'CONTÍNUA';

    let orientacaoFinal = orientacao;
    if (textoDiluicao) orientacaoFinal += ` | DILUIR: ${textoDiluicao}`;
    if (velocidade) orientacaoFinal += ` | VELOC: ${velocidade}`;

    const selectedDosagem = tiposDosagem.find((t) => t.nome === doseUnidade);
    const doseFinal = `${doseQuantidade} ${doseUnidade}`.trim();
    const orientacaoCompleta =
      prioridade !== 'Nenhuma' ? `[${prioridade}] ${orientacaoFinal}`.trim() : orientacaoFinal;

    const basicData = {
      item_nome: itemNome,
      item_tipo: itemTipo,
      horario_inicio: horarioInicio,
      detalhes_json: {
        dose: doseFinal,
        via: via,
        frequencia: frequenciaFinal,
        orientacao: orientacaoCompleta,
        dose_quantidade: doseQuantidade,
        dose_unidade: doseUnidade,
        tipo_dosagem_id: selectedDosagem?.id,
        via_original: via,
        frequencia_tipo: frequenciaTipo,
        frequencia_valor: frequenciaValor,
        horario_inicio: horarioInicio,
        prioridade,
        diluicao: textoDiluicao,
        diluicao_configurada: diluicaoConfigurada,
        velocidade,
        orientacao_original: orientacao,
        frequencia_original: frequenciaFinal,
        is_antimicrobiano: antiEfetivo,
        is_psicotropico: psicoEfetivo,
        receituario_psicotropico_confirmado: psicoEfetivo && receituarioConfirmado,
      },
    };

    if (antiEfetivo && currentStep === 1) {
      setMedicacaoData(basicData);
      setCurrentStep(2);
      return;
    }

    onConfirm(basicData);
  };

  const handleConfirmarAntimicrobiano = (antiData: any) => {
    if (!medicacaoData) return;

    onConfirm({
      ...medicacaoData,
      detalhes_json: {
        ...medicacaoData.detalhes_json,
        ...antiData,
        is_antimicrobiano: antiEfetivo,
        is_psicotropico: psicoEfetivo,
      },
    });
  };

  const prioridades = ['Nenhuma', 'Imediato', 'Atenção', 'Se Necessário', 'ACM'];

  return (
    <BaseItemFormModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={currentStep === 1 ? handleConfirmar : (e) => e.preventDefault()}
      title={currentStep === 1 ? 'Detalhes da Medicação' : 'Solicitação de Antimicrobiano'}
      icon={
        currentStep === 1 ? (
          <Icon icon="lucide:pill" width={20} height={20} />
        ) : (
          <Box color={{ base: 'amber.600', _dark: 'amber.400' }} display="inline-flex">
            <Icon icon="lucide:shield-alert" width={20} height={20} />
          </Box>
        )
      }
      itemNome={itemNome}
      itemTipo={itemTipo}
      hideFooter={currentStep === 2}
      confirmLabel={antiEfetivo ? 'Avançar para Carta' : 'Confirmar'}
    >
      {loadingDados ? (
        <VStack py={12} gap={3}>
          <Spinner size="md" color={{ base: 'brand.600', _dark: 'brand.400' }} />
          <Text fontFamily="mono" fontSize="11px" color="fg.muted">
            Carregando dados da medicação...
          </Text>
        </VStack>
      ) : currentStep === 1 ? (
        <Stack gap={4}>
          {/* 1. Dosagem e Via */}
          <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Stack gap={4}>
              <Flex
                align="center"
                justify="space-between"
                gap={2}
                pb={2.5}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={2.5}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="sm"
                    bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:syringe" width={15} height={15} />
                  </Flex>
                  <Box>
                    <Heading
                      as="h3"
                      fontFamily="mono"
                      fontSize="11px"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color="fg.primary"
                    >
                      01 / Dosagem e Via de Administração
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Informe a dose prescrita e a via de administração
                    </Text>
                  </Box>
                </Flex>
                {antiEfetivo && (
                  <Badge
                    bg={{ base: 'amber.50', _dark: 'amber.950/50' }}
                    color={{ base: 'amber.700', _dark: 'amber.300' }}
                    borderWidth="1px"
                    borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                    px={2}
                    py={0.5}
                    rounded="sm"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    textTransform="uppercase"
                  >
                    Etapa 1 de 2 • Posologia
                  </Badge>
                )}
              </Flex>

              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <Box>
                  <chakra.label
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Dosagem (Quantidade e Unidade){' '}
                    <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                      *
                    </Text>
                  </chakra.label>
                  <Flex gap={2}>
                    <Input
                      type="text"
                      required
                      autoFocus
                      value={doseQuantidade}
                      onChange={(e) => setDoseQuantidade(e.target.value)}
                      placeholder="Ex: 500"
                      w="40%"
                      h="38px"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="13px"
                      color="fg.primary"
                    />
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...tiposDosagem.map((u) => ({ value: String(u.nome), label: String(u.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={[String((doseUnidade) ?? '')]} onValueChange={(details) => setDoseUnidade((details.value[0] ?? ''))} flex={1} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h="38px" bg="bg.surface" borderColor="border.subtle" _focus={{ borderColor: 'border.strong' }} rounded="sm" fontSize="13px" color="fg.primary">
                              <Select.ValueText placeholder="Selecione..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                  </Flex>
                </Box>

                <Box>
                  <chakra.label
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Via de Administração
                  </chakra.label>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...viasAdministracao.map((v) => ({ value: String(v.nome), label: String(v.nome) }))] });
                    return (
                      <Select.Root collection={_col2} value={[String((via) ?? '')]} onValueChange={(details) => setVia((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="38px" bg="bg.surface" borderColor="border.subtle" _focus={{ borderColor: 'border.strong' }} rounded="sm" fontSize="13px" color="fg.primary">
                            <Select.ValueText placeholder="Selecione..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col2.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
            </Stack>
          </Box>

          {/* 2. Frequência com Atalhos Rápidos */}
          <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Stack gap={4}>
              <Flex
                flexWrap="wrap"
                align="center"
                justify="space-between"
                gap={2}
                pb={2.5}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={2.5}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="sm"
                    bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:clock" width={15} height={15} />
                  </Flex>
                  <Box>
                    <Heading
                      as="h3"
                      fontFamily="mono"
                      fontSize="11px"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color="fg.primary"
                    >
                      02 / Frequência de Administração
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Use um atalho rápido ou personalize o intervalo abaixo
                    </Text>
                  </Box>
                </Flex>

                <Flex flexWrap="wrap" align="center" gap={1}>
                  {ATALHOS_FREQUENCIA.map((atalho) => {
                    const ativo =
                      frequenciaTipo === atalho.tipo &&
                      (atalho.tipo === 'CONTINUA' || frequenciaValor === atalho.valor);
                    return (
                      <Button
                        key={atalho.label}
                        type="button"
                        size="2xs"
                        variant={ativo ? 'solid' : 'outline'}
                        colorPalette={ativo ? 'brand' : undefined}
                        onClick={() => {
                          setFrequenciaTipo(atalho.tipo);
                          setFrequenciaValor(atalho.valor);
                        }}
                        h="28px"
                        px={2.5}
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="11px"
                        fontWeight="700"
                        cursor="pointer"
                        bg={
                          ativo
                            ? { base: 'brand.600', _dark: 'brand.500' }
                            : 'bg.surface'
                        }
                        color={ativo ? 'white' : 'fg.secondary'}
                        borderColor={
                          ativo
                            ? { base: 'brand.600', _dark: 'brand.500' }
                            : 'border.subtle'
                        }
                        _hover={
                          ativo
                            ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                            : { bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }
                        }
                      >
                        {atalho.label}
                      </Button>
                    );
                  })}
                </Flex>
              </Flex>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                <chakra.label
                  onClick={() => setFrequenciaTipo('DE')}
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  p={3}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth={frequenciaTipo === 'DE' ? '3px' : '1px'}
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    frequenciaTipo === 'DE'
                      ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                      : 'bg.surface'
                  }
                  borderColor={
                    frequenciaTipo === 'DE'
                      ? { base: 'brand.300', _dark: 'brand.700' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'DE'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                  _hover={frequenciaTipo === 'DE' ? undefined : { borderColor: 'border.strong' }}
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'DE' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('DE')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                    De
                  </Text>
                  <Input
                    type="text"
                    disabled={frequenciaTipo !== 'DE'}
                    value={frequenciaTipo === 'DE' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="8"
                    w={16}
                    h="38px"
                    px={2.5}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    fontWeight="600"
                    color="fg.primary"
                    textAlign="center"
                  />
                  <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                    em{' '}
                    <Text as="span" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.primary">
                      {frequenciaTipo === 'DE' && frequenciaValor ? frequenciaValor : '...'}
                    </Text>{' '}
                    hora(s)
                  </Text>
                </chakra.label>

                <chakra.label
                  onClick={() => setFrequenciaTipo('VEZES')}
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  p={3}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth={frequenciaTipo === 'VEZES' ? '3px' : '1px'}
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    frequenciaTipo === 'VEZES'
                      ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                      : 'bg.surface'
                  }
                  borderColor={
                    frequenciaTipo === 'VEZES'
                      ? { base: 'brand.300', _dark: 'brand.700' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'VEZES'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                  _hover={frequenciaTipo === 'VEZES' ? undefined : { borderColor: 'border.strong' }}
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'VEZES' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('VEZES')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Input
                    type="text"
                    disabled={frequenciaTipo !== 'VEZES'}
                    value={frequenciaTipo === 'VEZES' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="1"
                    w={16}
                    h="38px"
                    px={2.5}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    fontWeight="600"
                    color="fg.primary"
                    textAlign="center"
                  />
                  <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                    vez(es) ao dia
                  </Text>
                </chakra.label>

                <chakra.label
                  onClick={() => setFrequenciaTipo('AS')}
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  p={3}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth={frequenciaTipo === 'AS' ? '3px' : '1px'}
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    frequenciaTipo === 'AS'
                      ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                      : 'bg.surface'
                  }
                  borderColor={
                    frequenciaTipo === 'AS'
                      ? { base: 'brand.300', _dark: 'brand.700' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'AS'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                  _hover={frequenciaTipo === 'AS' ? undefined : { borderColor: 'border.strong' }}
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'AS' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('AS')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                    Às
                  </Text>
                  <Input
                    type="text"
                    disabled={frequenciaTipo !== 'AS'}
                    value={frequenciaTipo === 'AS' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="08, 14, 20"
                    w={28}
                    h="38px"
                    px={2.5}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    fontWeight="600"
                    color="fg.primary"
                  />
                  <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                    hora(s)
                  </Text>
                </chakra.label>

                <chakra.label
                  onClick={() => setFrequenciaTipo('CONTINUA')}
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  p={3}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth={frequenciaTipo === 'CONTINUA' ? '3px' : '1px'}
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    frequenciaTipo === 'CONTINUA'
                      ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                      : 'bg.surface'
                  }
                  borderColor={
                    frequenciaTipo === 'CONTINUA'
                      ? { base: 'brand.300', _dark: 'brand.700' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'CONTINUA'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                  _hover={frequenciaTipo === 'CONTINUA' ? undefined : { borderColor: 'border.strong' }}
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'CONTINUA' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('CONTINUA')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                    Contínua
                  </Text>
                </chakra.label>
              </SimpleGrid>
            </Stack>
          </Box>

          {/* 3. Diluição e Reconstituição */}
          {psicoEfetivo && (
            <chakra.label
              display="flex"
              alignItems="flex-start"
              gap={3}
              rounded="sm"
              borderWidth="1px"
              borderLeftWidth="3px"
              borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
              borderLeftColor={{ base: 'amber.600', _dark: 'amber.400' }}
              bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
              p={3.5}
              fontSize="12px"
              fontWeight="600"
              color={{ base: 'amber.900', _dark: 'amber.200' }}
              cursor="pointer"
            >
              <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(receituarioConfirmado)} onCheckedChange={(details) => setReceituarioConfirmado(Boolean(details.checked))} mt={0.5}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              Confirmo a emissão do receituário de controle especial para este medicamento.
            </chakra.label>
          )}
          {cadastroAtual?.erro && (
            <Flex
              role="alert"
              align="center"
              gap={2.5}
              px={3.5}
              py={2.5}
              rounded="sm"
              borderWidth="1px"
              borderLeftWidth="3px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
            >
              <Icon icon="lucide:alert-circle" width={15} height={15} />
              <Text fontSize="12px" fontWeight="600">
                Não foi possível carregar a configuração de diluição. Feche e reabra o formulário para
                tentar novamente.
              </Text>
            </Flex>
          )}
          {erroDiluicao && (
            <Flex
              role="alert"
              align="center"
              gap={2.5}
              px={3.5}
              py={2.5}
              rounded="sm"
              borderWidth="1px"
              borderLeftWidth="3px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
            >
              <Icon icon="lucide:alert-circle" width={15} height={15} />
              <Text fontSize="12px" fontWeight="600">
                {erroDiluicao}
              </Text>
            </Flex>
          )}

          {medicamento?.permite_diluicao && (
            <chakra.fieldset
              rounded="sm"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              p={4}
            >
              <chakra.legend
                px={2}
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                Diluição
              </chakra.legend>
              <Stack gap={3}>
                <chakra.label
                  display="inline-flex"
                  alignItems="center"
                  gap={2}
                  fontSize="12px"
                  fontWeight="600"
                  color="fg.secondary"
                  cursor="pointer"
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(usarDiluicao)} onCheckedChange={(details) => {
                      setUsarDiluicao(Boolean(details.checked));
                      setErroDiluicao('');
                    }}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Diluição
                </chakra.label>

                {diluicaoAtiva && (
                  <Stack gap={3.5} pt={2.5} borderTopWidth="1px" borderColor="border.subtle">
                    <Box>
                      <Text
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                        mb={1.5}
                      >
                        Diluente{' '}
                        <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                          *
                        </Text>
                      </Text>
                      <BuscadorAutocomplete
                        items={medicamento.diluentes
                          .filter((item) => item.is_diluente)
                          .map((item) => ({ ...item, id: item.produto_id }))}
                        placeholder="Buscar diluente permitido"
                        renderItem={(item) => item.nome || item.produto.nome}
                        onSelect={(id) => {
                          setDiluenteId(id);
                          setDosagemDiluenteId('');
                        }}
                      />
                      {diluente && (
                        <Text
                          mt={1.5}
                          fontFamily="mono"
                          fontSize="11px"
                          fontWeight="700"
                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                        >
                          {diluente.nome || diluente.produto.nome}
                        </Text>
                      )}
                    </Box>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3.5}>
                      <chakra.label
                        display="block"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        Volume{' '}
                        <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                          *
                        </Text>
                        <Input
                          type="number"
                          min="0.0001"
                          max="99999999.9999"
                          step="0.0001"
                          required
                          value={volumeDiluente}
                          onChange={(e) => setVolumeDiluente(e.target.value)}
                          mt={1.5}
                          h="38px"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          _focus={{ borderColor: 'border.strong' }}
                          rounded="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="13px"
                          color="fg.primary"
                        />
                      </chakra.label>
                      <chakra.label
                        display="block"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        Unidade de dosagem{' '}
                        <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                          *
                        </Text>
                        {(() => {
                          const _col3 = createListCollection({ items: [{ value: '', label: "Selecione" }, ...dosagensDiluente.map((item) => ({ value: String(item.tipo_dosagem_id), label: String(item.tipo_dosagem?.nome) }))] });
                          return (
                            <Select.Root collection={_col3} value={[String((dosagemDiluenteId) ?? '')]} onValueChange={(details) => setDosagemDiluenteId((details.value[0] ?? ''))} disabled={!diluente} mt={1.5} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" h="38px" bg="bg.surface" borderColor="border.subtle" _focus={{ borderColor: 'border.strong' }} rounded="sm" fontSize="13px" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione" truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col3.items.map((item) => (
                                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                      </chakra.label>
                    </SimpleGrid>

                    <chakra.label
                      display="block"
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      textTransform="uppercase"
                      color="fg.muted"
                    >
                      Observações{' '}
                      <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        *
                      </Text>
                      <Textarea
                        required
                        rows={2}
                        maxLength={2000}
                        value={observacoesDiluicao}
                        onChange={(e) => setObservacoesDiluicao(e.target.value)}
                        mt={1.5}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        _focus={{ borderColor: 'border.strong' }}
                        rounded="sm"
                        fontSize="13px"
                        color="fg.primary"
                        resize="none"
                      />
                    </chakra.label>
                  </Stack>
                )}
              </Stack>
            </chakra.fieldset>
          )}
          {!medicamento?.permite_diluicao && diluicao && (
            <Box
              px={3.5}
              py={2.5}
              rounded="sm"
              bg="bg.subtle"
              borderWidth="1px"
              borderLeftWidth="3px"
              borderColor="border.subtle"
              borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              <Text fontSize="12px" color="fg.secondary">
                <Text as="span" fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted" mr={1.5}>
                  Diluição registrada:
                </Text>
                {diluicao}
              </Text>
            </Box>
          )}

          {medicamento?.exige_reconstituicao && (
            <chakra.fieldset
              rounded="sm"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              p={4}
            >
              <chakra.legend
                px={2}
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                Reconstituição
              </chakra.legend>
              <Stack gap={3}>
                <chakra.label
                  display="inline-flex"
                  alignItems="center"
                  gap={2}
                  fontSize="12px"
                  fontWeight="600"
                  color="fg.secondary"
                  cursor="pointer"
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(mostrarReconstituicao)} onCheckedChange={(details) => setMostrarReconstituicao(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Reconstituição
                </chakra.label>
                {mostrarReconstituicao && (
                  <SimpleGrid
                    columns={{ base: 1, sm: 3 }}
                    gap={3.5}
                    pt={2.5}
                    borderTopWidth="1px"
                    borderColor="border.subtle"
                  >
                    {[
                      [
                        'Solução de Reconstituição',
                        medicamento.solvente_reconstituicao?.produto.nome,
                        false,
                      ],
                      ['Volume de Reconstituição (mL)', medicamento.volume_reconstituicao, true],
                      [
                        'Concentração Resultante',
                        medicamento.concentracao_resultante_reconstituicao,
                        true,
                      ],
                    ].map(([rotulo, valor, isMono]) => (
                      <chakra.label
                        key={String(rotulo)}
                        display="block"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        {rotulo}
                        <Input
                          readOnly
                          value={(valor as string | number | undefined) || 'Não informado'}
                          mt={1.5}
                          h="38px"
                          rounded="sm"
                          borderColor="border.subtle"
                          bg="bg.muted"
                          fontFamily={isMono ? 'mono' : undefined}
                          fontVariantNumeric={isMono ? 'tabular-nums' : undefined}
                          fontSize="13px"
                          color="fg.secondary"
                        />
                      </chakra.label>
                    ))}
                  </SimpleGrid>
                )}
              </Stack>
            </chakra.fieldset>
          )}

          {/* 4. Velocidade, Prioridade e Orientações */}
          <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Stack gap={4}>
              <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                <Flex
                  w={7}
                  h={7}
                  rounded="sm"
                  bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon icon="lucide:sliders-horizontal" width={15} height={15} />
                </Flex>
                <Box>
                  <Heading
                    as="h3"
                    fontFamily="mono"
                    fontSize="11px"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.primary"
                  >
                    03 / Velocidade, Prioridade e Orientações
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Configure a taxa de infusão, prioridade clínica e instruções à enfermagem
                  </Text>
                </Box>
              </Flex>

              <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={4} alignItems="start">
                <GridItem colSpan={{ base: 1, md: 4 }}>
                  <chakra.label
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Velocidade de Infusão
                  </chakra.label>
                  <Input
                    type="text"
                    value={velocidade}
                    onChange={(e) => setVelocidade(e.target.value)}
                    placeholder="Ex: 20 gts/min ou 50 mL/h"
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    color="fg.primary"
                  />
                </GridItem>

                <GridItem colSpan={{ base: 1, md: 8 }}>
                  <chakra.label
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Prioridade / Condição
                  </chakra.label>
                  <Flex flexWrap="wrap" gap={1.5}>
                    {prioridades.map((p) => {
                      const ativo = prioridade === p;
                      return (
                        <Button
                          key={p}
                          type="button"
                          size="xs"
                          variant={ativo ? 'solid' : 'outline'}
                          colorPalette={ativo ? 'brand' : undefined}
                          onClick={() => setPrioridade(p)}
                          h="38px"
                          px={3}
                          rounded="sm"
                          fontSize="12px"
                          fontWeight="600"
                          cursor="pointer"
                          bg={
                            ativo
                              ? { base: 'brand.600', _dark: 'brand.500' }
                              : 'bg.surface'
                          }
                          color={ativo ? 'white' : 'fg.secondary'}
                          borderColor={
                            ativo
                              ? { base: 'brand.600', _dark: 'brand.500' }
                              : 'border.subtle'
                          }
                          _hover={
                            ativo
                              ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                              : { bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }
                          }
                        >
                          {p}
                        </Button>
                      );
                    })}
                  </Flex>
                </GridItem>
              </Grid>

              <Box>
                <chakra.label
                  display="block"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Observações / Orientações de Enfermagem
                </chakra.label>
                <Textarea
                  rows={2}
                  value={orientacao}
                  onChange={(e) => setOrientacao(e.target.value)}
                  placeholder="Digite orientações específicas de preparo ou administração..."
                  bg="bg.surface"
                  borderColor="border.subtle"
                  _focus={{ borderColor: 'border.strong' }}
                  rounded="sm"
                  fontSize="13px"
                  color="fg.primary"
                  resize="none"
                />
              </Box>
            </Stack>
          </Box>
        </Stack>
      ) : (
        <AntimicrobianoFormStep
          itemNome={itemNome}
          initialData={initialData?.detalhes_json || initialData}
          onBack={() => setCurrentStep(1)}
          onConfirm={handleConfirmarAntimicrobiano}
        />
      )}
    </BaseItemFormModal>
  );
}
