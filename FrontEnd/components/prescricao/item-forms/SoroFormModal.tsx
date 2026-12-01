'use client';

import { useState, useEffect } from 'react';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import { Medicamento, TipoDosagem, ViaAdministracao } from '@/types/estoque/medicamento';
import { medicamentoService } from '@/services/medicamentoService';
import { ComponenteSolucao } from '@/types/internacao/prescricao';
import { BaseItemFormModal } from './BaseItemFormModal';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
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
  const [horarioInicio, setHorarioInicio] = useState('');
  const [prioridade, setPrioridade] = useState('Nenhuma');
  const [orientacao, setOrientacao] = useState('');
  const [loadingDados, setLoadingDados] = useState(true);

  const [infusaoHoras, setInfusaoHoras] = useState('');
  const [componentes, setComponentes] = useState<ComponenteSolucao[]>([]);
  const [solucoes, setSolucoes] = useState<Medicamento[]>([]);
  const [loadingSolucoes, setLoadingSolucoes] = useState(false);
  const [erroSolucoes, setErroSolucoes] = useState(false);
  const velocidade =
    Number(infusaoVolume) > 0 && Number(infusaoHoras) > 0
      ? `${(Number(infusaoVolume) / Number(infusaoHoras)).toLocaleString('pt-BR', {
          maximumFractionDigits: 6,
        })} mL/h`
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
        setHorarioInicio(
          detalhes.horario_inicio ||
            detalhes.horarioInicio ||
            initialData.horario_inicio ||
            initialData.horarioInicio ||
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
        setHorarioInicio('');
        setPrioridade('Nenhuma');
        setOrientacao('');
        setInfusaoHoras('');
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

    let frequenciaFinal = '';
    if (frequenciaTipo === 'DE') frequenciaFinal = `DE ${frequenciaValor} EM ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'VEZES') frequenciaFinal = `${frequenciaValor} VEZES AO DIA`;
    else if (frequenciaTipo === 'AS') frequenciaFinal = `ÀS ${frequenciaValor} HORAS`;
    else if (frequenciaTipo === 'CONTINUA') frequenciaFinal = 'CONTÍNUA';

    const selectedDosagem = tiposDosagem.find((t) => t.nome === doseUnidade);

    onConfirm({
      item_nome: itemNome,
      item_tipo: itemTipo,
      horario_inicio: horarioInicio,
      detalhes_json: {
        dose_quantidade: doseQuantidade,
        dose_unidade: doseUnidade,
        tipo_dosagem_id: selectedDosagem?.id,
        via_original: via,
        frequencia_tipo: frequenciaTipo,
        frequencia_valor: frequenciaValor,
        horario_inicio: horarioInicio,
        prioridade,
        orientacao_original: orientacao,
        infusao_volume_ml: infusaoVolume,
        infusao_horas: infusaoHoras,
        componentes_solucao: componentes,
        bomba_infusao: bombaInfusao,
        velocidade,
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
      icon={<Icon icon="lucide:droplet" width={20} height={20} />}
      itemNome={itemNome}
      itemTipo="Solução"
    >
      {loadingDados ? (
        <VStack py={12} gap={3}>
          <Spinner size="md" color="blue.600" />
          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
            Carregando dados...
          </Text>
        </VStack>
      ) : (
        <Stack gap={5}>
          {/* 1. Dosagem e Via */}
          <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
              <Stack gap={1.5}>
                <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Dosagem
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
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...tiposDosagem.map((tipo) => ({ value: String(tipo.nome), label: String(tipo.nome) }))] });
                    return (
                      <Select.Root collection={_col1} value={[String((doseUnidade) ?? '')]} onValueChange={(details) => setDoseUnidade((details.value[0] ?? ''))} flex={1} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-label="Tipo da dosagem" aria-required="true" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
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
              </Stack>

              <chakra.label display="block">
                <Stack gap={1.5}>
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Via de Administração
                  </Text>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...viasAdministracao.map((v) => ({ value: String(v.nome), label: String(v.nome) }))] });
                    return (
                      <Select.Root collection={_col2} value={[String((via) ?? '')]} onValueChange={(details) => setVia((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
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
                </Stack>
              </chakra.label>
            </SimpleGrid>
          </Box>

          {/* 2. Frequência */}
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
                <Text as="span" fontSize="xs" fontWeight="bold" color="fg.primary">
                  Frequência de Infusão
                </Text>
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
                    hora(s)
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
                    placeholder="00, 08, 16"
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

          {/* 3. Parâmetros de Infusão e Componentes */}
          <chakra.fieldset
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={5}
          >
            <chakra.legend px={2} fontSize="xs" fontWeight="bold" color="fg.primary">
              Infusão
            </chakra.legend>

            <Stack gap={4}>
              <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3.5}>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Stack gap={1.5}>
                    <Text as="span">Volume</Text>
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
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="xl"
                        fontSize="sm"
                        color="fg.primary"
                      />
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.muted">
                        mL
                      </Text>
                    </Flex>
                  </Stack>
                </chakra.label>

                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Stack gap={1.5}>
                    <Text as="span">Tempo</Text>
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
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="xl"
                        fontSize="sm"
                        color="fg.primary"
                      />
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Horas
                      </Text>
                    </Flex>
                  </Stack>
                </chakra.label>

                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Stack gap={1.5}>
                    <Text as="span">Velocidade de infusão</Text>
                    <Input
                      readOnly
                      value={velocidade}
                      placeholder="Calculada automaticamente"
                      minW={0}
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.muted"
                      fontSize="sm"
                      fontWeight="semibold"
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    />
                  </Stack>
                </chakra.label>
              </SimpleGrid>

              <chakra.label
                display="inline-flex"
                alignItems="center"
                gap={2}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                cursor="pointer"
              >
                <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(bombaInfusao)} onCheckedChange={(details) => setBombaInfusao(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                Em bomba de infusão
              </chakra.label>

              <Stack gap={3} borderTopWidth="1px" borderColor="border.subtle" pt={4}>
                <Flex flexWrap="wrap" align="center" justify="space-between" gap={2}>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    Componente de Solução
                  </Heading>
                  <Button
                    type="button"
                    size="xs"
                    colorPalette="blue"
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
                    rounded="xl"
                    px={3}
                    py={2}
                    fontSize="xs"
                    fontWeight="semibold"
                    gap={1.5}
                  >
                    <Icon icon="lucide:plus" width={14} height={14} />
                    Adicionar medicamento/solução
                  </Button>
                </Flex>

                {erroSolucoes && (
                  <Text role="alert" fontSize="xs" fontWeight="medium" color="rose.600">
                    Não foi possível carregar as soluções cadastradas.
                  </Text>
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
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      p={3.5}
                    >
                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                      >
                        <Stack gap={1}>
                          <Text as="span">Medicamento/solução</Text>
                          {(() => {
                            const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...solucoes.map((item) => ({ value: String(item.produto_id), label: String(item.nome || item.produto.nome) }))] });
                            return (
                              <Select.Root collection={_col3} value={[String((solucao?.produto_id || '') ?? '')]} onValueChange={(details) => {
                                const selecionada = solucoes.find(
                                  (item) => item.produto_id === Number((details.value[0] ?? ''))
                                );
                                atualizarComponente(index, {
                                  produto_id: selecionada?.produto_id || 0,
                                  nome: selecionada?.nome || selecionada?.produto.nome || '',
                                  tipo_dosagem_id: 0,
                                  dose_unidade: '',
                                });
                              }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
                                    <Select.ValueText placeholder="Selecione..." truncate />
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
                        </Stack>
                      </chakra.label>

                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                      >
                        <Stack gap={1}>
                          <Text as="span">Dose</Text>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            required
                            value={componente.dose_quantidade}
                            onChange={(e) =>
                              atualizarComponente(index, { dose_quantidade: e.target.value })
                            }
                            bg="bg.surface"
                            borderColor="border.subtle"
                            rounded="xl"
                            fontSize="sm"
                            color="fg.primary"
                          />
                        </Stack>
                      </chakra.label>

                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                      >
                        <Stack gap={1}>
                          <Text as="span">Tipo da dosagem</Text>
                          {(() => {
                            const _col4 = createListCollection({ items: [{ value: '', label: String(solucao && !dosagensComp.length
                                  ? 'Sem dosagens cadastradas'
                                  : 'Selecione...') }, ...dosagensComp.map((dose) => ({ value: String(dose.tipo_dosagem_id), label: String(dose.tipo_dosagem?.nome) }))] });
                            return (
                              <Select.Root collection={_col4} value={[String(dosagensComp.some((dose) => dose.tipo_dosagem_id === componente.tipo_dosagem_id) ? componente.tipo_dosagem_id : '')]} onValueChange={(details) => {
                                const dosagem = dosagensComp.find(
                                  (item) => item.tipo_dosagem_id === Number((details.value[0] ?? ''))
                                );
                                atualizarComponente(index, {
                                  tipo_dosagem_id: dosagem?.tipo_dosagem_id || 0,
                                  dose_unidade: dosagem?.tipo_dosagem?.nome || '',
                                });
                              }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
                                    <Select.ValueText placeholder={String(solucao && !dosagensComp.length
                                  ? 'Sem dosagens cadastradas'
                                  : 'Selecione...')} truncate />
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
                        </Stack>
                      </chakra.label>

                      <IconButton
                        type="button"
                        aria-label="Remover componente"
                        variant="ghost"
                        size="sm"
                        rounded="xl"
                        color="fg.muted"
                        _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950' } }}
                        onClick={() => setComponentes(componentes.filter((_, i) => i !== index))}
                      >
                        <Icon icon="lucide:trash-2" width={16} height={16} />
                      </IconButton>
                    </Grid>
                  );
                })}
              </Stack>

              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                <Stack gap={1.5}>
                  <Text as="span">Observações</Text>
                  <Textarea
                    rows={2}
                    value={orientacao}
                    onChange={(e) => setOrientacao(e.target.value)}
                    placeholder="Digite orientações específicas sobre o preparo ou infusão..."
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                    resize="none"
                  />
                </Stack>
              </chakra.label>
            </Stack>
          </chakra.fieldset>

          {/* 4. Horário de Início e Prioridade */}
          <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={4} alignItems="start">
              <GridItem colSpan={{ base: 1, md: 4 }}>
                <Stack gap={1.5}>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                  >
                    Horário de Início
                  </chakra.label>
                  <Input
                    type="time"
                    value={horarioInicio}
                    onChange={(e) => setHorarioInicio(e.target.value)}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                </Stack>
              </GridItem>

              <GridItem colSpan={{ base: 1, md: 8 }}>
                <Stack gap={1.5}>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                  >
                    Observações / Prioridade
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
                    <Button
                      type="button"
                      size="xs"
                      variant={somenteHoje ? 'solid' : 'outline'}
                      colorPalette={somenteHoje ? 'amber' : 'slate'}
                      onClick={() => setSomenteHoje(!somenteHoje)}
                      px={3}
                      py={2}
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={somenteHoje ? undefined : 'bg.surface'}
                    >
                      Somente Hoje
                    </Button>
                  </Flex>
                </Stack>
              </GridItem>
            </Grid>
          </Box>
        </Stack>
      )}
    </BaseItemFormModal>
  );
}
