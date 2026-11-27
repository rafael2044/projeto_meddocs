'use client';

import { useState, useEffect } from 'react';
import { BuscadorAutocomplete } from '../../BuscadorAutocomplete';
import { cidService } from '@/services/cidService';
import { CID } from '@/types/assistencial/clinico';
import { BaseItemFormModal } from './BaseItemFormModal';
import { Icon } from '@iconify/react';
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
} from '@chakra-ui/react';

interface ExameFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  initialData?: any;
}

const FREQ_EXAME_PRESETS = ['6', '8', '12', '24'];

export function ExameFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  itemTipo,
  initialData,
}: ExameFormModalProps) {
  const [frequenciaExameUnica, setFrequenciaExameUnica] = useState(false);
  const [frequenciaValor, setFrequenciaValor] = useState('');
  const [quantidade, setQuantidade] = useState('1');
  const [hrColeta, setHrColeta] = useState('');
  const [realizaNoLeito, setRealizaNoLeito] = useState(false);
  const [urgencia, setUrgencia] = useState(false);
  const [contraste, setContraste] = useState(false);
  const [cids, setCids] = useState<CID[]>([]);
  const [cidSelecionado, setCidSelecionado] = useState<CID | null>(null);
  const [orientacao, setOrientacao] = useState('');
  const [loadingDados, setLoadingDados] = useState(false);

  useEffect(() => {
    const carregarCids = async () => {
      setLoadingDados(true);
      try {
        const response = await cidService.listar(0, 1000);
        setCids(response.dados || []);
      } catch (error) {
        console.error('Erro ao carregar CIDs:', error);
      } finally {
        setLoadingDados(false);
      }
    };
    if (isOpen) carregarCids();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && initialData) {
      const d = initialData.detalhes_json || {};
      setQuantidade(d.quantidade_exame || '1');
      setHrColeta(d.hr_coleta || '');
      setRealizaNoLeito(!!d.realiza_no_leito);
      setUrgencia(!!d.urgencia);
      setContraste(!!d.contraste);
      setCidSelecionado(d.cid_selecionado || null);
      setOrientacao(d.orientacao_original || initialData.observacoes || '');

      if (d.frequencia_original === 'ÚNICA') {
        setFrequenciaExameUnica(true);
      } else if (d.frequencia_original) {
        setFrequenciaExameUnica(false);
        setFrequenciaValor(d.frequencia_original.replace(' HORA(S)', ''));
      }
    } else if (isOpen) {
      setFrequenciaExameUnica(false);
      setFrequenciaValor('');
      setQuantidade('1');
      setHrColeta('');
      setRealizaNoLeito(false);
      setUrgencia(false);
      setContraste(false);
      setCidSelecionado(null);
      setOrientacao('');
    }
  }, [isOpen, initialData]);

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    const frequenciaFinal = frequenciaExameUnica ? 'ÚNICA' : `${frequenciaValor} HORA(S)`;

    const result = {
      item_nome: itemNome,
      item_tipo: itemTipo,
      detalhes_json: {
        quantidade_exame: quantidade,
        hr_coleta: hrColeta,
        realiza_no_leito: realizaNoLeito,
        urgencia,
        contraste,
        cid_selecionado: cidSelecionado,
        orientacao_original: orientacao,
        frequencia_original: frequenciaFinal,
      },
    };
    onConfirm(result);
    onClose();
  };

  return (
    <BaseItemFormModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirmar}
      title="Detalhes do Exame"
      icon={
        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
          <Icon icon="lucide:microscope" width={20} height={20} />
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
          {/* Bloco 1: Frequência, Quantidade e Horário de Coleta */}
          <Box
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={4}>
              <Flex align="center" justify="space-between" gap={2} flexWrap="wrap">
                <Flex align="center" gap={2} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Box color="sky.500" display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:clock" width={16} height={16} />
                  </Box>
                  <Text as="span">Frequência e Coleta</Text>
                </Flex>
                {!frequenciaExameUnica && (
                  <Flex align="center" gap={1} flexWrap="wrap">
                    <Text as="span" fontSize="11px" fontWeight="medium" color="fg.muted" mr={1}>
                      Atalhos:
                    </Text>
                    {FREQ_EXAME_PRESETS.map((val) => {
                      const isActive = frequenciaValor === val;
                      return (
                        <Button
                          key={val}
                          type="button"
                          size="2xs"
                          variant={isActive ? 'solid' : 'outline'}
                          colorPalette={isActive ? 'sky' : 'slate'}
                          onClick={() => setFrequenciaValor(val)}
                          px={2}
                          py={0.5}
                          rounded="md"
                          fontSize="11px"
                          fontWeight="semibold"
                          bg={isActive ? undefined : 'bg.surface'}
                        >
                          {val}/{val}h
                        </Button>
                      );
                    })}
                  </Flex>
                )}
              </Flex>

              <Grid templateColumns={{ base: '1fr', md: 'repeat(12, 1fr)' }} gap={3} alignItems="end">
                <GridItem colSpan={{ base: 1, md: 6 }}>
                  <Stack gap={2}>
                    <Flex align="center" justify="space-between">
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Intervalo de Repetição
                      </Text>
                      <chakra.label
                        display="inline-flex"
                        alignItems="center"
                        gap={1.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        cursor="pointer"
                      >
                        <chakra.input
                          type="checkbox"
                          checked={frequenciaExameUnica}
                          onChange={(e) => setFrequenciaExameUnica(e.target.checked)}
                          w={4}
                          h={4}
                          cursor="pointer"
                          accentColor="var(--chakra-colors-sky-600)"
                        />
                        Solicitação Única
                      </chakra.label>
                    </Flex>
                    <Box position="relative">
                      <Input
                        type="text"
                        placeholder={frequenciaExameUnica ? 'Solicitação única' : 'Ex: 12'}
                        disabled={frequenciaExameUnica}
                        value={frequenciaExameUnica ? '' : frequenciaValor}
                        onChange={(e) => setFrequenciaValor(e.target.value)}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="xl"
                        fontSize="sm"
                        fontWeight="medium"
                        color="fg.primary"
                        pr={20}
                      />
                      {!frequenciaExameUnica && (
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
                          HORA(S)
                        </Text>
                      )}
                    </Box>
                  </Stack>
                </GridItem>

                <GridItem colSpan={{ base: 1, md: 3 }}>
                  <chakra.label
                    htmlFor="exame-qtd"
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Quantidade
                  </chakra.label>
                  <Input
                    id="exame-qtd"
                    type="number"
                    min="1"
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    textAlign="center"
                    fontWeight="semibold"
                    color="fg.primary"
                  />
                </GridItem>

                <GridItem colSpan={{ base: 1, md: 3 }}>
                  <chakra.label
                    htmlFor="exame-hr-coleta"
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Horário de Coleta
                  </chakra.label>
                  <Input
                    id="exame-hr-coleta"
                    type="time"
                    value={hrColeta}
                    onChange={(e) => setHrColeta(e.target.value)}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                </GridItem>
              </Grid>

              {/* Condições de realização */}
              <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2.5} pt={1}>
                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  px={3.5}
                  py={2.5}
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={realizaNoLeito ? { base: 'sky.50', _dark: 'sky.950' } : 'bg.surface'}
                  borderColor={
                    realizaNoLeito ? { base: 'sky.300', _dark: 'sky.800' } : 'border.subtle'
                  }
                  color={realizaNoLeito ? { base: 'sky.700', _dark: 'sky.300' } : 'fg.secondary'}
                  _hover={realizaNoLeito ? undefined : { borderColor: 'border.strong' }}
                >
                  <chakra.input
                    type="checkbox"
                    checked={realizaNoLeito}
                    onChange={(e) => setRealizaNoLeito(e.target.checked)}
                    w={4}
                    h={4}
                    cursor="pointer"
                    accentColor="var(--chakra-colors-sky-600)"
                  />
                  Realizar no Leito
                </chakra.label>

                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  px={3.5}
                  py={2.5}
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={urgencia ? { base: 'rose.50', _dark: 'rose.950' } : 'bg.surface'}
                  borderColor={
                    urgencia ? { base: 'rose.300', _dark: 'rose.800' } : 'border.subtle'
                  }
                  color={urgencia ? { base: 'rose.700', _dark: 'rose.300' } : 'fg.secondary'}
                  _hover={urgencia ? undefined : { borderColor: 'border.strong' }}
                >
                  <chakra.input
                    type="checkbox"
                    checked={urgencia}
                    onChange={(e) => setUrgencia(e.target.checked)}
                    w={4}
                    h={4}
                    cursor="pointer"
                    accentColor="var(--chakra-colors-rose-600)"
                  />
                  Caráter de Urgência
                </chakra.label>

                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  px={3.5}
                  py={2.5}
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={contraste ? { base: 'amber.50', _dark: 'amber.950' } : 'bg.surface'}
                  borderColor={
                    contraste ? { base: 'amber.300', _dark: 'amber.800' } : 'border.subtle'
                  }
                  color={contraste ? { base: 'amber.700', _dark: 'amber.300' } : 'fg.secondary'}
                  _hover={contraste ? undefined : { borderColor: 'border.strong' }}
                >
                  <chakra.input
                    type="checkbox"
                    checked={contraste}
                    onChange={(e) => setContraste(e.target.checked)}
                    w={4}
                    h={4}
                    cursor="pointer"
                    accentColor="var(--chakra-colors-amber-600)"
                  />
                  Com Contraste
                </chakra.label>
              </SimpleGrid>
            </Stack>
          </Box>

          {/* Bloco 2: Suspeita Diagnóstica (CID) */}
          <Box
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={3}>
              <Flex align="center" gap={2} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                <Box color="sky.500" display="inline-flex" flexShrink={0}>
                  <Icon icon="lucide:stethoscope" width={16} height={16} />
                </Box>
                <Text as="span">Suspeita Diagnóstica (CID-10)</Text>
              </Flex>
              <BuscadorAutocomplete
                items={cids}
                placeholder="Busque pelo código ou nome do CID..."
                onSelect={(id) => {
                  const cid = cids.find((c) => c.id.toString() === id);
                  if (cid) setCidSelecionado(cid);
                }}
                renderItem={(item) => `${item.codigo} - ${item.descricao}`}
              />
              {cidSelecionado && (
                <Flex
                  align="center"
                  justify="space-between"
                  gap={3}
                  px={3.5}
                  py={2.5}
                  bg={{ base: 'sky.50', _dark: 'sky.950' }}
                  borderWidth="1px"
                  borderColor={{ base: 'sky.200', _dark: 'sky.800' }}
                  rounded="xl"
                >
                  <Text fontSize="xs" fontWeight="semibold" color={{ base: 'sky.800', _dark: 'sky.300' }}>
                    {cidSelecionado.codigo} — {cidSelecionado.descricao}
                  </Text>
                  <IconButton
                    type="button"
                    size="xs"
                    variant="ghost"
                    colorPalette="rose"
                    onClick={() => setCidSelecionado(null)}
                    aria-label="Remover CID selecionado"
                    rounded="lg"
                  >
                    <Icon icon="lucide:trash-2" width={16} height={16} />
                  </IconButton>
                </Flex>
              )}
            </Stack>
          </Box>

          {/* Bloco 3: Observação / Orientação */}
          <Box
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={2}>
              <chakra.label
                htmlFor="exame-orientacao"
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
                Indicação Clínica e Orientações
              </chakra.label>
              <Textarea
                id="exame-orientacao"
                rows={3}
                placeholder="Informe hipótese clínica, preparo especial ou observações para o laboratório/imagem..."
                value={orientacao}
                onChange={(e) => setOrientacao(e.target.value)}
                px={3.5}
                py={2.5}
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
