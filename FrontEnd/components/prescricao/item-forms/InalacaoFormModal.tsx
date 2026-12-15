'use client';

import { useState, useEffect } from 'react';
import { BuscadorAutocomplete } from '../../BuscadorAutocomplete';
import { produtoService } from '@/services/produtoService';
import { Produto } from '@/types/estoque/estoque';
import { BaseItemFormModal } from './BaseItemFormModal';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';

interface InalacaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  initialData?: any;
  is_antimicrobiano?: boolean;
  is_psicotropico?: boolean;
}

const FREQ_PRESETS = [
  { label: '4/4h', tipo: 'DE', valor: '4' },
  { label: '6/6h', tipo: 'DE', valor: '6' },
  { label: '8/8h', tipo: 'DE', valor: '8' },
  { label: '12/12h', tipo: 'DE', valor: '12' },
  { label: 'Contínua', tipo: 'CONTINUA', valor: '' },
];

export function InalacaoFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  itemTipo,
  initialData,
  is_antimicrobiano,
  is_psicotropico,
}: InalacaoFormModalProps) {
  const [doseQuantidade, setDoseQuantidade] = useState('');
  const [frequenciaTipo, setFrequenciaTipo] = useState('DE');
  const [frequenciaValor, setFrequenciaValor] = useState('');
  const [orientacao, setOrientacao] = useState('');
  const [prioridade, setPrioridade] = useState('Nenhuma');
  const [somenteHoje, setSomenteHoje] = useState(false);
  const [loadingDados, setLoadingDados] = useState(true);

  const [produtosMedicao, setProdutosMedicao] = useState<Produto[]>([]);
  const [drogasSelecionadasInalacao, setDrogasSelecionadasInalacao] = useState<
    {
      id: number;
      produto_id?: number;
      nome: string;
      dosagem: string;
      tipo_dosagem: string;
      tipo_dosagem_id?: number;
    }[]
  >([]);
  const [drogaInalacaoSelecionada, setDrogaInalacaoSelecionada] = useState<{
    id: number;
    nome: string;
    dosagens?: any[];
  } | null>(null);
  const [dosagemInalacao, setDosagemInalacao] = useState('');
  const [tipoDosagemInalacao, setTipoDosagemInalacao] = useState('');

  useEffect(() => {
    const carregarProdutos = async () => {
      setLoadingDados(true);
      try {
        const response = await produtoService.lists(
          0,
          1000,
          undefined,
          undefined,
          undefined,
          undefined,
          true
        );
        setProdutosMedicao(
          (response.dados || []).filter(
            (p: Produto) => p.status_cadastro !== 'PENDENTE' && p.gerenciado_por !== 'NUTRICAO'
          )
        );
      } catch (error) {
        console.error('Erro ao carregar produtos para inalação:', error);
      } finally {
        setLoadingDados(false);
      }
    };
    if (isOpen) carregarProdutos();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const detalhes = initialData.detalhes_json || {};
        setDoseQuantidade(
          detalhes.dose_quantidade ||
            detalhes.doseQuantidade ||
            initialData.dose ||
            initialData.dose_quantidade ||
            initialData.doseQuantidade ||
            ''
        );
        setFrequenciaTipo(
          detalhes.frequencia_tipo ||
            detalhes.frequenciaTipo ||
            initialData.frequencia_tipo ||
            initialData.frequenciaTipo ||
            'DE'
        );
        setFrequenciaValor(
          detalhes.frequencia_valor ||
            detalhes.frequenciaValor ||
            initialData.frequencia_valor ||
            initialData.frequenciaValor ||
            ''
        );
        setOrientacao(detalhes.orientacao_original || initialData.orientacao_original || '');
        setPrioridade(detalhes.prioridade || initialData.prioridade || 'Nenhuma');
        setSomenteHoje(
          detalhes.somente_hoje ||
            detalhes.somenteHoje ||
            initialData.somente_hoje ||
            initialData.somenteHoje ||
            false
        );
        setDrogasSelecionadasInalacao(
          detalhes.drogas_selecionadas_inalacao ||
            detalhes.drogasSelecionadasInalacao ||
            initialData.drogas_selecionadas_inalacao ||
            initialData.drogasSelecionadasInalacao ||
            []
        );
      } else {
        setDoseQuantidade('');
        setFrequenciaTipo('DE');
        setFrequenciaValor('');
        setOrientacao('');
        setPrioridade('Nenhuma');
        setSomenteHoje(false);
        setDrogasSelecionadasInalacao([]);
      }
    }
  }, [isOpen, initialData]);

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();

    let frequenciaFinal = '';
    if (frequenciaTipo === 'DE') frequenciaFinal = `DE ${frequenciaValor} EM ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'VEZES') frequenciaFinal = `${frequenciaValor} VEZES AO DIA`;
    else if (frequenciaTipo === 'AS') frequenciaFinal = `ÀS ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'CONTINUA') frequenciaFinal = 'CONTÍNUA';

    onConfirm({
      item_nome: itemNome,
      item_tipo: itemTipo,
      detalhes_json: {
        dose_quantidade: doseQuantidade,
        dose_unidade: 'ML',
        via_original: 'INALATÓRIA',
        frequencia_tipo: frequenciaTipo,
        frequencia_valor: frequenciaValor,
        prioridade,
        orientacao_original: orientacao,
        somente_hoje: somenteHoje,
        drogas_selecionadas_inalacao: drogasSelecionadasInalacao,
        frequencia_original: frequenciaFinal,
        is_antimicrobiano: is_antimicrobiano,
        is_psicotropico: is_psicotropico,
      },
    });
  };

  const prioridades = ['Nenhuma', 'Imediato', 'Atenção', 'Se Necessário', 'ACM'];

  return (
    <BaseItemFormModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirmar}
      title="Detalhes da Inalação"
      icon={
        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
          <Icon icon="lucide:wind" width={18} height={18} />
        </Box>
      }
      itemNome={itemNome}
      itemTipo={itemTipo}
    >
      {loadingDados ? (
        <VStack py={12} gap={3}>
          <Spinner size="md" color={{ base: 'brand.600', _dark: 'brand.400' }} />
          <Text
            fontFamily="mono"
            fontSize="11px"
            fontWeight="600"
            letterSpacing="0.06em"
            textTransform="uppercase"
            color="fg.muted"
          >
            Carregando dados...
          </Text>
        </VStack>
      ) : (
        <Stack gap={4}>
          {/* 01 / Volume Base e Frequência */}
          <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={3.5}>
              <Flex
                align="center"
                justify="space-between"
                gap={2}
                flexWrap="wrap"
                pb={2.5}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={2}>
                  <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:wind" width={14} height={14} />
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
                    01 / Volume e Frequência da Inalação
                  </Text>
                </Flex>
                <Flex align="center" gap={1} flexWrap="wrap">
                  <Text
                    as="span"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="600"
                    letterSpacing="0.06em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mr={1}
                  >
                    Atalhos:
                  </Text>
                  {FREQ_PRESETS.map((preset) => {
                    const isActive =
                      frequenciaTipo === preset.tipo &&
                      (preset.tipo === 'CONTINUA' || frequenciaValor === preset.valor);
                    return (
                      <Button
                        key={preset.label}
                        type="button"
                        size="2xs"
                        variant={isActive ? 'solid' : 'outline'}
                        colorPalette={isActive ? 'brand' : undefined}
                        bg={isActive ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                        color={isActive ? 'white' : 'fg.secondary'}
                        borderColor={isActive ? 'transparent' : 'border.subtle'}
                        _hover={
                          isActive
                            ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                            : { bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }
                        }
                        onClick={() => {
                          setFrequenciaTipo(preset.tipo);
                          setFrequenciaValor(preset.valor);
                        }}
                        px={2}
                        h="26px"
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="11px"
                        fontWeight="600"
                        cursor="pointer"
                      >
                        {preset.label}
                      </Button>
                    );
                  })}
                </Flex>
              </Flex>

              <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={3} alignItems="end">
                <GridItem colSpan={{ base: 1, md: 4 }}>
                  <chakra.label
                    htmlFor="inalacao-volume"
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Volume (mL){' '}
                    <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                      *
                    </Text>
                  </chakra.label>
                  <Box position="relative">
                    <Input
                      id="inalacao-volume"
                      type="text"
                      required
                      autoFocus
                      placeholder="Ex: 5"
                      value={doseQuantidade}
                      onChange={(e) => setDoseQuantidade(e.target.value)}
                      h="38px"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="sm"
                      fontWeight="600"
                      color="fg.primary"
                      pr={12}
                    />
                    <Text
                      as="span"
                      position="absolute"
                      right={3}
                      top="50%"
                      transform="translateY(-50%)"
                      fontFamily="mono"
                      fontSize="11px"
                      fontWeight="600"
                      color="fg.muted"
                      pointerEvents="none"
                    >
                      mL
                    </Text>
                  </Box>
                </GridItem>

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
                    Regime de Frequência
                  </chakra.label>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: "DE", label: "De X em X horas" }, { value: "AS", label: "Às (Horários fixos)" }, { value: "VEZES", label: "Vez(es) ao dia" }, { value: "CONTINUA", label: "Contínua" }] });
                    return (
                      <Select.Root collection={_col1} value={String((frequenciaTipo) ?? '') !== '' ? [String(frequenciaTipo)] : []} onValueChange={(details) => setFrequenciaTipo((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-label="Tipo de frequência da inalação" h="38px" bg="bg.surface" borderColor="border.subtle" _focus={{ borderColor: 'border.strong' }} rounded="sm" fontSize="sm" color="fg.primary">
                            <Select.ValueText placeholder='Selecione...' truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col1.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                </GridItem>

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
                    Intervalo / Valor
                  </chakra.label>
                  <Box position="relative">
                    <Input
                      type="text"
                      aria-label="Valor da frequência da inalação"
                      placeholder={
                        frequenciaTipo === 'CONTINUA'
                          ? 'N/A'
                          : frequenciaTipo === 'AS'
                            ? '00,08,16'
                            : 'Ex: 6'
                      }
                      disabled={frequenciaTipo === 'CONTINUA'}
                      value={frequenciaTipo === 'CONTINUA' ? '' : frequenciaValor}
                      onChange={(e) => setFrequenciaValor(e.target.value)}
                      h="38px"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="sm"
                      fontWeight="600"
                      color="fg.primary"
                      pr={16}
                    />
                    {frequenciaTipo !== 'CONTINUA' && (
                      <Text
                        as="span"
                        position="absolute"
                        right={3}
                        top="50%"
                        transform="translateY(-50%)"
                        fontFamily="mono"
                        fontSize="11px"
                        fontWeight="600"
                        color="fg.muted"
                        pointerEvents="none"
                      >
                        {frequenciaTipo === 'VEZES' ? 'x/dia' : 'hora(s)'}
                      </Text>
                    )}
                  </Box>
                </GridItem>
              </Grid>
            </Stack>
          </Box>

          {/* 02 / Drogas Complementares */}
          <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={3}>
              <Flex
                align="center"
                justify="space-between"
                pb={2.5}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={2}>
                  <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:pill" width={14} height={14} />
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
                    02 / Drogas Complementares
                  </Text>
                </Flex>
                <Text
                  as="span"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  fontSize="10px"
                  fontWeight="600"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  color="fg.muted"
                >
                  {drogasSelecionadasInalacao.length} adicionada(s)
                </Text>
              </Flex>

              <BuscadorAutocomplete
                items={produtosMedicao}
                placeholder="Buscar medicação para adicionar na inalação..."
                onSelect={(id) => {
                  const med = produtosMedicao.find((m) => m.id.toString() === id);
                  if (med) {
                    setDrogaInalacaoSelecionada({
                      id: med.id,
                      nome: med.nome,
                      dosagens: (med as any).medicamento?.dosagens,
                    });
                  }
                }}
                renderItem={(item) => item.nome}
              />

              {drogaInalacaoSelecionada && (
                <Box
                  p={3.5}
                  bg="bg.surface"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
                >
                  <Stack gap={3}>
                    <Flex justify="space-between" align="center">
                      <Text fontSize="xs" fontWeight="600" color="fg.secondary">
                        Droga Selecionada:{' '}
                        <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }} fontWeight="700">
                          {drogaInalacaoSelecionada.nome}
                        </Text>
                      </Text>
                      <IconButton
                        type="button"
                        size="xs"
                        variant="ghost"
                        colorPalette="rose"
                        onClick={() => {
                          setDrogaInalacaoSelecionada(null);
                          setDosagemInalacao('');
                          setTipoDosagemInalacao('');
                        }}
                        aria-label="Cancelar droga selecionada"
                        rounded="sm"
                        cursor="pointer"
                      >
                        <Icon icon="lucide:x" width={16} height={16} />
                      </IconButton>
                    </Flex>
                    <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={2.5} alignItems="end">
                      <GridItem colSpan={{ base: 1, md: 5 }}>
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
                          Dosagem{' '}
                          <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                            *
                          </Text>
                        </chakra.label>
                        <Input
                          type="text"
                          value={dosagemInalacao}
                          onChange={(e) => setDosagemInalacao(e.target.value)}
                          placeholder="Ex: 5"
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
                      <GridItem colSpan={{ base: 1, md: 5 }}>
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
                          Tipo de Dosagem{' '}
                          <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                            *
                          </Text>
                        </chakra.label>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...(drogaInalacaoSelecionada.dosagens ?? []).map((d: any) => ({ value: String(d.tipo_dosagem.nome), label: String(d.tipo_dosagem.nome) }))] });
                          return (
                            <Select.Root collection={_col2} value={[String((tipoDosagemInalacao) ?? '')]} onValueChange={(details) => setTipoDosagemInalacao((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-label="Tipo de dosagem da droga complementar" h="38px" bg="bg.surface" borderColor="border.subtle" _focus={{ borderColor: 'border.strong' }} rounded="sm" fontSize="sm" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col2.items.map((item) => (
                                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                      </GridItem>
                      <GridItem colSpan={{ base: 1, md: 2 }}>
                        <Button
                          type="button"
                          w="full"
                          h="36px"
                          colorPalette="brand"
                          bg={{ base: 'brand.600', _dark: 'brand.500' }}
                          _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                          color="white"
                          size="sm"
                          rounded="sm"
                          fontSize="xs"
                          fontWeight="600"
                          gap={1.5}
                          cursor="pointer"
                          disabled={!dosagemInalacao || !tipoDosagemInalacao}
                          onClick={() => {
                            if (dosagemInalacao && tipoDosagemInalacao) {
                              const dosagemObj = drogaInalacaoSelecionada.dosagens?.find(
                                (d: any) => d.tipo_dosagem.nome === tipoDosagemInalacao
                              );
                              setDrogasSelecionadasInalacao([
                                ...drogasSelecionadasInalacao,
                                {
                                  id: drogaInalacaoSelecionada.id,
                                  produto_id: drogaInalacaoSelecionada.id,
                                  nome: drogaInalacaoSelecionada.nome,
                                  dosagem: dosagemInalacao,
                                  tipo_dosagem: tipoDosagemInalacao,
                                  tipo_dosagem_id: dosagemObj?.tipo_dosagem_id,
                                },
                              ]);
                              setDrogaInalacaoSelecionada(null);
                              setDosagemInalacao('');
                              setTipoDosagemInalacao('');
                            }
                          }}
                        >
                          <Icon icon="lucide:plus" width={15} height={15} />
                          Adicionar
                        </Button>
                      </GridItem>
                    </Grid>
                  </Stack>
                </Box>
              )}

              {drogasSelecionadasInalacao.length > 0 && (
                <Stack gap={1.5} pt={1}>
                  {drogasSelecionadasInalacao.map((droga, idx) => (
                    <Flex
                      key={`${droga.id}-${idx}`}
                      align="center"
                      justify="space-between"
                      px={3.5}
                      py={2}
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="sm"
                    >
                      <Flex align="center" gap={2} fontSize="xs">
                        <Text as="span" fontWeight="600" color="fg.primary">
                          {droga.nome}
                        </Text>
                        <Badge
                          bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                          px={2}
                          py={0.5}
                          rounded="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="11px"
                          fontWeight="700"
                        >
                          {droga.dosagem} {droga.tipo_dosagem}
                        </Badge>
                      </Flex>
                      <IconButton
                        type="button"
                        size="xs"
                        variant="ghost"
                        colorPalette="rose"
                        aria-label={`Remover ${droga.nome}`}
                        onClick={() =>
                          setDrogasSelecionadasInalacao(
                            drogasSelecionadasInalacao.filter((_, i) => i !== idx)
                          )
                        }
                        rounded="sm"
                        cursor="pointer"
                      >
                        <Icon icon="lucide:trash-2" width={15} height={15} />
                      </IconButton>
                    </Flex>
                  ))}
                </Stack>
              )}
            </Stack>
          </Box>

          {/* 03 / Prioridade e Somente Hoje */}
          <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={3}>
              <Flex
                align="center"
                justify="space-between"
                pb={2.5}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex align="center" gap={1.5}>
                  <Box color={{ base: 'amber.600', _dark: 'amber.400' }} display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:zap" width={14} height={14} />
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
                    03 / Prioridade / Condição
                  </Text>
                </Flex>
              </Flex>

              <Flex
                direction={{ base: 'column', sm: 'row' }}
                align={{ base: 'flex-start', sm: 'center' }}
                justify="space-between"
                gap={3}
              >
                <Flex flexWrap="wrap" gap={1.5}>
                  {prioridades.map((p) => {
                    const ativo = prioridade === p;
                    return (
                      <Button
                        key={p}
                        type="button"
                        size="xs"
                        h="36px"
                        variant={ativo ? 'solid' : 'outline'}
                        colorPalette={ativo ? 'brand' : undefined}
                        bg={ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                        color={ativo ? 'white' : 'fg.secondary'}
                        borderColor={ativo ? 'transparent' : 'border.subtle'}
                        _hover={
                          ativo
                            ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                            : { bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }
                        }
                        onClick={() => setPrioridade(p)}
                        px={3}
                        rounded="sm"
                        fontSize="xs"
                        fontWeight="600"
                        cursor="pointer"
                      >
                        {p}
                      </Button>
                    );
                  })}
                </Flex>

                <Button
                  type="button"
                  size="sm"
                  h="36px"
                  variant={somenteHoje ? 'solid' : 'outline'}
                  colorPalette={somenteHoje ? 'amber' : undefined}
                  bg={somenteHoje ? { base: 'amber.600', _dark: 'amber.500' } : 'bg.surface'}
                  color={somenteHoje ? 'white' : 'fg.secondary'}
                  borderColor={somenteHoje ? 'transparent' : 'border.subtle'}
                  _hover={
                    somenteHoje
                      ? { bg: { base: 'amber.700', _dark: 'amber.400' } }
                      : { bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }
                  }
                  onClick={() => setSomenteHoje(!somenteHoje)}
                  px={3.5}
                  rounded="sm"
                  fontSize="xs"
                  fontWeight="600"
                  alignSelf={{ base: 'flex-start', sm: 'center' }}
                  gap={2}
                  cursor="pointer"
                >
                  <Icon icon="lucide:calendar-clock" width={15} height={15} />
                  Somente Hoje
                </Button>
              </Flex>
            </Stack>
          </Box>

          {/* 04 / Observações / Orientações */}
          <Box rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={2.5}>
              <chakra.label
                htmlFor="inalacao-orientacao"
                display="flex"
                alignItems="center"
                gap={2}
                pb={2.5}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.14em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                  <Icon icon="lucide:file-text" width={14} height={14} />
                </Box>
                04 / Observações / Orientações
              </chakra.label>
              <Textarea
                id="inalacao-orientacao"
                rows={3}
                value={orientacao}
                onChange={(e) => setOrientacao(e.target.value)}
                placeholder="Digite orientações específicas ou condutas..."
                bg="bg.surface"
                borderColor="border.subtle"
                _focus={{ borderColor: 'border.strong' }}
                rounded="sm"
                fontSize="sm"
                color="fg.primary"
                resize="none"
              />
            </Stack>
          </Box>
        </Stack>
      )}
    </BaseItemFormModal>
  );
}
