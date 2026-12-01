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
          <Spinner size="md" color="blue.600" />
          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
            Carregando dados da medicação...
          </Text>
        </VStack>
      ) : currentStep === 1 ? (
        <Stack gap={5}>
          {/* 1. Dosagem e Via */}
          <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Stack gap={4}>
              <Flex
                align="center"
                justify="space-between"
                gap={2}
                pb={2}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={2.5}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'blue.950' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:syringe" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Dosagem e Via de Administração
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Informe a dose prescrita e a via de administração
                    </Text>
                  </Box>
                </Flex>
                {antiEfetivo && (
                  <Badge
                    colorPalette="amber"
                    variant="subtle"
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="11px"
                    fontWeight="semibold"
                  >
                    Etapa 1 de 2 • Posologia
                  </Badge>
                )}
              </Flex>

              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Dosagem (Quantidade e Unidade)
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
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      fontSize="sm"
                      color="fg.primary"
                    />
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...tiposDosagem.map((u) => ({ value: String(u.nome), label: String(u.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={[String((doseUnidade) ?? '')]} onValueChange={(details) => setDoseUnidade((details.value[0] ?? ''))} flex={1} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
                              <Select.ValueText placeholder="Selecione..." truncate />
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
                  </Flex>
                </Box>

                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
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
                          <Select.Trigger bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
                            <Select.ValueText placeholder="Selecione..." truncate />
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
                </Box>
              </SimpleGrid>
            </Stack>
          </Box>

          {/* 2. Frequência com Atalhos Rápidos */}
          <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Stack gap={4}>
              <Flex
                flexWrap="wrap"
                align="center"
                justify="space-between"
                gap={2}
                pb={2}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={2.5}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'blue.950' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:clock" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Frequência de Administração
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
                        colorPalette={ativo ? 'blue' : 'slate'}
                        onClick={() => {
                          setFrequenciaTipo(atalho.tipo);
                          setFrequenciaValor(atalho.valor);
                        }}
                        px={2.5}
                        py={1}
                        rounded="lg"
                        fontSize="11px"
                        fontWeight="semibold"
                        bg={ativo ? undefined : 'bg.surface'}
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
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={frequenciaTipo === 'DE' ? { base: 'blue.50', _dark: 'blue.950' } : 'bg.surface'}
                  borderColor={
                    frequenciaTipo === 'DE'
                      ? { base: 'blue.300', _dark: 'blue.800' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'DE' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('DE')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    De
                  </Text>
                  <Input
                    type="text"
                    size="xs"
                    disabled={frequenciaTipo !== 'DE'}
                    value={frequenciaTipo === 'DE' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="8"
                    w={16}
                    px={2.5}
                    py={1}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="lg"
                    fontSize="xs"
                    fontWeight="semibold"
                    textAlign="center"
                  />
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    em {frequenciaTipo === 'DE' && frequenciaValor ? frequenciaValor : '...'} hora(s)
                  </Text>
                </chakra.label>

                <chakra.label
                  onClick={() => setFrequenciaTipo('VEZES')}
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  p={3}
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    frequenciaTipo === 'VEZES'
                      ? { base: 'blue.50', _dark: 'blue.950' }
                      : 'bg.surface'
                  }
                  borderColor={
                    frequenciaTipo === 'VEZES'
                      ? { base: 'blue.300', _dark: 'blue.800' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'VEZES' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('VEZES')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Input
                    type="text"
                    size="xs"
                    disabled={frequenciaTipo !== 'VEZES'}
                    value={frequenciaTipo === 'VEZES' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="1"
                    w={16}
                    px={2.5}
                    py={1}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="lg"
                    fontSize="xs"
                    fontWeight="semibold"
                    textAlign="center"
                  />
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    vez(es) ao dia
                  </Text>
                </chakra.label>

                <chakra.label
                  onClick={() => setFrequenciaTipo('AS')}
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  p={3}
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={frequenciaTipo === 'AS' ? { base: 'blue.50', _dark: 'blue.950' } : 'bg.surface'}
                  borderColor={
                    frequenciaTipo === 'AS'
                      ? { base: 'blue.300', _dark: 'blue.800' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'AS' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('AS')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Às
                  </Text>
                  <Input
                    type="text"
                    size="xs"
                    disabled={frequenciaTipo !== 'AS'}
                    value={frequenciaTipo === 'AS' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="08, 14, 20"
                    w={28}
                    px={2.5}
                    py={1}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="lg"
                    fontSize="xs"
                    fontWeight="semibold"
                  />
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    hora(s)
                  </Text>
                </chakra.label>

                <chakra.label
                  onClick={() => setFrequenciaTipo('CONTINUA')}
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  p={3}
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    frequenciaTipo === 'CONTINUA'
                      ? { base: 'blue.50', _dark: 'blue.950' }
                      : 'bg.surface'
                  }
                  borderColor={
                    frequenciaTipo === 'CONTINUA'
                      ? { base: 'blue.300', _dark: 'blue.800' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={frequenciaTipo === 'CONTINUA' ? String('on') : ''} onValueChange={() => setFrequenciaTipo('CONTINUA')} name="freq"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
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
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
              bg={{ base: 'amber.50', _dark: 'amber.950' }}
              p={4}
              fontSize="xs"
              fontWeight="semibold"
              color={{ base: 'amber.900', _dark: 'amber.200' }}
              cursor="pointer"
            >
              <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(receituarioConfirmado)} onCheckedChange={(details) => setReceituarioConfirmado(Boolean(details.checked))} mt={0.5}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              Confirmo a emissão do receituário de controle especial para este medicamento.
            </chakra.label>
          )}
          {cadastroAtual?.erro && (
            <Text role="alert" fontSize="xs" fontWeight="medium" color={{ base: 'rose.600', _dark: 'rose.400' }}>
              Não foi possível carregar a configuração de diluição. Feche e reabra o formulário para
              tentar novamente.
            </Text>
          )}
          {erroDiluicao && (
            <Text role="alert" fontSize="xs" fontWeight="medium" color={{ base: 'rose.600', _dark: 'rose.400' }}>
              {erroDiluicao}
            </Text>
          )}

          {medicamento?.permite_diluicao && (
            <chakra.fieldset
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              p={5}
            >
              <chakra.legend px={2} fontSize="xs" fontWeight="bold" color="fg.primary">
                Diluição
              </chakra.legend>
              <Stack gap={3}>
                <chakra.label
                  display="inline-flex"
                  alignItems="center"
                  gap={2}
                  fontSize="xs"
                  fontWeight="semibold"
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
                  <Stack gap={3.5} pt={2} borderTopWidth="1px" borderColor="border.subtle">
                    <Box>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Diluente *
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
                          fontSize="xs"
                          fontWeight="semibold"
                          color={{ base: 'blue.700', _dark: 'blue.300' }}
                        >
                          {diluente.nome || diluente.produto.nome}
                        </Text>
                      )}
                    </Box>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3.5}>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Volume *
                        <Input
                          type="number"
                          min="0.0001"
                          max="99999999.9999"
                          step="0.0001"
                          required
                          value={volumeDiluente}
                          onChange={(e) => setVolumeDiluente(e.target.value)}
                          mt={1.5}
                          bg="bg.surface"
                          borderColor="border.subtle"
                          rounded="xl"
                          fontSize="sm"
                          color="fg.primary"
                        />
                      </chakra.label>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Unidade de dosagem *
                        {(() => {
                          const _col3 = createListCollection({ items: [{ value: '', label: "Selecione" }, ...dosagensDiluente.map((item) => ({ value: String(item.tipo_dosagem_id), label: String(item.tipo_dosagem?.nome) }))] });
                          return (
                            <Select.Root collection={_col3} value={[String((dosagemDiluenteId) ?? '')]} onValueChange={(details) => setDosagemDiluenteId((details.value[0] ?? ''))} disabled={!diluente} mt={1.5} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione" truncate />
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
                      </chakra.label>
                    </SimpleGrid>

                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Observações *
                      <Textarea
                        required
                        rows={2}
                        maxLength={2000}
                        value={observacoesDiluicao}
                        onChange={(e) => setObservacoesDiluicao(e.target.value)}
                        mt={1.5}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="xl"
                        fontSize="sm"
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
            <Text fontSize="xs" color="fg.muted">
              Diluição registrada: {diluicao}
            </Text>
          )}

          {medicamento?.exige_reconstituicao && (
            <chakra.fieldset
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              p={5}
            >
              <chakra.legend px={2} fontSize="xs" fontWeight="bold" color="fg.primary">
                Reconstituição
              </chakra.legend>
              <Stack gap={3}>
                <chakra.label
                  display="inline-flex"
                  alignItems="center"
                  gap={2}
                  fontSize="xs"
                  fontWeight="semibold"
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
                    pt={2}
                    borderTopWidth="1px"
                    borderColor="border.subtle"
                  >
                    {[
                      [
                        'Solução de Reconstituição',
                        medicamento.solvente_reconstituicao?.produto.nome,
                      ],
                      ['Volume de Reconstituição (mL)', medicamento.volume_reconstituicao],
                      [
                        'Concentração Resultante',
                        medicamento.concentracao_resultante_reconstituicao,
                      ],
                    ].map(([rotulo, valor]) => (
                      <chakra.label
                        key={rotulo}
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                      >
                        {rotulo}
                        <Input
                          readOnly
                          value={valor || 'Não informado'}
                          mt={1.5}
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.muted"
                          fontSize="sm"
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
          <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Stack gap={4}>
              <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={4} alignItems="start">
                <GridItem colSpan={{ base: 1, md: 4 }}>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Velocidade de Infusão
                  </chakra.label>
                  <Input
                    type="text"
                    value={velocidade}
                    onChange={(e) => setVelocidade(e.target.value)}
                    placeholder="Ex: 20 gts/min ou 50 mL/h"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                </GridItem>

                <GridItem colSpan={{ base: 1, md: 8 }}>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Prioridade / Condição
                  </chakra.label>
                  <Flex flexWrap="wrap" gap={1.5}>
                    {prioridades.map((p) => (
                      <Button
                        key={p}
                        type="button"
                        size="xs"
                        variant={prioridade === p ? 'solid' : 'outline'}
                        colorPalette={prioridade === p ? 'blue' : 'slate'}
                        onClick={() => setPrioridade(p)}
                        px={3}
                        py={2}
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        bg={prioridade === p ? undefined : 'bg.surface'}
                      >
                        {p}
                      </Button>
                    ))}
                  </Flex>
                </GridItem>
              </Grid>

              <Box>
                <chakra.label
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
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
                  rounded="xl"
                  fontSize="sm"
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
