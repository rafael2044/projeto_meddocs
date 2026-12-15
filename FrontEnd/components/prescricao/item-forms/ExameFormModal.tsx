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
  Checkbox,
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
        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
          <Icon icon="lucide:microscope" width={18} height={18} />
        </Box>
      }
      itemNome={itemNome}
      itemTipo={itemTipo}
    >
      {loadingDados ? (
        <VStack py={12} gap={3}>
          <Spinner size="md" color="brand.600" />
          <Text fontFamily="mono" fontSize="11px" fontWeight="600" letterSpacing="0.1em" textTransform="uppercase" color="fg.muted">
            Carregando dados...
          </Text>
        </VStack>
      ) : (
        <Stack gap={4}>
          {/* Bloco 1: Frequência, Quantidade e Horário de Coleta */}
          <Box
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={3.5}>
              <Flex align="center" justify="space-between" gap={2} flexWrap="wrap" pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                <Flex align="center" gap={2} fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color="fg.muted">
                  <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:clock" width={14} height={14} />
                  </Box>
                  <Text as="span">01 / Frequência e Coleta</Text>
                </Flex>
                {!frequenciaExameUnica && (
                  <Flex align="center" gap={1} flexWrap="wrap">
                    <Text as="span" fontFamily="mono" fontSize="10px" fontWeight="600" color="fg.muted" mr={1}>
                      ATALHOS:
                    </Text>
                    {FREQ_EXAME_PRESETS.map((val) => {
                      const isActive = frequenciaValor === val;
                      return (
                        <Button
                          key={val}
                          type="button"
                          size="2xs"
                          variant={isActive ? 'solid' : 'outline'}
                          colorPalette={isActive ? 'brand' : 'gray'}
                          onClick={() => setFrequenciaValor(val)}
                          px={2}
                          h="24px"
                          rounded="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="10px"
                          fontWeight="700"
                          bg={isActive ? 'brand.600' : 'bg.surface'}
                          color={isActive ? 'white' : 'fg.secondary'}
                          borderColor={isActive ? 'brand.600' : 'border.subtle'}
                          cursor="pointer"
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
                  <Stack gap={1.5}>
                    <Flex align="center" justify="space-between">
                      <Text as="span" fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                        Intervalo de Repetição
                      </Text>
                      <chakra.label
                        display="inline-flex"
                        alignItems="center"
                        gap={1.5}
                        fontSize="11px"
                        fontWeight="600"
                        color="fg.secondary"
                        cursor="pointer"
                      >
                        <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(frequenciaExameUnica)} onCheckedChange={(details) => setFrequenciaExameUnica(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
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
                        h="38px"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="13px"
                        fontWeight="600"
                        color="fg.primary"
                        pr={20}
                        _focus={{ borderColor: 'brand.600', outline: 'none' }}
                      />
                      {!frequenciaExameUnica && (
                        <Text
                          as="span"
                          position="absolute"
                          right={3}
                          top="50%"
                          transform="translateY(-50%)"
                          fontFamily="mono"
                          fontSize="10px"
                          fontWeight="700"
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
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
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
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    textAlign="center"
                    fontWeight="600"
                    color="fg.primary"
                    _focus={{ borderColor: 'brand.600', outline: 'none' }}
                  />
                </GridItem>

                <GridItem colSpan={{ base: 1, md: 3 }}>
                  <chakra.label
                    htmlFor="exame-hr-coleta"
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Horário de Coleta
                  </chakra.label>
                  <Input
                    id="exame-hr-coleta"
                    type="time"
                    value={hrColeta}
                    onChange={(e) => setHrColeta(e.target.value)}
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    color="fg.primary"
                    _focus={{ borderColor: 'brand.600', outline: 'none' }}
                  />
                </GridItem>
              </Grid>

              {/* Condições de realização */}
              <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2.5} pt={1}>
                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  px={3}
                  py={2.5}
                  rounded="sm"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  fontSize="12px"
                  fontWeight="600"
                  bg={realizaNoLeito ? { base: 'brand.50/80', _dark: 'brand.950/40' } : 'bg.surface'}
                  borderColor={
                    realizaNoLeito ? { base: 'brand.300', _dark: 'brand.700' } : 'border.subtle'
                  }
                  color={realizaNoLeito ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                  _hover={realizaNoLeito ? undefined : { borderColor: 'border.strong' }}
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(realizaNoLeito)} onCheckedChange={(details) => setRealizaNoLeito(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Realizar no Leito
                </chakra.label>

                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  px={3}
                  py={2.5}
                  rounded="sm"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  fontSize="12px"
                  fontWeight="600"
                  bg={urgencia ? { base: 'rose.50', _dark: 'rose.950/40' } : 'bg.surface'}
                  borderColor={
                    urgencia ? { base: 'rose.300', _dark: 'rose.700' } : 'border.subtle'
                  }
                  color={urgencia ? { base: 'rose.700', _dark: 'rose.300' } : 'fg.secondary'}
                  _hover={urgencia ? undefined : { borderColor: 'border.strong' }}
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(urgencia)} onCheckedChange={(details) => setUrgencia(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Caráter de Urgência
                </chakra.label>

                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  px={3}
                  py={2.5}
                  rounded="sm"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  fontSize="12px"
                  fontWeight="600"
                  bg={contraste ? { base: 'amber.50', _dark: 'amber.950/40' } : 'bg.surface'}
                  borderColor={
                    contraste ? { base: 'amber.300', _dark: 'amber.700' } : 'border.subtle'
                  }
                  color={contraste ? { base: 'amber.700', _dark: 'amber.300' } : 'fg.secondary'}
                  _hover={contraste ? undefined : { borderColor: 'border.strong' }}
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(contraste)} onCheckedChange={(details) => setContraste(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Com Contraste
                </chakra.label>
              </SimpleGrid>
            </Stack>
          </Box>

          {/* Bloco 2: Suspeita Diagnóstica (CID) */}
          <Box
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={3}>
              <Flex align="center" gap={2} fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color="fg.muted">
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                  <Icon icon="lucide:stethoscope" width={14} height={14} />
                </Box>
                <Text as="span">02 / Suspeita Diagnóstica (CID-10)</Text>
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
                  px={3}
                  py={2}
                  bg={{ base: 'brand.50/80', _dark: 'brand.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  rounded="sm"
                >
                  <Text fontSize="12px" fontWeight="600" color={{ base: 'brand.800', _dark: 'brand.200' }}>
                    <Text as="span" fontFamily="mono" fontWeight="700">{cidSelecionado.codigo}</Text> — {cidSelecionado.descricao}
                  </Text>
                  <IconButton
                    type="button"
                    size="xs"
                    w="28px"
                    h="28px"
                    variant="ghost"
                    colorPalette="rose"
                    onClick={() => setCidSelecionado(null)}
                    aria-label="Remover CID selecionado"
                    rounded="sm"
                    cursor="pointer"
                  >
                    <Icon icon="lucide:trash-2" width={14} height={14} />
                  </IconButton>
                </Flex>
              )}
            </Stack>
          </Box>

          {/* Bloco 3: Observação / Orientação */}
          <Box
            rounded="sm"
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
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color="fg.muted"
              >
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                  <Icon icon="lucide:file-text" width={14} height={14} />
                </Box>
                03 / Indicação Clínica e Orientações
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
                rounded="sm"
                fontSize="13px"
                color="fg.primary"
                resize="none"
                _focus={{ borderColor: 'brand.600', outline: 'none' }}
              />
            </Stack>
          </Box>
        </Stack>
      )}
    </BaseItemFormModal>
  );
}
