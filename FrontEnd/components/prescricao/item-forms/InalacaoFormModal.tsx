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
        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
          <Icon icon="lucide:wind" width={20} height={20} />
        </Box>
      }
      itemNome={itemNome}
      itemTipo={itemTipo}
    >
      {loadingDados ? (
        <VStack py={12} gap={3}>
          <Spinner size="md" color="sky.600" />
          <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
            Carregando dados...
          </Text>
        </VStack>
      ) : (
        <Stack gap={4}>
          {/* Bloco 1: Volume Base e Frequência */}
          <Box rounded="2xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={4}>
              <Flex align="center" justify="space-between" gap={2} flexWrap="wrap">
                <Flex align="center" gap={2} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Box color="sky.500" display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:wind" width={16} height={16} />
                  </Box>
                  <Text as="span">Volume e Frequência da Inalação</Text>
                </Flex>
                <Flex align="center" gap={1} flexWrap="wrap">
                  <Text as="span" fontSize="11px" fontWeight="medium" color="fg.muted" mr={1}>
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
                        colorPalette={isActive ? 'sky' : 'slate'}
                        onClick={() => {
                          setFrequenciaTipo(preset.tipo);
                          setFrequenciaValor(preset.valor);
                        }}
                        px={2}
                        py={0.5}
                        rounded="md"
                        fontSize="11px"
                        fontWeight="semibold"
                        bg={isActive ? undefined : 'bg.surface'}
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
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Volume (mL)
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
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      fontSize="sm"
                      fontWeight="semibold"
                      color="fg.primary"
                      pr={12}
                    />
                    <Text
                      as="span"
                      position="absolute"
                      right={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      fontSize="xs"
                      fontWeight="semibold"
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
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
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
                          <Select.Trigger aria-label="Tipo de frequência da inalação" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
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
                </GridItem>

                <GridItem colSpan={{ base: 1, md: 4 }}>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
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
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      fontSize="sm"
                      fontWeight="semibold"
                      color="fg.primary"
                      pr={16}
                    />
                    {frequenciaTipo !== 'CONTINUA' && (
                      <Text
                        as="span"
                        position="absolute"
                        right={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        fontSize="11px"
                        fontWeight="semibold"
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

          {/* Bloco 2: Drogas Complementares */}
          <Box rounded="2xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={3}>
              <Flex align="center" justify="space-between">
                <Flex align="center" gap={2} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Box color="sky.500" display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:pill" width={16} height={16} />
                  </Box>
                  <Text as="span">Drogas Complementares</Text>
                </Flex>
                <Text as="span" fontSize="11px" fontWeight="medium" color="fg.muted">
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
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'sky.200', _dark: 'sky.800' }}
                >
                  <Stack gap={3}>
                    <Flex justify="space-between" align="center">
                      <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Droga Selecionada:{' '}
                        <Text as="span" color={{ base: 'sky.600', _dark: 'sky.400' }} fontWeight="bold">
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
                        rounded="lg"
                      >
                        <Icon icon="lucide:x" width={16} height={16} />
                      </IconButton>
                    </Flex>
                    <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={2.5} alignItems="end">
                      <GridItem colSpan={{ base: 1, md: 5 }}>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb={1.5}
                        >
                          Dosagem
                        </chakra.label>
                        <Input
                          type="text"
                          value={dosagemInalacao}
                          onChange={(e) => setDosagemInalacao(e.target.value)}
                          placeholder="Ex: 5"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          rounded="xl"
                          fontSize="sm"
                          color="fg.primary"
                        />
                      </GridItem>
                      <GridItem colSpan={{ base: 1, md: 5 }}>
                        <chakra.label
                          display="block"
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.secondary"
                          mb={1.5}
                        >
                          Tipo de Dosagem
                        </chakra.label>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...(drogaInalacaoSelecionada.dosagens ?? []).map((d: any) => ({ value: String(d.tipo_dosagem.nome), label: String(d.tipo_dosagem.nome) }))] });
                          return (
                            <Select.Root collection={_col2} value={[String((tipoDosagemInalacao) ?? '')]} onValueChange={(details) => setTipoDosagemInalacao((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-label="Tipo de dosagem da droga complementar" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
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
                      </GridItem>
                      <GridItem colSpan={{ base: 1, md: 2 }}>
                        <Button
                          type="button"
                          w="full"
                          colorPalette="sky"
                          size="sm"
                          rounded="xl"
                          fontSize="xs"
                          fontWeight="semibold"
                          gap={1.5}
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
                          <Icon icon="lucide:plus" width={16} height={16} />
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
                      rounded="xl"
                    >
                      <Flex align="center" gap={2} fontSize="xs">
                        <Text as="span" fontWeight="semibold" color="fg.primary">
                          {droga.nome}
                        </Text>
                        <Badge
                          colorPalette="sky"
                          variant="subtle"
                          px={2}
                          py={0.5}
                          rounded="md"
                          fontWeight="semibold"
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
                        rounded="lg"
                      >
                        <Icon icon="lucide:trash-2" width={16} height={16} />
                      </IconButton>
                    </Flex>
                  ))}
                </Stack>
              )}
            </Stack>
          </Box>

          {/* Bloco 3: Prioridade e Somente Hoje */}
          <Box rounded="2xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              align={{ base: 'flex-start', sm: 'center' }}
              justify="space-between"
              gap={3}
            >
              <Stack gap={1.5}>
                <Flex align="center" gap={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Box color="amber.500" display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:zap" width={14} height={14} />
                  </Box>
                  <Text as="span">Prioridade / Condição</Text>
                </Flex>
                <Flex flexWrap="wrap" gap={1.5}>
                  {prioridades.map((p) => (
                    <Button
                      key={p}
                      type="button"
                      size="xs"
                      variant={prioridade === p ? 'solid' : 'outline'}
                      colorPalette={prioridade === p ? 'sky' : 'slate'}
                      onClick={() => setPrioridade(p)}
                      px={3}
                      py={1.5}
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={prioridade === p ? undefined : 'bg.surface'}
                    >
                      {p}
                    </Button>
                  ))}
                </Flex>
              </Stack>

              <Button
                type="button"
                size="sm"
                variant={somenteHoje ? 'solid' : 'outline'}
                colorPalette={somenteHoje ? 'amber' : 'slate'}
                onClick={() => setSomenteHoje(!somenteHoje)}
                px={3.5}
                py={2}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                alignSelf={{ base: 'flex-start', sm: 'flex-end' }}
                bg={somenteHoje ? undefined : 'bg.surface'}
                gap={2}
              >
                <Icon icon="lucide:calendar-clock" width={16} height={16} />
                Somente Hoje
              </Button>
            </Flex>
          </Box>

          {/* Bloco 4: Observações / Orientações */}
          <Box rounded="2xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
            <Stack gap={2}>
              <chakra.label
                htmlFor="inalacao-orientacao"
                display="flex"
                alignItems="center"
                gap={2}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
              >
                <Box color="sky.500" display="inline-flex" flexShrink={0}>
                  <Icon icon="lucide:file-text" width={16} height={16} />
                </Box>
                Observações / Orientações
              </chakra.label>
              <Textarea
                id="inalacao-orientacao"
                rows={3}
                value={orientacao}
                onChange={(e) => setOrientacao(e.target.value)}
                placeholder="Digite orientações específicas ou condutas..."
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="xl"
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
