'use client';

import { useState, useEffect } from 'react';
import { BaseItemFormModal } from './BaseItemFormModal';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';

interface HemoterapiaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  initialData?: any;
}

const FREQ_PRESETS = [
  { label: '6/6h', tipo: 'DE', valor: '6' },
  { label: '8/8h', tipo: 'DE', valor: '8' },
  { label: '12/12h', tipo: 'DE', valor: '12' },
  { label: '24/24h', tipo: 'DE', valor: '24' },
  { label: 'Única', tipo: 'UNICA', valor: '' },
];

export function HemoterapiaFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  itemTipo,
  initialData,
}: HemoterapiaFormModalProps) {
  const [activeTab, setActiveTab] = useState<'pedido' | 'clinico' | 'justificativa'>('pedido');

  // Aba 1: Dados do Pedido
  const [quantidade, setQuantidade] = useState('1');
  const [volume, setVolume] = useState('');
  const [tipoSanguineo, setTipoSanguineo] = useState('Indiferente');
  const [nivelUrgencia, setNivelUrgencia] = useState('Rotina');
  const [dataProgramada, setDataProgramada] = useState('');
  const [horaProgramada, setHoraProgramada] = useState('');
  const [utilizarFrequencia, setUtilizarFrequencia] = useState(false);
  const [frequenciaTipo, setFrequenciaTipo] = useState<'DE' | 'AS' | 'VEZES' | 'CONTINUA' | 'UNICA'>('DE');
  const [frequenciaValor, setFrequenciaValor] = useState('');
  const [horarioInicio, setHorarioInicio] = useState('');

  // Aba 2: Histórico Clínico
  const [diagnostico, setDiagnostico] = useState('');
  const [peso, setPeso] = useState('');

  // Aba 3: Justificativa e Exames
  const [indicacoesSelecionadas, setIndicacoesSelecionadas] = useState<string[]>([]);
  const [termoAssinado, setTermoAssinado] = useState(false);
  const [observacoes, setObservacoes] = useState('');

  // Exames dentro de Justificativa
  const [showAnemia, setShowAnemia] = useState(false);
  const [exameHb, setExameHb] = useState('');
  const [exameHt, setExameHt] = useState('');
  const [ignorarHbHt, setIgnorarHbHt] = useState(false);

  const [showCoagulopatia, setShowCoagulopatia] = useState(false);
  const [exameINR, setExameINR] = useState('');
  const [exameTP, setExameTP] = useState('');
  const [exameTTPA, setExameTTPA] = useState('');
  const [exameFibrinogenio, setExameFibrinogenio] = useState('');
  const [ignorarCoagulopatia, setIgnorarCoagulopatia] = useState(false);

  const [showTrombocitopenia, setShowTrombocitopenia] = useState(false);
  const [examePlaquetas, setExamePlaquetas] = useState('');
  const [disfuncaoPlaquetaria, setDisfuncaoPlaquetaria] = useState('Não');
  const [ignorarPlaquetas, setIgnorarPlaquetas] = useState(false);

  const opcoesIndicacoes = [
    'Insuficiência Respiratória e/ou Cardíaca',
    'Profilática',
    'Procedimento Invasivo',
    'CIVD',
    'Doença de Von Willebrand',
    'Disfibrinogenemia ou Afibrinogenemia',
    'Pré-Operatório',
    'Sangramento Ativo',
    'Em tratamento QT/RDT',
    'Outras',
  ];

  useEffect(() => {
    if (isOpen && initialData) {
      const d = initialData.detalhes_json || {};
      setQuantidade(d.quantidade || '1');
      setVolume(d.volume || '');
      setTipoSanguineo(d.tipo_sanguineo || 'Indiferente');
      setNivelUrgencia(d.nivel_urgencia || 'Rotina');
      setDataProgramada(d.data_programada || '');
      setHoraProgramada(d.hora_programada || '');
      setUtilizarFrequencia(!!d.utilizar_frequencia);
      setFrequenciaTipo(d.frequencia_tipo || 'DE');
      setFrequenciaValor(d.frequencia_valor || '');
      setHorarioInicio(d.horario_inicio || initialData.horario_inicio || '');

      setDiagnostico(d.diagnostico || '');
      setPeso(d.peso || '');

      setIndicacoesSelecionadas(d.indicacoes || []);
      setTermoAssinado(!!d.termo_assinado);
      setObservacoes(d.observacoes_originais || initialData.observacoes || '');

      setShowAnemia(!!d.show_anemia);
      setExameHb(d.exame_hb || '');
      setExameHt(d.exame_ht || '');
      setIgnorarHbHt(!!d.ignorar_hb_ht);

      setShowCoagulopatia(!!d.show_coagulopatia);
      setExameINR(d.exame_inr || '');
      setExameTP(d.exame_tp || '');
      setExameTTPA(d.exame_ttpa || '');
      setExameFibrinogenio(d.exame_fibrinogenio || '');
      setIgnorarCoagulopatia(!!d.ignorar_coagulopatia);

      setShowTrombocitopenia(!!d.show_trombocitopenia);
      setExamePlaquetas(d.exame_plaquetas || '');
      setDisfuncaoPlaquetaria(d.disfuncao_plaquetaria || 'Não');
      setIgnorarPlaquetas(!!d.ignorar_plaquetas);
    } else if (isOpen) {
      setActiveTab('pedido');
      setQuantidade('1');
      setVolume('');
      setTipoSanguineo('Indiferente');
      setNivelUrgencia('Rotina');
      setDataProgramada('');
      setHoraProgramada('');
      setUtilizarFrequencia(false);
      setFrequenciaTipo('DE');
      setFrequenciaValor('');
      setHorarioInicio('');

      setDiagnostico('');
      setPeso('');

      setIndicacoesSelecionadas([]);
      setTermoAssinado(false);
      setObservacoes('');

      setShowAnemia(false);
      setExameHb('');
      setExameHt('');
      setIgnorarHbHt(false);

      setShowCoagulopatia(false);
      setExameINR('');
      setExameTP('');
      setExameTTPA('');
      setExameFibrinogenio('');
      setIgnorarCoagulopatia(false);

      setShowTrombocitopenia(false);
      setExamePlaquetas('');
      setDisfuncaoPlaquetaria('Não');
      setIgnorarPlaquetas(false);
    }
  }, [isOpen, initialData]);

  const toggleIndicacao = (ind: string) => {
    if (indicacoesSelecionadas.includes(ind)) {
      setIndicacoesSelecionadas(indicacoesSelecionadas.filter((i) => i !== ind));
    } else {
      setIndicacoesSelecionadas([...indicacoesSelecionadas, ind]);
    }
  };

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    const result = {
      item_nome: itemNome,
      item_tipo: itemTipo,
      horario_inicio: horarioInicio,
      detalhes_json: {
        quantidade,
        volume,
        tipo_sanguineo: tipoSanguineo,
        nivel_urgencia: nivelUrgencia,
        data_programada: dataProgramada,
        hora_programada: horaProgramada,
        utilizar_frequencia: utilizarFrequencia,
        frequencia_tipo: frequenciaTipo,
        frequencia_valor: frequenciaValor,
        horario_inicio: horarioInicio,
        diagnostico,
        peso,
        indicacoes: indicacoesSelecionadas,
        termo_assinado: termoAssinado,
        observacoes_originais: observacoes,
        show_anemia: showAnemia,
        exame_hb: exameHb,
        exame_ht: exameHt,
        ignorar_hb_ht: ignorarHbHt,
        show_coagulopatia: showCoagulopatia,
        exame_inr: exameINR,
        exame_tp: exameTP,
        exame_ttpa: exameTTPA,
        exame_fibrinogenio: exameFibrinogenio,
        ignorar_coagulopatia: ignorarCoagulopatia,
        show_trombocitopenia: showTrombocitopenia,
        exame_plaquetas: examePlaquetas,
        disfuncao_plaquetaria: disfuncaoPlaquetaria,
        ignorar_plaquetas: ignorarPlaquetas,
      },
    };
    onConfirm(result);
    onClose();
  };

  const tabs = [
    { id: 'pedido' as const, label: '01 / Dados do Pedido', icon: 'lucide:droplets' },
    { id: 'clinico' as const, label: '02 / Histórico Clínico', icon: 'lucide:activity' },
    { id: 'justificativa' as const, label: '03 / Justificativa e Exames', icon: 'lucide:clipboard-check' },
  ];

  return (
    <BaseItemFormModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirmar}
      title="Solicitação de Hemoterapia"
      icon={
        <Box color={{ base: 'rose.600', _dark: 'rose.400' }} display="inline-flex">
          <Icon icon="lucide:droplets" width={18} height={18} />
        </Box>
      }
      itemNome={itemNome}
      itemTipo={itemTipo}
    >
      <Stack gap={4}>
        {/* Navegação Editorial por Abas */}
        <SimpleGrid
          columns={3}
          gap={0}
          bg="bg.subtle"
          rounded="sm"
          borderWidth="1px"
          borderColor="border.subtle"
          overflow="hidden"
        >
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <chakra.button
                key={tab.id}
                type="button"
                display="flex"
                alignItems="center"
                justifyContent="center"
                gap={2}
                py={2.5}
                px={3}
                fontFamily="mono"
                fontSize="11px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                cursor="pointer"
                transition="all 0.15s"
                onClick={() => setActiveTab(tab.id)}
                bg={isActive ? 'bg.surface' : 'transparent'}
                color={isActive ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                borderRightWidth={idx < tabs.length - 1 ? '1px' : '0'}
                borderRightColor="border.subtle"
                borderBottomWidth="2px"
                borderBottomColor={
                  isActive ? { base: 'brand.600', _dark: 'brand.400' } : 'transparent'
                }
                _hover={isActive ? undefined : { color: 'fg.primary', bg: 'bg.surface' }}
              >
                <Box display="inline-flex" flexShrink={0}>
                  <Icon icon={tab.icon} width={14} height={14} />
                </Box>
                <Text as="span" truncate>
                  {tab.label}
                </Text>
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* ABA 1: DADOS DO PEDIDO */}
        {activeTab === 'pedido' && (
          <Stack gap={4}>
            <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
              <Stack gap={3.5}>
                <Flex
                  align="center"
                  gap={2}
                  pb={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:droplets" width={14} height={14} />
                  </Box>
                  <Text
                    as="span"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.14em"
                    textTransform="uppercase"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                  >
                    01 / Especificações do Hemocomponente
                  </Text>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3}>
                  <Box>
                    <chakra.label
                      htmlFor="hemo-qtd"
                      display="block"
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      mb={1.5}
                    >
                      Quantidade (Unidades/Bolsas){' '}
                      <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        *
                      </Text>
                    </chakra.label>
                    <Input
                      id="hemo-qtd"
                      type="number"
                      min="1"
                      value={quantidade}
                      onChange={(e) => setQuantidade(e.target.value)}
                      h="38px"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="sm"
                      textAlign="center"
                      fontWeight="700"
                      color="fg.primary"
                    />
                  </Box>
                  <Box>
                    <chakra.label
                      htmlFor="hemo-vol"
                      display="block"
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      mb={1.5}
                    >
                      Volume Total (mL)
                    </chakra.label>
                    <Input
                      id="hemo-vol"
                      type="number"
                      placeholder="Ex: 300"
                      value={volume}
                      onChange={(e) => setVolume(e.target.value)}
                      h="38px"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="sm"
                      color="fg.primary"
                    />
                  </Box>
                  <Box>
                    <chakra.label
                      htmlFor="hemo-tipo-sanguineo"
                      display="block"
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      mb={1.5}
                    >
                      Tipo Sanguíneo ABO/Rh
                    </chakra.label>
                    {(() => {
                      const _col1 = createListCollection({
                        items: [
                          ...['Indiferente', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
                            (t) => ({ value: String(t), label: String(t) })
                          ),
                        ],
                      });
                      return (
                        <Select.Root
                          ids={{ trigger: 'hemo-tipo-sanguineo' }}
                          collection={_col1}
                          value={String(tipoSanguineo ?? '') !== '' ? [String(tipoSanguineo)] : []}
                          onValueChange={(details) => setTipoSanguineo(details.value[0] ?? '')}
                          positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger
                              h="38px"
                              bg="bg.surface"
                              borderColor="border.subtle"
                              _focus={{ borderColor: 'border.strong' }}
                              rounded="sm"
                              fontFamily="mono"
                              fontSize="sm"
                              color="fg.primary"
                            >
                              <Select.ValueText placeholder="Selecione..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content
                                bg="bg.surface"
                                borderWidth="1px"
                                borderColor="border.subtle"
                                rounded="sm"
                                shadow="lg"
                                p={1}
                                minW="var(--reference-width)"
                                maxW="min(440px, calc(100vw - 24px))"
                                maxH="260px"
                                overflowY="auto"
                                className="custom-scrollbar"
                              >
                                {_col1.items.map((item) => (
                                  <Select.Item
                                    key={item.value}
                                    item={item}
                                    rounded="sm"
                                    px={2.5}
                                    py={2}
                                    fontFamily="mono"
                                    fontSize="sm"
                                    cursor="pointer"
                                    _highlighted={{
                                      bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                      color: { base: 'brand.700', _dark: 'brand.200' },
                                    }}
                                  >
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator
                                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                                    />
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

                <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={3}>
                  <GridItem
                    colSpan={{
                      base: 1,
                      sm: nivelUrgencia === 'Transfusão Programada' ? 1 : 3,
                    }}
                  >
                    <chakra.label
                      htmlFor="hemo-urgencia"
                      display="block"
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      mb={1.5}
                    >
                      Modalidade / Nível de Urgência
                    </chakra.label>
                    {(() => {
                      const _col2 = createListCollection({
                        items: [
                          ...[
                            'Rotina',
                            'Urgência',
                            'Reserva Cirúrgica',
                            'Transfusão Programada',
                            'Emergência',
                          ].map((n) => ({ value: String(n), label: String(n) })),
                        ],
                      });
                      return (
                        <Select.Root
                          ids={{ trigger: 'hemo-urgencia' }}
                          collection={_col2}
                          value={String(nivelUrgencia ?? '') !== '' ? [String(nivelUrgencia)] : []}
                          onValueChange={(details) => setNivelUrgencia(details.value[0] ?? '')}
                          positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger
                              h="38px"
                              bg="bg.surface"
                              borderColor="border.subtle"
                              _focus={{ borderColor: 'border.strong' }}
                              rounded="sm"
                              fontSize="sm"
                              color="fg.primary"
                            >
                              <Select.ValueText placeholder="Selecione..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content
                                bg="bg.surface"
                                borderWidth="1px"
                                borderColor="border.subtle"
                                rounded="sm"
                                shadow="lg"
                                p={1}
                                minW="var(--reference-width)"
                                maxW="min(440px, calc(100vw - 24px))"
                                maxH="260px"
                                overflowY="auto"
                                className="custom-scrollbar"
                              >
                                {_col2.items.map((item) => (
                                  <Select.Item
                                    key={item.value}
                                    item={item}
                                    rounded="sm"
                                    px={2.5}
                                    py={2}
                                    fontSize="sm"
                                    cursor="pointer"
                                    _highlighted={{
                                      bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                      color: { base: 'brand.700', _dark: 'brand.200' },
                                    }}
                                  >
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator
                                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                                    />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}
                  </GridItem>

                  {nivelUrgencia === 'Transfusão Programada' && (
                    <>
                      <GridItem>
                        <chakra.label
                          htmlFor="hemo-data-prog"
                          display="block"
                          fontFamily="mono"
                          fontSize="10px"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.08em"
                          color="fg.muted"
                          mb={1.5}
                        >
                          Data Programada
                        </chakra.label>
                        <Input
                          id="hemo-data-prog"
                          type="date"
                          value={dataProgramada}
                          onChange={(e) => setDataProgramada(e.target.value)}
                          h="38px"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          _focus={{ borderColor: 'border.strong' }}
                          rounded="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="sm"
                          color="fg.primary"
                        />
                      </GridItem>
                      <GridItem>
                        <chakra.label
                          htmlFor="hemo-hora-prog"
                          display="block"
                          fontFamily="mono"
                          fontSize="10px"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.08em"
                          color="fg.muted"
                          mb={1.5}
                        >
                          Hora Programada
                        </chakra.label>
                        <Input
                          id="hemo-hora-prog"
                          type="time"
                          value={horaProgramada}
                          onChange={(e) => setHoraProgramada(e.target.value)}
                          h="38px"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          _focus={{ borderColor: 'border.strong' }}
                          rounded="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="sm"
                          color="fg.primary"
                        />
                      </GridItem>
                    </>
                  )}
                </Grid>
              </Stack>
            </Box>

            {/* 02 / Bloco de Frequência Opcional */}
            <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
              <Stack gap={3.5}>
                <Flex
                  align="center"
                  justify="space-between"
                  gap={3}
                  flexWrap="wrap"
                  pb={utilizarFrequencia ? 2.5 : 0}
                  borderBottomWidth={utilizarFrequencia ? '1px' : '0'}
                  borderColor="border.subtle"
                >
                  <chakra.label
                    display="inline-flex"
                    alignItems="center"
                    gap={2.5}
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.12em"
                    textTransform="uppercase"
                    color="fg.secondary"
                    cursor="pointer"
                  >
                    <Checkbox.Root
                      colorPalette="brand"
                      size="sm"
                      as="span"
                      checked={Boolean(utilizarFrequencia)}
                      onCheckedChange={(details) => setUtilizarFrequencia(Boolean(details.checked))}
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control cursor="pointer" />
                    </Checkbox.Root>
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                      <Icon icon="lucide:clock" width={14} height={14} />
                    </Box>
                    02 / Utilizar aprazamento / frequência de infusão
                  </chakra.label>

                  {utilizarFrequencia && (
                    <Flex align="center" gap={1.5} flexWrap="wrap">
                      {FREQ_PRESETS.map((preset) => {
                        const isActive =
                          frequenciaTipo === preset.tipo &&
                          (preset.tipo === 'UNICA' || frequenciaValor === preset.valor);
                        return (
                          <Button
                            key={preset.label}
                            type="button"
                            size="2xs"
                            variant={isActive ? 'solid' : 'outline'}
                            onClick={() => {
                              setFrequenciaTipo(preset.tipo as any);
                              setFrequenciaValor(preset.valor);
                            }}
                            h="26px"
                            px={2.5}
                            rounded="sm"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="11px"
                            fontWeight="700"
                            cursor="pointer"
                            bg={isActive ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                            color={isActive ? 'white' : 'fg.secondary'}
                            borderColor={
                              isActive ? { base: 'brand.600', _dark: 'brand.500' } : 'border.subtle'
                            }
                            _hover={
                              isActive
                                ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                                : { borderColor: 'border.strong', color: 'fg.primary' }
                            }
                          >
                            {preset.label}
                          </Button>
                        );
                      })}
                    </Flex>
                  )}
                </Flex>

                {utilizarFrequencia && (
                  <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={3}>
                    <GridItem colSpan={{ base: 1, md: 5 }}>
                      <chakra.label
                        display="block"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        mb={1.5}
                      >
                        Regime
                      </chakra.label>
                      {(() => {
                        const _col3 = createListCollection({
                          items: [
                            { value: 'DE', label: 'De X em X horas' },
                            { value: 'AS', label: 'Às (Horário fixo)' },
                            { value: 'VEZES', label: 'Vezes ao dia' },
                            { value: 'CONTINUA', label: 'Contínua' },
                            { value: 'UNICA', label: 'Dose Única' },
                          ],
                        });
                        return (
                          <Select.Root
                            collection={_col3}
                            value={String(frequenciaTipo ?? '') !== '' ? [String(frequenciaTipo)] : []}
                            onValueChange={(details) =>
                              setFrequenciaTipo((details.value[0] ?? '') as any)
                            }
                            positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                aria-label="Tipo de frequência"
                                h="38px"
                                bg="bg.surface"
                                borderColor="border.subtle"
                                _focus={{ borderColor: 'border.strong' }}
                                rounded="sm"
                                fontSize="sm"
                                color="fg.primary"
                              >
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content
                                  bg="bg.surface"
                                  borderWidth="1px"
                                  borderColor="border.subtle"
                                  rounded="sm"
                                  shadow="lg"
                                  p={1}
                                  minW="var(--reference-width)"
                                  maxW="min(440px, calc(100vw - 24px))"
                                  maxH="260px"
                                  overflowY="auto"
                                  className="custom-scrollbar"
                                >
                                  {_col3.items.map((item) => (
                                    <Select.Item
                                      key={item.value}
                                      item={item}
                                      rounded="sm"
                                      px={2.5}
                                      py={2}
                                      fontSize="sm"
                                      cursor="pointer"
                                      _highlighted={{
                                        bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                        color: { base: 'brand.700', _dark: 'brand.200' },
                                      }}
                                    >
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator
                                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                                      />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        );
                      })()}
                    </GridItem>
                    <GridItem colSpan={{ base: 1, md: 4 }}>
                      <chakra.label
                        display="block"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        mb={1.5}
                      >
                        Intervalo / Valor
                      </chakra.label>
                      <Box position="relative">
                        <Input
                          type="text"
                          aria-label="Valor da frequência"
                          disabled={frequenciaTipo === 'CONTINUA' || frequenciaTipo === 'UNICA'}
                          value={
                            frequenciaTipo === 'CONTINUA' || frequenciaTipo === 'UNICA'
                              ? ''
                              : frequenciaValor
                          }
                          onChange={(e) => setFrequenciaValor(e.target.value)}
                          placeholder={
                            frequenciaTipo === 'CONTINUA' || frequenciaTipo === 'UNICA'
                              ? 'N/A'
                              : 'Ex: 8'
                          }
                          h="38px"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          _focus={{ borderColor: 'border.strong' }}
                          rounded="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="sm"
                          fontWeight="700"
                          color="fg.primary"
                          pr={16}
                        />
                        {frequenciaTipo !== 'CONTINUA' && frequenciaTipo !== 'UNICA' && (
                          <Text
                            as="span"
                            position="absolute"
                            right={3}
                            top="50%"
                            transform="translateY(-50%)"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            color="fg.muted"
                            pointerEvents="none"
                          >
                            {frequenciaTipo === 'VEZES' ? 'x/dia' : 'horas'}
                          </Text>
                        )}
                      </Box>
                    </GridItem>
                    <GridItem colSpan={{ base: 1, md: 3 }}>
                      <chakra.label
                        htmlFor="hemo-hr-inicio"
                        display="block"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        mb={1.5}
                      >
                        Horário Início
                      </chakra.label>
                      <Input
                        id="hemo-hr-inicio"
                        type="time"
                        value={horarioInicio}
                        onChange={(e) => setHorarioInicio(e.target.value)}
                        h="38px"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        _focus={{ borderColor: 'border.strong' }}
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="sm"
                        color="fg.primary"
                      />
                    </GridItem>
                  </Grid>
                )}
              </Stack>
            </Box>
          </Stack>
        )}

        {/* ABA 2: HISTÓRICO CLÍNICO */}
        {activeTab === 'clinico' && (
          <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={3.5}>
              <Flex
                align="center"
                gap={2}
                pb={2}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                  <Icon icon="lucide:activity" width={14} height={14} />
                </Box>
                <Text
                  as="span"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                >
                  01 / Dados Clínicos do Paciente
                </Text>
              </Flex>

              <Grid templateColumns={{ base: '1fr', md: 'repeat(4, 1fr)' }} gap={3}>
                <GridItem colSpan={{ base: 1, md: 3 }}>
                  <chakra.label
                    htmlFor="hemo-diagnostico"
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Diagnóstico / Hipótese Clínica Principal
                  </chakra.label>
                  <Input
                    id="hemo-diagnostico"
                    type="text"
                    placeholder="Descreva o diagnóstico ou quadro clínico que motiva a transfusão..."
                    value={diagnostico}
                    onChange={(e) => setDiagnostico(e.target.value)}
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontSize="sm"
                    color="fg.primary"
                  />
                </GridItem>
                <GridItem>
                  <chakra.label
                    htmlFor="hemo-peso"
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Peso Estimado (kg)
                  </chakra.label>
                  <Input
                    id="hemo-peso"
                    type="number"
                    step="0.1"
                    placeholder="Ex: 70"
                    value={peso}
                    onChange={(e) => setPeso(e.target.value)}
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="sm"
                    color="fg.primary"
                  />
                </GridItem>
              </Grid>
            </Stack>
          </Box>
        )}

        {/* ABA 3: JUSTIFICATIVA E EXAMES */}
        {activeTab === 'justificativa' && (
          <Stack gap={4}>
            {/* 01 / Indicações Clínicas */}
            <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
              <Stack gap={3}>
                <Flex
                  align="center"
                  justify="space-between"
                  pb={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Text
                    as="span"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.14em"
                    textTransform="uppercase"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                  >
                    01 / Indicações Transfusionais
                  </Text>
                  <Text
                    as="span"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="11px"
                    fontWeight="700"
                    color="fg.muted"
                  >
                    {indicacoesSelecionadas.length} selecionada(s)
                  </Text>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2}>
                  {opcoesIndicacoes.map((ind) => {
                    const checked = indicacoesSelecionadas.includes(ind);
                    return (
                      <chakra.label
                        key={ind}
                        display="flex"
                        alignItems="center"
                        gap={2.5}
                        px={3}
                        py={2}
                        rounded="sm"
                        borderWidth="1px"
                        borderLeftWidth={checked ? '3px' : '1px'}
                        fontSize="xs"
                        fontWeight={checked ? '600' : '500'}
                        cursor="pointer"
                        transition="all 0.15s"
                        bg={
                          checked
                            ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                            : 'bg.surface'
                        }
                        borderColor={
                          checked
                            ? { base: 'brand.300', _dark: 'brand.800' }
                            : 'border.subtle'
                        }
                        borderLeftColor={
                          checked
                            ? { base: 'brand.600', _dark: 'brand.400' }
                            : 'border.subtle'
                        }
                        color={
                          checked ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'
                        }
                        _hover={checked ? undefined : { borderColor: 'border.strong' }}
                      >
                        <Checkbox.Root
                          colorPalette="brand"
                          size="sm"
                          as="span"
                          checked={Boolean(checked)}
                          onCheckedChange={() => toggleIndicacao(ind)}
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control cursor="pointer" />
                        </Checkbox.Root>
                        <Text as="span" truncate>
                          {ind}
                        </Text>
                      </chakra.label>
                    );
                  })}
                </SimpleGrid>
              </Stack>
            </Box>

            {/* 02 / Resultados Laboratoriais Associados */}
            <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
              <Stack gap={3}>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  pb={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  02 / Critérios Laboratoriais (Anemia, Coagulopatia, Trombocitopenia)
                </Text>

                {/* Anemia */}
                <Box
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth={showAnemia ? '3px' : '1px'}
                  borderColor={
                    showAnemia ? { base: 'brand.300', _dark: 'brand.800' } : 'border.subtle'
                  }
                  borderLeftColor={
                    showAnemia ? { base: 'brand.600', _dark: 'brand.400' } : 'border.subtle'
                  }
                  bg="bg.surface"
                  p={3.5}
                >
                  <Stack gap={3}>
                    <chakra.label
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      cursor="pointer"
                    >
                      <Flex align="center" gap={2} fontSize="xs" fontWeight="600" color="fg.primary">
                        <Checkbox.Root
                          colorPalette="brand"
                          size="sm"
                          as="span"
                          checked={Boolean(showAnemia)}
                          onCheckedChange={(details) => setShowAnemia(Boolean(details.checked))}
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control cursor="pointer" />
                        </Checkbox.Root>
                        Anemia (Hemoglobina / Hematócrito)
                      </Flex>
                    </chakra.label>
                    {showAnemia && (
                      <SimpleGrid
                        columns={{ base: 1, sm: 3 }}
                        gap={3}
                        pt={2.5}
                        borderTopWidth="1px"
                        borderColor="border.subtle"
                        alignItems="end"
                      >
                        <Box>
                          <chakra.label
                            display="block"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            color="fg.muted"
                            mb={1.5}
                          >
                            Hb (g/dL)
                          </chakra.label>
                          <Input
                            type="text"
                            disabled={ignorarHbHt}
                            value={exameHb}
                            onChange={(e) => setExameHb(e.target.value)}
                            placeholder="Ex: 7.2"
                            h="38px"
                            bg="bg.surface"
                            borderColor="border.subtle"
                            _focus={{ borderColor: 'border.strong' }}
                            rounded="sm"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="sm"
                            color="fg.primary"
                          />
                        </Box>
                        <Box>
                          <chakra.label
                            display="block"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            color="fg.muted"
                            mb={1.5}
                          >
                            Ht (%)
                          </chakra.label>
                          <Input
                            type="text"
                            disabled={ignorarHbHt}
                            value={exameHt}
                            onChange={(e) => setExameHt(e.target.value)}
                            placeholder="Ex: 22"
                            h="38px"
                            bg="bg.surface"
                            borderColor="border.subtle"
                            _focus={{ borderColor: 'border.strong' }}
                            rounded="sm"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="sm"
                            color="fg.primary"
                          />
                        </Box>
                        <chakra.label
                          display="flex"
                          alignItems="center"
                          gap={2}
                          fontSize="xs"
                          fontWeight="500"
                          color="fg.muted"
                          pb={2.5}
                          cursor="pointer"
                        >
                          <Checkbox.Root
                            colorPalette="brand"
                            size="sm"
                            as="span"
                            checked={Boolean(ignorarHbHt)}
                            onCheckedChange={(details) => setIgnorarHbHt(Boolean(details.checked))}
                          >
                            <Checkbox.HiddenInput />
                            <Checkbox.Control cursor="pointer" />
                          </Checkbox.Root>
                          Sem resultado disponível
                        </chakra.label>
                      </SimpleGrid>
                    )}
                  </Stack>
                </Box>

                {/* Coagulopatia */}
                <Box
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth={showCoagulopatia ? '3px' : '1px'}
                  borderColor={
                    showCoagulopatia
                      ? { base: 'brand.300', _dark: 'brand.800' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    showCoagulopatia
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                  bg="bg.surface"
                  p={3.5}
                >
                  <Stack gap={3}>
                    <chakra.label
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      cursor="pointer"
                    >
                      <Flex align="center" gap={2} fontSize="xs" fontWeight="600" color="fg.primary">
                        <Checkbox.Root
                          colorPalette="brand"
                          size="sm"
                          as="span"
                          checked={Boolean(showCoagulopatia)}
                          onCheckedChange={(details) =>
                            setShowCoagulopatia(Boolean(details.checked))
                          }
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control cursor="pointer" />
                        </Checkbox.Root>
                        Coagulopatia (INR, TP, TTPA, Fibrinogênio)
                      </Flex>
                    </chakra.label>
                    {showCoagulopatia && (
                      <Stack gap={3} pt={2.5} borderTopWidth="1px" borderColor="border.subtle">
                        <SimpleGrid columns={{ base: 2, sm: 4 }} gap={3}>
                          <Box>
                            <chakra.label
                              display="block"
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                              color="fg.muted"
                              mb={1.5}
                            >
                              INR
                            </chakra.label>
                            <Input
                              type="text"
                              disabled={ignorarCoagulopatia}
                              value={exameINR}
                              onChange={(e) => setExameINR(e.target.value)}
                              h="38px"
                              bg="bg.surface"
                              borderColor="border.subtle"
                              _focus={{ borderColor: 'border.strong' }}
                              rounded="sm"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontSize="sm"
                              color="fg.primary"
                            />
                          </Box>
                          <Box>
                            <chakra.label
                              display="block"
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                              color="fg.muted"
                              mb={1.5}
                            >
                              TP (s)
                            </chakra.label>
                            <Input
                              type="text"
                              disabled={ignorarCoagulopatia}
                              value={exameTP}
                              onChange={(e) => setExameTP(e.target.value)}
                              h="38px"
                              bg="bg.surface"
                              borderColor="border.subtle"
                              _focus={{ borderColor: 'border.strong' }}
                              rounded="sm"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontSize="sm"
                              color="fg.primary"
                            />
                          </Box>
                          <Box>
                            <chakra.label
                              display="block"
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                              color="fg.muted"
                              mb={1.5}
                            >
                              TTPA (s)
                            </chakra.label>
                            <Input
                              type="text"
                              disabled={ignorarCoagulopatia}
                              value={exameTTPA}
                              onChange={(e) => setExameTTPA(e.target.value)}
                              h="38px"
                              bg="bg.surface"
                              borderColor="border.subtle"
                              _focus={{ borderColor: 'border.strong' }}
                              rounded="sm"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontSize="sm"
                              color="fg.primary"
                            />
                          </Box>
                          <Box>
                            <chakra.label
                              display="block"
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                              color="fg.muted"
                              mb={1.5}
                            >
                              Fibrinogênio
                            </chakra.label>
                            <Input
                              type="text"
                              disabled={ignorarCoagulopatia}
                              value={exameFibrinogenio}
                              onChange={(e) => setExameFibrinogenio(e.target.value)}
                              h="38px"
                              bg="bg.surface"
                              borderColor="border.subtle"
                              _focus={{ borderColor: 'border.strong' }}
                              rounded="sm"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontSize="sm"
                              color="fg.primary"
                            />
                          </Box>
                        </SimpleGrid>
                        <chakra.label
                          display="inline-flex"
                          alignItems="center"
                          gap={2}
                          fontSize="xs"
                          fontWeight="500"
                          color="fg.muted"
                          cursor="pointer"
                        >
                          <Checkbox.Root
                            colorPalette="brand"
                            size="sm"
                            as="span"
                            checked={Boolean(ignorarCoagulopatia)}
                            onCheckedChange={(details) =>
                              setIgnorarCoagulopatia(Boolean(details.checked))
                            }
                          >
                            <Checkbox.HiddenInput />
                            <Checkbox.Control cursor="pointer" />
                          </Checkbox.Root>
                          Sem resultado disponível
                        </chakra.label>
                      </Stack>
                    )}
                  </Stack>
                </Box>

                {/* Trombocitopenia */}
                <Box
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth={showTrombocitopenia ? '3px' : '1px'}
                  borderColor={
                    showTrombocitopenia
                      ? { base: 'brand.300', _dark: 'brand.800' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    showTrombocitopenia
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                  bg="bg.surface"
                  p={3.5}
                >
                  <Stack gap={3}>
                    <chakra.label
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      cursor="pointer"
                    >
                      <Flex align="center" gap={2} fontSize="xs" fontWeight="600" color="fg.primary">
                        <Checkbox.Root
                          colorPalette="brand"
                          size="sm"
                          as="span"
                          checked={Boolean(showTrombocitopenia)}
                          onCheckedChange={(details) =>
                            setShowTrombocitopenia(Boolean(details.checked))
                          }
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control cursor="pointer" />
                        </Checkbox.Root>
                        Trombocitopenia (Plaquetas)
                      </Flex>
                    </chakra.label>
                    {showTrombocitopenia && (
                      <SimpleGrid
                        columns={{ base: 1, sm: 3 }}
                        gap={3}
                        pt={2.5}
                        borderTopWidth="1px"
                        borderColor="border.subtle"
                        alignItems="end"
                      >
                        <Box>
                          <chakra.label
                            display="block"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            color="fg.muted"
                            mb={1.5}
                          >
                            Plaquetas (/mm³)
                          </chakra.label>
                          <Input
                            type="text"
                            disabled={ignorarPlaquetas}
                            value={examePlaquetas}
                            onChange={(e) => setExamePlaquetas(e.target.value)}
                            placeholder="Ex: 20000"
                            h="38px"
                            bg="bg.surface"
                            borderColor="border.subtle"
                            _focus={{ borderColor: 'border.strong' }}
                            rounded="sm"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="sm"
                            color="fg.primary"
                          />
                        </Box>
                        <Box>
                          <chakra.label
                            display="block"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            color="fg.muted"
                            mb={1.5}
                          >
                            Disfunção Plaquetária
                          </chakra.label>
                          {(() => {
                            const _col4 = createListCollection({
                              items: [
                                { value: 'Não', label: 'Não' },
                                { value: 'Sim', label: 'Sim' },
                              ],
                            });
                            return (
                              <Select.Root
                                collection={_col4}
                                value={
                                  String(disfuncaoPlaquetaria ?? '') !== ''
                                    ? [String(disfuncaoPlaquetaria)]
                                    : []
                                }
                                onValueChange={(details) =>
                                  setDisfuncaoPlaquetaria(details.value[0] ?? '')
                                }
                                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                              >
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger
                                    h="38px"
                                    bg="bg.surface"
                                    borderColor="border.subtle"
                                    _focus={{ borderColor: 'border.strong' }}
                                    rounded="sm"
                                    fontSize="sm"
                                    color="fg.primary"
                                  >
                                    <Select.ValueText placeholder="Selecione..." truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2000}>
                                    <Select.Content
                                      bg="bg.surface"
                                      borderWidth="1px"
                                      borderColor="border.subtle"
                                      rounded="sm"
                                      shadow="lg"
                                      p={1}
                                      minW="var(--reference-width)"
                                      maxW="min(440px, calc(100vw - 24px))"
                                      maxH="260px"
                                      overflowY="auto"
                                      className="custom-scrollbar"
                                    >
                                      {_col4.items.map((item) => (
                                        <Select.Item
                                          key={item.value}
                                          item={item}
                                          rounded="sm"
                                          px={2.5}
                                          py={2}
                                          fontSize="sm"
                                          cursor="pointer"
                                          _highlighted={{
                                            bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                            color: { base: 'brand.700', _dark: 'brand.200' },
                                          }}
                                        >
                                          <Select.ItemText>{item.label}</Select.ItemText>
                                          <Select.ItemIndicator
                                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                                          />
                                        </Select.Item>
                                      ))}
                                    </Select.Content>
                                  </Select.Positioner>
                                </Portal>
                              </Select.Root>
                            );
                          })()}
                        </Box>
                        <chakra.label
                          display="flex"
                          alignItems="center"
                          gap={2}
                          fontSize="xs"
                          fontWeight="500"
                          color="fg.muted"
                          pb={2.5}
                          cursor="pointer"
                        >
                          <Checkbox.Root
                            colorPalette="brand"
                            size="sm"
                            as="span"
                            checked={Boolean(ignorarPlaquetas)}
                            onCheckedChange={(details) =>
                              setIgnorarPlaquetas(Boolean(details.checked))
                            }
                          >
                            <Checkbox.HiddenInput />
                            <Checkbox.Control cursor="pointer" />
                          </Checkbox.Root>
                          Sem resultado disponível
                        </chakra.label>
                      </SimpleGrid>
                    )}
                  </Stack>
                </Box>
              </Stack>
            </Box>

            {/* 03 / Termo e Observações */}
            <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
              <Stack gap={3.5}>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  pb={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  03 / Consentimento e Cuidados Transfusionais
                </Text>

                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  px={3.5}
                  py={2.5}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth="3px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                  borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                  fontSize="xs"
                  fontWeight="600"
                  color={{ base: 'emerald.800', _dark: 'emerald.300' }}
                  cursor="pointer"
                >
                  <Checkbox.Root
                    colorPalette="emerald"
                    size="sm"
                    as="span"
                    checked={Boolean(termoAssinado)}
                    onCheckedChange={(details) => setTermoAssinado(Boolean(details.checked))}
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control cursor="pointer" />
                  </Checkbox.Root>
                  Termo de Consentimento Livre e Esclarecido (TCLE) assinado pelo paciente/responsável
                </chakra.label>

                <Box>
                  <chakra.label
                    htmlFor="hemo-obs"
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Observações e Cuidados Transfusionais
                  </chakra.label>
                  <Textarea
                    id="hemo-obs"
                    rows={2}
                    placeholder="Informe pré-medicação, filtro de leucócitos, irradiação ou cuidados especiais..."
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontSize="sm"
                    color="fg.primary"
                    resize="none"
                  />
                </Box>
              </Stack>
            </Box>
          </Stack>
        )}

        {/* Navegação auxiliar entre abas */}
        <Flex align="center" justify="space-between" pt={1}>
          <Box>
            {activeTab !== 'pedido' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                onClick={() => setActiveTab(activeTab === 'justificativa' ? 'clinico' : 'pedido')}
                fontFamily="mono"
                fontSize="11px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                cursor="pointer"
                gap={1.5}
              >
                <Icon icon="lucide:chevron-left" width={15} height={15} />
                Etapa Anterior
              </Button>
            )}
          </Box>
          <Box>
            {activeTab !== 'justificativa' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg={{ base: 'brand.50/70', _dark: 'brand.950/35' }}
                borderColor={{ base: 'brand.300', _dark: 'brand.800' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
                _hover={{
                  bg: { base: 'brand.100', _dark: 'brand.900/50' },
                  borderColor: { base: 'brand.500', _dark: 'brand.600' },
                }}
                onClick={() => setActiveTab(activeTab === 'pedido' ? 'clinico' : 'justificativa')}
                fontFamily="mono"
                fontSize="11px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                cursor="pointer"
                gap={1.5}
              >
                Próxima Etapa
                <Icon icon="lucide:chevron-right" width={15} height={15} />
              </Button>
            )}
          </Box>
        </Flex>
      </Stack>
    </BaseItemFormModal>
  );
}
