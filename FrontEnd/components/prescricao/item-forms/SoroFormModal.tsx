'use client';

import { useState, useEffect } from 'react';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import { Medicamento, TipoDosagem, ViaAdministracao } from '@/types/estoque/medicamento';
import { medicamentoService } from '@/services/medicamentoService';
import { ComponenteSolucao, UnidadeVelocidadeSoro } from '@/types/internacao/prescricao';
import { BaseItemFormModal } from './BaseItemFormModal';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  IconButton,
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

interface SoroFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  dosagens?: any[];
  viasAdministracao?: any[];
  initialData?: any;
  is_antimicrobiano?: boolean;
  is_psicotropico?: boolean;
}

const UNIDADES_VELOCIDADE: { value: UnidadeVelocidadeSoro; label: string }[] = [
  { value: 'MICROGOTAS_PESO', label: 'Microgotas p/Peso' },
  { value: 'MICROGRAMA_PESO_KG', label: 'Micrograma p/Peso(KG)' },
  { value: 'ML_HORA', label: 'ML p/ Hora' },
];

const unidadesVelocidadeCollection = createListCollection({
  items: UNIDADES_VELOCIDADE,
});

const ATALHOS_FREQUENCIA = [
  { label: '6/6h', tipo: 'DE', valor: '6' },
  { label: '8/8h', tipo: 'DE', valor: '8' },
  { label: '12/12h', tipo: 'DE', valor: '12' },
  { label: '24/24h', tipo: 'DE', valor: '24' },
  { label: 'Contínua', tipo: 'CONTINUA', valor: '' },
];

export function SoroFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  itemTipo,
  dosagens,
  viasAdministracao: viasAdministracaoProp,
  initialData,
  is_antimicrobiano,
  is_psicotropico,
}: SoroFormModalProps) {
  const [doseQuantidade, setDoseQuantidade] = useState('');
  const [doseUnidade, setDoseUnidade] = useState('');
  const [infusaoVolume, setInfusaoVolume] = useState('');
  const [via, setVia] = useState('');
  const [frequenciaTipo, setFrequenciaTipo] = useState('DE');
  const [frequenciaValor, setFrequenciaValor] = useState('');
  const [prioridade, setPrioridade] = useState('Nenhuma');
  const [orientacao, setOrientacao] = useState('');
  const [loadingDados, setLoadingDados] = useState(true);

  const [infusaoHoras, setInfusaoHoras] = useState('');
  const [componentes, setComponentes] = useState<ComponenteSolucao[]>([]);
  const [solucoes, setSolucoes] = useState<Medicamento[]>([]);
  const [loadingSolucoes, setLoadingSolucoes] = useState(false);
  const [erroSolucoes, setErroSolucoes] = useState(false);
  const [velocidadeValor, setVelocidadeValor] = useState('');
  const [velocidadeUnidade, setVelocidadeUnidade] = useState<UnidadeVelocidadeSoro | ''>('');
  const velocidade = velocidadeValor && velocidadeUnidade
    ? `${velocidadeValor} ${UNIDADES_VELOCIDADE.find(unidade => unidade.value === velocidadeUnidade)?.label || ''}`
    : '';

  useEffect(() => {
    if (!isOpen) return;

    let ignorar = false;
    setLoadingSolucoes(true);
    setErroSolucoes(false);
    async function carregarSolucoes() {
      const registros: Medicamento[] = [];
      const limite = 100;
      try {
        let totalPaginas = 1;
        for (let pagina = 1; pagina <= totalPaginas && !ignorar; pagina++) {
          const resultado = await medicamentoService.listar(
            (pagina - 1) * limite,
            limite,
            undefined,
            undefined,
            undefined,
            true,
            { para_componente_solucao: true }
          );
          registros.push(...resultado.dados);
          totalPaginas = resultado.total_paginas;
        }
        if (!ignorar) setSolucoes(registros);
      } catch {
        if (!ignorar) {
          setSolucoes([]);
          setErroSolucoes(true);
        }
      } finally {
        if (!ignorar) setLoadingSolucoes(false);
      }
    }
    carregarSolucoes();
    return () => {
      ignorar = true;
    };
  }, [isOpen]);

  const [bombaInfusao, setBombaInfusao] = useState(false);
  const [somenteHoje, setSomenteHoje] = useState(false);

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
          const viaResponse = await viaAdministracaoService.listar(0, 1000, undefined, true);
          setViasAdministracao(viaResponse.dados || []);
        }

        if (dosagens && dosagens.length > 0) {
          const dosagensDoProduto = dosagens
            .map((d: any) => d.tipo_dosagem)
            .filter((td: TipoDosagem) => td && td.ativo);
          setTiposDosagem(dosagensDoProduto);
        } else {
          const dosagemResponse = await tipoDosagemService.listar(0, 1000, undefined, true);
          setTiposDosagem(dosagemResponse.dados || []);
        }
      } catch (error) {
        console.error('Erro ao carregar dados para soro:', error);
      } finally {
        setLoadingDados(false);
      }
    };
    if (isOpen) carregarDados();
  }, [isOpen, dosagens, viasAdministracaoProp]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const detalhes = initialData.detalhes_json || initialData;
        const unidade =
          detalhes.dose_unidade || detalhes.doseUnidade || initialData.dose_unidade || 'ML';
        const dose = String(
          detalhes.dose_quantidade || detalhes.doseQuantidade || initialData.dose_quantidade || ''
        ).replace(',', '.');
        setDoseQuantidade(dose);
        setDoseUnidade(unidade);
        setInfusaoVolume(
          String(
            detalhes.infusao_volume_ml ?? (unidade.trim().toUpperCase() === 'ML' ? dose : '')
          ).replace(',', '.')
        );
        setComponentes(detalhes.componentes_solucao || []);
        setVia(detalhes.via_original || initialData.via_original || initialData.via || '');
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
        setPrioridade(detalhes.prioridade || initialData.prioridade || 'Nenhuma');
        setOrientacao(
          detalhes.orientacao_original ||
            initialData.orientacao_original ||
            initialData.orientacao ||
            ''
        );
        const horas = Number(
          String(detalhes.infusao_horas || detalhes.infusaoHoras || '0').replace(',', '.')
        );
        const minutos = Number(
          String(detalhes.infusao_minutos || detalhes.infusaoMinutos || '0').replace(',', '.')
        );
        const tempo = horas + minutos / 60;
        setInfusaoHoras(Number.isFinite(tempo) && tempo > 0 ? String(tempo) : '');
        const velocidadeAnterior = /^([\d.,]+)\s*mL\/h$/i.exec(String(detalhes.velocidade || '').trim());
        setVelocidadeValor(String(detalhes.velocidade_valor ?? (velocidadeAnterior
          ? velocidadeAnterior[1].replace(/\./g, '').replace(',', '.') : '')));
        setVelocidadeUnidade(detalhes.velocidade_unidade || (velocidadeAnterior ? 'ML_HORA' : ''));

        setBombaInfusao(
          detalhes.bomba_infusao ||
            detalhes.bombaInfusao ||
            initialData.bomba_infusao ||
            initialData.bombaInfusao ||
            false
        );
        setSomenteHoje(
          detalhes.somente_hoje ||
            detalhes.somenteHoje ||
            initialData.somente_hoje ||
            initialData.somenteHoje ||
            false
        );
      } else {
        setDoseQuantidade('');
        setDoseUnidade('');
        setInfusaoVolume('');
        setComponentes([]);
        setVia('EV');
        setFrequenciaTipo('DE');
        setFrequenciaValor('');
        setPrioridade('Nenhuma');
        setOrientacao('');
        setInfusaoHoras('');
        setVelocidadeValor('');
        setVelocidadeUnidade('');
        setBombaInfusao(false);
        setSomenteHoje(false);
      }
    }
  }, [isOpen, initialData]);

  const atualizarComponente = (index: number, valores: Partial<ComponenteSolucao>) => {
    setComponentes((atuais) =>
      atuais.map((componente, i) => (i === index ? { ...componente, ...valores } : componente))
    );
  };

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      Number(doseQuantidade) <= 0 ||
      Number(infusaoVolume) <= 0 ||
      Number(infusaoHoras) <= 0 ||
      componentes.some((componente) => Number(componente.dose_quantidade) <= 0)
    ) {
      toast.error('Informe valores maiores que zero para volume, tempo e doses.');
      return;
    }

    if ((velocidadeValor || velocidadeUnidade) && (
      !Number.isFinite(Number(velocidadeValor)) || Number(velocidadeValor) <= 0 ||
      !UNIDADES_VELOCIDADE.some(unidade => unidade.value === velocidadeUnidade)
    )) {
      toast.error('Informe uma velocidade maior que zero e selecione a unidade de medida.');
      return;
    }

    let frequenciaFinal = '';
    if (frequenciaTipo === 'DE') frequenciaFinal = `DE ${frequenciaValor} EM ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'VEZES') frequenciaFinal = `${frequenciaValor} VEZES AO DIA`;
    else if (frequenciaTipo === 'AS') frequenciaFinal = `ÀS ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'CONTINUA') frequenciaFinal = 'CONTÍNUA';

    const selectedDosagem = tiposDosagem.find((t) => t.nome === doseUnidade);

    onConfirm({
      item_nome: itemNome,
      item_tipo: itemTipo,
      detalhes_json: {
        dose_quantidade: doseQuantidade,
        dose_unidade: doseUnidade,
        tipo_dosagem_id: selectedDosagem?.id,
        via_original: via,
        frequencia_tipo: frequenciaTipo,
        frequencia_valor: frequenciaValor,
        prioridade,
        orientacao_original: orientacao,
        infusao_volume_ml: infusaoVolume,
        infusao_horas: infusaoHoras,
        componentes_solucao: componentes,
        bomba_infusao: bombaInfusao,
        velocidade,
        velocidade_valor: velocidadeValor || undefined,
        velocidade_unidade: velocidadeUnidade || undefined,
        somente_hoje: somenteHoje,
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
      title="Detalhes da Solução"
      icon={<Icon icon="lucide:droplet" width={18} height={18} />}
      itemNome={itemNome}
      itemTipo="Solução"
    >
      {loadingDados ? (
        <VStack py={12} gap={3}>
          <Spinner size="md" color={{ base: 'brand.600', _dark: 'brand.400' }} />
          <Text
            fontFamily="mono"
            fontSize="11px"
            fontWeight="600"
            letterSpacing="0.08em"
            textTransform="uppercase"
            color="fg.muted"
          >
            Carregando dados...
          </Text>
        </VStack>
      ) : (
        <Stack gap={4}>
          {/* 01 / Dosagem e Via */}
          <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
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
                01 / Dosagem e Via de Administração
              </Text>

              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <Stack gap={1.5}>
                  <Text
                    as="span"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                  >
                    Dosagem{' '}
                    <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                      *
                    </Text>
                  </Text>
                  <Flex gap={2}>
                    <Input
                      aria-label="Quantidade da dosagem"
                      type="number"
                      step="any"
                      min="0"
                      required
                      autoFocus
                      value={doseQuantidade}
                      onChange={(e) => setDoseQuantidade(e.target.value)}
                      placeholder="Ex: 500"
                      maxW="40%"
                      minW={0}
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
                    {(() => {
                      const _col1 = createListCollection({
                        items: [
                          { value: '', label: 'Selecione...' },
                          ...tiposDosagem.map((tipo) => ({
                            value: String(tipo.nome),
                            label: String(tipo.nome),
                          })),
                        ],
                      });
                      return (
                        <Select.Root
                          collection={_col1}
                          value={[String(doseUnidade ?? '')]}
                          onValueChange={(details) => setDoseUnidade(details.value[0] ?? '')}
                          flex={1}
                          positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger
                              aria-label="Tipo da dosagem"
                              aria-required="true"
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
                                {_col1.items.map((item) => (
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
                  </Flex>
                </Stack>

                <chakra.label display="block">
                  <Stack gap={1.5}>
                    <Text
                      as="span"
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                    >
                      Via de Administração{' '}
                      <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        *
                      </Text>
                    </Text>
                    {(() => {
                      const _col2 = createListCollection({
                        items: [
                          { value: '', label: 'Selecione...' },
                          ...viasAdministracao.map((v) => ({
                            value: String(v.nome),
                            label: String(v.nome),
                          })),
                        ],
                      });
                      return (
                        <Select.Root
                          collection={_col2}
                          value={[String(via ?? '')]}
                          onValueChange={(details) => setVia(details.value[0] ?? '')}
                          positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger
                              aria-required="true"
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
                  </Stack>
                </chakra.label>
              </SimpleGrid>
            </Stack>
          </Box>

          {/* 02 / Frequência */}
          <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Stack gap={3.5}>
              <Flex
                flexWrap="wrap"
                align="center"
                justify="space-between"
                gap={2}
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
                  02 / Frequência de Infusão
                </Text>
                <Flex flexWrap="wrap" align="center" gap={1.5}>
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
                        onClick={() => {
                          setFrequenciaTipo(atalho.tipo);
                          setFrequenciaValor(atalho.valor);
                        }}
                        h="26px"
                        px={2.5}
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="11px"
                        fontWeight="700"
                        cursor="pointer"
                        bg={ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                        color={ativo ? 'white' : 'fg.secondary'}
                        borderColor={
                          ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'border.subtle'
                        }
                        _hover={
                          ativo
                            ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                            : { borderColor: 'border.strong', color: 'fg.primary' }
                        }
                      >
                        {atalho.label}
                      </Button>
                    );
                  })}
                </Flex>
              </Flex>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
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
                      ? { base: 'brand.300', _dark: 'brand.800' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'DE'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root
                    colorPalette="brand"
                    size="sm"
                    display="inline-flex"
                    value={frequenciaTipo === 'DE' ? String('on') : ''}
                    onValueChange={() => setFrequenciaTipo('DE')}
                    name="freq"
                  >
                    <RadioGroup.Item value={String('on')} cursor="pointer" as="span">
                      <RadioGroup.ItemHiddenInput />
                      <RadioGroup.ItemIndicator />
                    </RadioGroup.Item>
                  </RadioGroup.Root>
                  <Text as="span" fontSize="xs" fontWeight="600" color="fg.secondary">
                    De
                  </Text>
                  <Input
                    type="text"
                    size="xs"
                    h="30px"
                    disabled={frequenciaTipo !== 'DE'}
                    value={frequenciaTipo === 'DE' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="8"
                    w={16}
                    px={2}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="xs"
                    fontWeight="700"
                    textAlign="center"
                    color="fg.primary"
                  />
                  <Text as="span" fontSize="xs" fontWeight="600" color="fg.secondary">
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
                      ? { base: 'brand.300', _dark: 'brand.800' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'VEZES'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root
                    colorPalette="brand"
                    size="sm"
                    display="inline-flex"
                    value={frequenciaTipo === 'VEZES' ? String('on') : ''}
                    onValueChange={() => setFrequenciaTipo('VEZES')}
                    name="freq"
                  >
                    <RadioGroup.Item value={String('on')} cursor="pointer" as="span">
                      <RadioGroup.ItemHiddenInput />
                      <RadioGroup.ItemIndicator />
                    </RadioGroup.Item>
                  </RadioGroup.Root>
                  <Input
                    type="text"
                    size="xs"
                    h="30px"
                    disabled={frequenciaTipo !== 'VEZES'}
                    value={frequenciaTipo === 'VEZES' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="1"
                    w={16}
                    px={2}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="xs"
                    fontWeight="700"
                    textAlign="center"
                    color="fg.primary"
                  />
                  <Text as="span" fontSize="xs" fontWeight="600" color="fg.secondary">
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
                      ? { base: 'brand.300', _dark: 'brand.800' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'AS'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root
                    colorPalette="brand"
                    size="sm"
                    display="inline-flex"
                    value={frequenciaTipo === 'AS' ? String('on') : ''}
                    onValueChange={() => setFrequenciaTipo('AS')}
                    name="freq"
                  >
                    <RadioGroup.Item value={String('on')} cursor="pointer" as="span">
                      <RadioGroup.ItemHiddenInput />
                      <RadioGroup.ItemIndicator />
                    </RadioGroup.Item>
                  </RadioGroup.Root>
                  <Text as="span" fontSize="xs" fontWeight="600" color="fg.secondary">
                    Às
                  </Text>
                  <Input
                    type="text"
                    size="xs"
                    h="30px"
                    disabled={frequenciaTipo !== 'AS'}
                    value={frequenciaTipo === 'AS' ? frequenciaValor : ''}
                    onChange={(e) => setFrequenciaValor(e.target.value)}
                    placeholder="00, 08, 16"
                    w={28}
                    px={2}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="xs"
                    fontWeight="700"
                    color="fg.primary"
                  />
                  <Text as="span" fontSize="xs" fontWeight="600" color="fg.secondary">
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
                      ? { base: 'brand.300', _dark: 'brand.800' }
                      : 'border.subtle'
                  }
                  borderLeftColor={
                    frequenciaTipo === 'CONTINUA'
                      ? { base: 'brand.600', _dark: 'brand.400' }
                      : 'border.subtle'
                  }
                >
                  <RadioGroup.Root
                    colorPalette="brand"
                    size="sm"
                    display="inline-flex"
                    value={frequenciaTipo === 'CONTINUA' ? String('on') : ''}
                    onValueChange={() => setFrequenciaTipo('CONTINUA')}
                    name="freq"
                  >
                    <RadioGroup.Item value={String('on')} cursor="pointer" as="span">
                      <RadioGroup.ItemHiddenInput />
                      <RadioGroup.ItemIndicator />
                    </RadioGroup.Item>
                  </RadioGroup.Root>
                  <Text as="span" fontSize="xs" fontWeight="600" color="fg.secondary">
                    Contínua
                  </Text>
                </chakra.label>
              </SimpleGrid>
            </Stack>
          </Box>

          {/* 03 / Parâmetros de Infusão e Componentes */}
          <chakra.fieldset
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={4}>
              <Text
                as="legend"
                w="full"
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
                03 / Infusão e Componentes da Solução
              </Text>

              <Grid
                templateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }}
                gap={3.5}
                alignItems="end"
              >
                <GridItem colSpan={{ base: 2, md: 1 }} minW={0}>
                  <chakra.label display="block">
                    <Stack gap={1.5}>
                      <Text
                        as="span"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                        color="fg.muted"
                      >
                        Volume{' '}
                        <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                          *
                        </Text>
                      </Text>
                      <Flex align="center" gap={2}>
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          required
                          value={infusaoVolume}
                          onChange={(e) => setInfusaoVolume(e.target.value)}
                          placeholder="500"
                          minW={0}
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
                        <Text
                          as="span"
                          fontFamily="mono"
                          fontSize="11px"
                          fontWeight="700"
                          color="fg.muted"
                        >
                          mL
                        </Text>
                      </Flex>
                    </Stack>
                  </chakra.label>
                </GridItem>
                <GridItem minW={0}>
                  <chakra.label display="block">
                    <Stack gap={1.5}>
                      <Text
                        as="span"
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                        color="fg.muted"
                      >
                        Tempo{' '}
                        <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                          *
                        </Text>
                      </Text>
                      <Flex align="center" gap={2}>
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          required
                          value={infusaoHoras}
                          onChange={(e) => setInfusaoHoras(e.target.value)}
                          placeholder="8"
                          minW={0}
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
                        <Text
                          as="span"
                          fontFamily="mono"
                          fontSize="11px"
                          fontWeight="700"
                          color="fg.muted"
                        >
                          Horas
                        </Text>
                      </Flex>
                    </Stack>
                  </chakra.label>
                </GridItem>
                <GridItem minW={0}>
                  <chakra.label
                    display="inline-flex"
                    alignItems="center"
                    gap={2.5}
                    px={3}
                    py={2}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={
                      bombaInfusao ? { base: 'brand.300', _dark: 'brand.800' } : 'border.subtle'
                    }
                    bg={
                      bombaInfusao
                        ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                        : 'bg.surface'
                    }
                    fontSize="xs"
                    fontWeight="600"
                    color="fg.secondary"
                    cursor="pointer"
                    w="fit-content"
                    minH="38px"
                  >
                    <Checkbox.Root
                      colorPalette="brand"
                      size="sm"
                      as="span"
                      checked={Boolean(bombaInfusao)}
                      onCheckedChange={(details) => setBombaInfusao(Boolean(details.checked))}
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control cursor="pointer" />
                    </Checkbox.Root>
                    Em bomba de infusão
                  </chakra.label>
                </GridItem>
                <GridItem colStart={1} minW={0}>
                  <chakra.label display="flex" flexDirection="column" gap={1.5}>
                    <Text as="span" fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">Velocidade</Text>
                    <Input
                      aria-label="Velocidade de infusão"
                      type="number"
                      min="0"
                      step="any"
                      value={velocidadeValor}
                      onChange={(e) => setVelocidadeValor(e.target.value)}
                      h="38px"
                      rounded="sm"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      _focus={{ borderColor: 'border.strong' }}
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="sm"
                      color="fg.primary"
                    />
                  </chakra.label>
                </GridItem>
                <GridItem minW={0}>
                  <Stack gap={1.5}>
                    <Select.Root
                      collection={unidadesVelocidadeCollection}
                      value={velocidadeUnidade ? [velocidadeUnidade] : []}
                      onValueChange={(details) => setVelocidadeUnidade((details.value[0] ?? '') as UnidadeVelocidadeSoro | '')}
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                      gap={1.5}
                    >
                      <Select.Label fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color="fg.muted">
                        Unidade da velocidade
                      </Select.Label>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger
                          aria-label="Unidade da velocidade"
                          h="38px"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          _focus={{ borderColor: 'border.strong' }}
                          rounded="sm"
                          fontSize="sm"
                          color="fg.primary"
                          cursor="pointer"
                        >
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          {velocidadeUnidade && <Select.ClearTrigger aria-label="Limpar unidade da velocidade" />}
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
                          >
                            {unidadesVelocidadeCollection.items.map((item) => (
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
                                <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                  </Stack>
                </GridItem>
              </Grid>

              <Stack gap={3} borderTopWidth="1px" borderColor="border.subtle" pt={3.5}>
                <Flex flexWrap="wrap" align="center" justify="space-between" gap={2}>
                  <Text
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.12em"
                    textTransform="uppercase"
                    color="fg.secondary"
                  >
                    Componente de Solução
                  </Text>
                  <Button
                    type="button"
                    size="xs"
                    disabled={loadingSolucoes || erroSolucoes}
                    onClick={() =>
                      setComponentes([
                        ...componentes,
                        {
                          produto_id: 0,
                          nome: '',
                          dose_quantidade: '',
                          tipo_dosagem_id: 0,
                          dose_unidade: '',
                        },
                      ])
                    }
                    h="32px"
                    rounded="sm"
                    px={3}
                    fontSize="11px"
                    fontWeight="600"
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                    color="white"
                    cursor="pointer"
                    gap={1.5}
                  >
                    <Icon icon="lucide:plus" width={14} height={14} />
                    Adicionar medicamento/solução
                  </Button>
                </Flex>

                {erroSolucoes && (
                  <Box
                    role="alert"
                    p={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderLeftWidth="3px"
                    borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                    borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                    bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                    fontSize="xs"
                    fontWeight="600"
                  >
                    Não foi possível carregar as soluções cadastradas.
                  </Box>
                )}

                {componentes.map((componente, index) => {
                  const solucao = solucoes.find(
                    (item) => item.produto_id === componente.produto_id
                  );
                  const dosagensComp =
                    solucao?.dosagens?.filter(
                      (dose) => dose.tipo_dosagem?.ativo && Number(dose.fator_conversao) > 0
                    ) || [];
                  return (
                    <Grid
                      key={index}
                      templateColumns={{ base: '1fr', sm: '2fr 1fr 1.5fr auto' }}
                      alignItems="end"
                      gap={2.5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      p={3}
                    >
                      <chakra.label display="block">
                        <Stack gap={1}>
                          <Text
                            as="span"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            color="fg.muted"
                          >
                            Medicamento/solução{' '}
                            <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                              *
                            </Text>
                          </Text>
                          {(() => {
                            const _col3 = createListCollection({
                              items: [
                                { value: '', label: 'Selecione...' },
                                ...solucoes.map((item) => ({
                                  value: String(item.produto_id),
                                  label: String(item.nome || item.produto.nome),
                                })),
                              ],
                            });
                            return (
                              <Select.Root
                                collection={_col3}
                                value={[String((solucao?.produto_id || '') ?? '')]}
                                onValueChange={(details) => {
                                  const selecionada = solucoes.find(
                                    (item) => item.produto_id === Number(details.value[0] ?? '')
                                  );
                                  atualizarComponente(index, {
                                    produto_id: selecionada?.produto_id || 0,
                                    nome: selecionada?.nome || selecionada?.produto.nome || '',
                                    tipo_dosagem_id: 0,
                                    dose_unidade: '',
                                  });
                                }}
                                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                              >
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger
                                    aria-required="true"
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
                        </Stack>
                      </chakra.label>

                      <chakra.label display="block">
                        <Stack gap={1}>
                          <Text
                            as="span"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            color="fg.muted"
                          >
                            Dose{' '}
                            <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                              *
                            </Text>
                          </Text>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            required
                            value={componente.dose_quantidade}
                            onChange={(e) =>
                              atualizarComponente(index, { dose_quantidade: e.target.value })
                            }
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
                        </Stack>
                      </chakra.label>

                      <chakra.label display="block">
                        <Stack gap={1}>
                          <Text
                            as="span"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            color="fg.muted"
                          >
                            Tipo da dosagem{' '}
                            <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                              *
                            </Text>
                          </Text>
                          {(() => {
                            const _col4 = createListCollection({
                              items: [
                                {
                                  value: '',
                                  label: String(
                                    solucao && !dosagensComp.length
                                      ? 'Sem dosagens cadastradas'
                                      : 'Selecione...'
                                  ),
                                },
                                ...dosagensComp.map((dose) => ({
                                  value: String(dose.tipo_dosagem_id),
                                  label: String(dose.tipo_dosagem?.nome),
                                })),
                              ],
                            });
                            return (
                              <Select.Root
                                collection={_col4}
                                value={[
                                  String(
                                    dosagensComp.some(
                                      (dose) => dose.tipo_dosagem_id === componente.tipo_dosagem_id
                                    )
                                      ? componente.tipo_dosagem_id
                                      : ''
                                  ),
                                ]}
                                onValueChange={(details) => {
                                  const dosagem = dosagensComp.find(
                                    (item) => item.tipo_dosagem_id === Number(details.value[0] ?? '')
                                  );
                                  atualizarComponente(index, {
                                    tipo_dosagem_id: dosagem?.tipo_dosagem_id || 0,
                                    dose_unidade: dosagem?.tipo_dosagem?.nome || '',
                                  });
                                }}
                                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                              >
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger
                                    aria-required="true"
                                    h="38px"
                                    bg="bg.surface"
                                    borderColor="border.subtle"
                                    _focus={{ borderColor: 'border.strong' }}
                                    rounded="sm"
                                    fontSize="sm"
                                    color="fg.primary"
                                  >
                                    <Select.ValueText
                                      placeholder={String(
                                        solucao && !dosagensComp.length
                                          ? 'Sem dosagens cadastradas'
                                          : 'Selecione...'
                                      )}
                                      truncate
                                    />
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
                        </Stack>
                      </chakra.label>

                      <IconButton
                        type="button"
                        aria-label="Remover componente"
                        variant="ghost"
                        size="sm"
                        h="38px"
                        w="38px"
                        rounded="sm"
                        color="fg.muted"
                        cursor="pointer"
                        _hover={{
                          color: { base: 'rose.600', _dark: 'rose.400' },
                          bg: { base: 'rose.50', _dark: 'rose.950/50' },
                        }}
                        onClick={() => setComponentes(componentes.filter((_, i) => i !== index))}
                      >
                        <Icon icon="lucide:trash-2" width={16} height={16} />
                      </IconButton>
                    </Grid>
                  );
                })}
              </Stack>


            </Stack>
          </chakra.fieldset>

          {/* 04 / Prioridade */}
          <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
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
                04 / Prioridade
              </Text>

              <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={4} alignItems="start">
                <GridItem colSpan={{ base: 1, md: 12 }}>
                  <Stack gap={1.5}>
                    <chakra.label
                      display="block"
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                    >
                      Prioridade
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
                            onClick={() => setPrioridade(p)}
                            h="32px"
                            px={3}
                            rounded="sm"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            cursor="pointer"
                            bg={ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                            color={ativo ? 'white' : 'fg.secondary'}
                            borderColor={
                              ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'border.subtle'
                            }
                            _hover={
                              ativo
                                ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                                : { borderColor: 'border.strong', color: 'fg.primary' }
                            }
                          >
                            {p}
                          </Button>
                        );
                      })}
                      <Button
                        type="button"
                        size="xs"
                        variant={somenteHoje ? 'solid' : 'outline'}
                        onClick={() => setSomenteHoje(!somenteHoje)}
                        h="32px"
                        px={3}
                        rounded="sm"
                        fontFamily="mono"
                        fontSize="11px"
                        fontWeight="700"
                        cursor="pointer"
                        bg={
                          somenteHoje ? { base: 'amber.600', _dark: 'amber.500' } : 'bg.surface'
                        }
                        color={somenteHoje ? 'white' : 'fg.secondary'}
                        borderColor={
                          somenteHoje
                            ? { base: 'amber.600', _dark: 'amber.500' }
                            : 'border.subtle'
                        }
                        _hover={
                          somenteHoje
                            ? { bg: { base: 'amber.700', _dark: 'amber.400' } }
                            : { borderColor: 'border.strong', color: 'fg.primary' }
                        }
                      >
                        Somente Hoje
                      </Button>
                    </Flex>
                  </Stack>
                </GridItem>
              </Grid>

              <chakra.label display="block">
                <Stack gap={1.5}>
                  <Text
                    as="span"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                  >
                    Observações
                  </Text>
                  <Textarea
                    rows={2}
                    value={orientacao}
                    onChange={(e) => setOrientacao(e.target.value)}
                    placeholder="Digite orientações específicas sobre o preparo ou infusão..."
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontSize="sm"
                    color="fg.primary"
                    resize="none"
                  />
                </Stack>
              </chakra.label>
            </Stack>
          </Box>
        </Stack>
      )}
    </BaseItemFormModal>
  );
}
