'use client';

import { useState, useEffect } from 'react';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { TipoDosagem, ViaAdministracao } from '@/types/estoque/medicamento';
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
} from '@chakra-ui/react';

interface DietaEnteralFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  dosagens?: any[];
  unidadeDispensacao?: string;
  initialData?: any;
  is_antimicrobiano?: boolean;
  is_psicotropico?: boolean;
}

const ATALHOS_FREQUENCIA = [
  { label: '3/3h', tipo: 'DE', valor: '3' },
  { label: '4/4h', tipo: 'DE', valor: '4' },
  { label: '6/6h', tipo: 'DE', valor: '6' },
  { label: '4x/dia', tipo: 'VEZES', valor: '4' },
  { label: '6x/dia', tipo: 'VEZES', valor: '6' },
  { label: 'Contínua', tipo: 'CONTINUA', valor: '' },
];

export function DietaEnteralFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  itemTipo,
  dosagens,
  unidadeDispensacao,
  initialData,
  is_antimicrobiano,
  is_psicotropico,
}: DietaEnteralFormModalProps) {
  const [doseQuantidade, setDoseQuantidade] = useState('');
  const [doseUnidade, setDoseUnidade] = useState('');
  const [via, setVia] = useState('');
  const [frequenciaTipo, setFrequenciaTipo] = useState('DE');
  const [frequenciaValor, setFrequenciaValor] = useState('');
  const [horarioInicio, setHorarioInicio] = useState('');
  const [prioridade, setPrioridade] = useState('Nenhuma');
  const [orientacao, setOrientacao] = useState('');
  const [loadingDados, setLoadingDados] = useState(true);

  const [tiposDosagem, setTiposDosagem] = useState<TipoDosagem[]>([]);
  const [viasAdministracao, setViasAdministracao] = useState<ViaAdministracao[]>([]);

  useEffect(() => {
    const carregarDados = async () => {
      setLoadingDados(true);
      try {
        const [viaResponse, tiposDosagemResponse] = await Promise.all([
          viaAdministracaoService.listar(0, 1000),
          tipoDosagemService.listar(0, 1000, undefined, true),
        ]);

        setViasAdministracao((viaResponse.dados || []).filter((v: ViaAdministracao) => v.ativo));

        if (dosagens && dosagens.length > 0) {
          const dosagensDoProduto = dosagens
            .map((d: any) => d.tipo_dosagem)
            .filter((td: TipoDosagem) => td && td.ativo);
          setTiposDosagem(dosagensDoProduto);
        } else {
          setTiposDosagem(tiposDosagemResponse.dados || []);
        }
      } catch (error) {
        console.error('Erro ao carregar dados de dieta enteral:', error);
      } finally {
        setLoadingDados(false);
      }
    };
    if (isOpen) carregarDados();
  }, [isOpen, dosagens]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const detalhes = initialData.detalhes_json || {};
        setDoseQuantidade(
          detalhes.dose_quantidade ||
            detalhes.doseQuantidade ||
            initialData.dose_quantidade ||
            initialData.doseQuantidade ||
            ''
        );
        setDoseUnidade(
          detalhes.dose_unidade ||
            detalhes.doseUnidade ||
            initialData.dose_unidade ||
            initialData.doseUnidade ||
            ''
        );
        setVia(detalhes.via_original || initialData.via_original || '');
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
        setOrientacao(detalhes.orientacao_original || initialData.orientacao_original || '');
      } else {
        setDoseQuantidade('');
        setDoseUnidade('ML');
        setVia('SNE');
        setFrequenciaTipo('DE');
        setFrequenciaValor('');
        setHorarioInicio('');
        setPrioridade('Nenhuma');
        setOrientacao('');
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

    const selectedDosagem = tiposDosagem.find((t) => t.nome === doseUnidade);

    onConfirm({
      item_nome: itemNome,
      item_tipo: itemTipo,
      horario_inicio: horarioInicio,
      detalhes_json: {
        dose_quantidade: doseQuantidade,
        dose_unidade: unidadeDispensacao || doseUnidade,
        tipo_dosagem_id: unidadeDispensacao ? undefined : selectedDosagem?.id,
        via_original: via,
        frequencia_tipo: frequenciaTipo,
        frequencia_valor: frequenciaValor,
        horario_inicio: horarioInicio,
        prioridade,
        orientacao_original: orientacao,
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
      title="Detalhes da Dieta Enteral"
      icon={<Icon icon="lucide:utensils" width={20} height={20} />}
      itemNome={itemNome}
      itemTipo={itemTipo}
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
          {/* 1. Volume/Dosagem e Via */}
          <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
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
                    placeholder="Ex: 200"
                    w="40%"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                  {unidadeDispensacao ? (
                    <Input
                      aria-label="Unidade de dispensação"
                      value={unidadeDispensacao}
                      readOnly
                      flex={1}
                      minW={0}
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.muted"
                      fontSize="sm"
                      fontWeight="semibold"
                      color="fg.secondary"
                    />
                  ) : (
                    (() => {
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
                    })()
                  )}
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
                  Frequência de Administração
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
                    placeholder="3"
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
                    placeholder="4"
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
                    placeholder="08, 12, 16"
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

          {/* 3. Horário, Prioridade e Observações */}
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
                  Observações / Orientações
                </chakra.label>
                <Textarea
                  rows={2}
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
              </Box>
            </Stack>
          </Box>
        </Stack>
      )}
    </BaseItemFormModal>
  );
}
