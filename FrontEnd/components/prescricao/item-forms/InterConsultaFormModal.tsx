'use client';

import { useState, useEffect } from 'react';
import { interConsultaService } from '@/services/interConsultaService';
import type { InterConsultaCreate } from '@/types/internacao/interConsulta';
import { getApiErrorMessage } from '@/utils/apiError';
import { BaseItemFormModal } from './BaseItemFormModal';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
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

interface InterConsultaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (dados: InterConsultaCreate) => Promise<void>;
  pacienteNome?: string;
}

export function InterConsultaFormModal({
  isOpen,
  onClose,
  onConfirm,
  pacienteNome,
}: InterConsultaFormModalProps) {
  const [acompanhamentoEspecializado, setAcompanhamentoEspecializado] = useState(false);
  const [tipoInterconsulta, setTipoInterconsulta] = useState<'EMERGENCIA' | 'ELETIVA'>('ELETIVA');
  const [orientacao, setOrientacao] = useState('');
  const [especialidades, setEspecialidades] = useState<{ id: number; nome: string }[]>();
  const [especialidadeId, setEspecialidadeId] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    void interConsultaService
      .especialidadesAtivas(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setEspecialidades(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setErro(getApiErrorMessage(error, 'Não foi possível carregar as especialidades.'));
      });
    return () => controller.abort();
  }, [isOpen, tentativa]);

  const handleConfirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    if (!especialidadeId || !orientacao.trim()) {
      setErro('Selecione a especialidade e informe o resumo clínico e o motivo da interconsulta.');
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      await onConfirm({
        especialidade_id: Number(especialidadeId),
        acompanhamento_especializado: acompanhamentoEspecializado,
        tipo_interconsulta: tipoInterconsulta,
        orientacao_original: orientacao.trim(),
      });
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível solicitar a interconsulta.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <BaseItemFormModal
      isOpen={isOpen}
      onClose={() => {
        if (!salvando) onClose();
      }}
      onConfirm={handleConfirmar}
      title="Solicitar interconsulta"
      icon={
        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
          <Icon icon="lucide:users" width={18} height={18} />
        </Box>
      }
      itemNome={pacienteNome || 'Paciente internado'}
      itemTipo="Interconsulta"
      hideFooter
    >
      <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
        <Stack gap={4}>
          {erro && (
            <Box
              role="alert"
              p={3}
              rounded="sm"
              bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
              fontSize="12px"
              fontWeight="600"
            >
              {erro}
            </Box>
          )}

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
              Especialidade <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
            </chakra.label>
            {(() => {
              const _col1 = createListCollection({ items: [{ value: '', label: String(especialidades ? 'Selecione' : 'Carregando especialidades…') }, ...(especialidades ?? []).map((item) => ({ value: String(item.id), label: String(item.nome) }))] });
              return (
                <Select.Root collection={_col1} value={[String((especialidadeId) ?? '')]} onValueChange={(details) => setEspecialidadeId((details.value[0] ?? ''))} disabled={!especialidades?.length} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-required="true" h="38px" bg="bg.surface" borderColor="border.subtle" rounded="sm" fontSize="13px" color="fg.primary">
                      <Select.ValueText placeholder={String(especialidades ? 'Selecione' : 'Carregando especialidades…')} truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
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
          </Box>

          {!especialidades && erro && (
            <Box>
              <Button
                type="button"
                variant="plain"
                size="sm"
                textDecoration="underline"
                fontSize="12px"
                p={0}
                h="auto"
                cursor="pointer"
                onClick={() => {
                  setErro('');
                  setTentativa((valor) => valor + 1);
                }}
              >
                Tentar novamente
              </Button>
            </Box>
          )}

          {especialidades?.length === 0 && (
            <Text fontSize="12px" color="fg.muted">
              Nenhuma especialidade ativa cadastrada.
            </Text>
          )}

          {/* Bloco 1: Prioridade e Modalidade */}
          <Box
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={3.5}>
              <Stack gap={2}>
                <Flex align="center" gap={2} fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color="fg.muted">
                  <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:calendar-clock" width={14} height={14} />
                  </Box>
                  <Text as="span">01 / Caráter da Solicitação</Text>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
                  <chakra.button
                    type="button"
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    px={3.5}
                    py={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderLeftWidth={tipoInterconsulta === 'ELETIVA' ? '3px' : '1px'}
                    textAlign="left"
                    cursor="pointer"
                    transition="all 0.15s"
                    onClick={() => setTipoInterconsulta('ELETIVA')}
                    bg={
                      tipoInterconsulta === 'ELETIVA'
                        ? { base: 'brand.50/80', _dark: 'brand.950/40' }
                        : 'bg.surface'
                    }
                    borderColor={
                      tipoInterconsulta === 'ELETIVA'
                        ? { base: 'brand.300', _dark: 'brand.700' }
                        : 'border.subtle'
                    }
                    borderLeftColor={
                      tipoInterconsulta === 'ELETIVA'
                        ? { base: 'brand.600', _dark: 'brand.400' }
                        : 'border.subtle'
                    }
                    color={
                      tipoInterconsulta === 'ELETIVA'
                        ? { base: 'brand.800', _dark: 'brand.200' }
                        : 'fg.secondary'
                    }
                    _hover={
                      tipoInterconsulta === 'ELETIVA' ? undefined : { borderColor: 'border.strong' }
                    }
                  >
                    <Box>
                      <Text fontSize="12px" fontWeight="700">
                        Eletiva / Rotina
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Avaliação programada da especialidade
                      </Text>
                    </Box>
                    <Flex
                      w={4}
                      h={4}
                      rounded="full"
                      borderWidth="1px"
                      align="center"
                      justify="center"
                      flexShrink={0}
                      borderColor={
                        tipoInterconsulta === 'ELETIVA' ? 'brand.600' : 'border.strong'
                      }
                      bg={tipoInterconsulta === 'ELETIVA' ? 'brand.600' : 'transparent'}
                    >
                      {tipoInterconsulta === 'ELETIVA' && (
                        <Box w={1.5} h={1.5} rounded="full" bg="white" />
                      )}
                    </Flex>
                  </chakra.button>

                  <chakra.button
                    type="button"
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    px={3.5}
                    py={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderLeftWidth={tipoInterconsulta === 'EMERGENCIA' ? '3px' : '1px'}
                    textAlign="left"
                    cursor="pointer"
                    transition="all 0.15s"
                    onClick={() => setTipoInterconsulta('EMERGENCIA')}
                    bg={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? { base: 'rose.50', _dark: 'rose.950/40' }
                        : 'bg.surface'
                    }
                    borderColor={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? { base: 'rose.300', _dark: 'rose.700' }
                        : 'border.subtle'
                    }
                    borderLeftColor={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? { base: 'rose.600', _dark: 'rose.400' }
                        : 'border.subtle'
                    }
                    color={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? { base: 'rose.800', _dark: 'rose.200' }
                        : 'fg.secondary'
                    }
                    _hover={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? undefined
                        : { borderColor: 'border.strong' }
                    }
                  >
                    <Box>
                      <Flex align="center" gap={1.5} fontSize="12px" fontWeight="700">
                        <Box color={{ base: 'rose.600', _dark: 'rose.400' }} display="inline-flex" flexShrink={0}>
                          <Icon icon="lucide:alert-circle" width={14} height={14} />
                        </Box>
                        <Text as="span">Emergência / Urgência</Text>
                      </Flex>
                      <Text fontSize="11px" color="fg.muted">
                        Prioridade imediata de parecer
                      </Text>
                    </Box>
                    <Flex
                      w={4}
                      h={4}
                      rounded="full"
                      borderWidth="1px"
                      align="center"
                      justify="center"
                      flexShrink={0}
                      borderColor={
                        tipoInterconsulta === 'EMERGENCIA' ? 'rose.600' : 'border.strong'
                      }
                      bg={tipoInterconsulta === 'EMERGENCIA' ? 'rose.600' : 'transparent'}
                    >
                      {tipoInterconsulta === 'EMERGENCIA' && (
                        <Box w={1.5} h={1.5} rounded="full" bg="white" />
                      )}
                    </Flex>
                  </chakra.button>
                </SimpleGrid>
              </Stack>

              <Box pt={1}>
                <chakra.label
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  px={3.5}
                  py={3}
                  rounded="sm"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    acompanhamentoEspecializado
                      ? { base: 'brand.50/80', _dark: 'brand.950/40' }
                      : 'bg.surface'
                  }
                  borderColor={
                    acompanhamentoEspecializado
                      ? { base: 'brand.300', _dark: 'brand.700' }
                      : 'border.subtle'
                  }
                  color={
                    acompanhamentoEspecializado
                      ? { base: 'brand.800', _dark: 'brand.200' }
                      : 'fg.secondary'
                  }
                  _hover={
                    acompanhamentoEspecializado ? undefined : { borderColor: 'border.strong' }
                  }
                >
                  <Flex align="center" gap={3}>
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                      <Icon icon="lucide:user-check" width={15} height={15} />
                    </Box>
                    <Box>
                      <Text fontSize="12px" fontWeight="600">
                        Solicitar Acompanhamento Conjunto da Especialidade
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Marque quando desejar seguimento contínuo além do parecer pontual
                      </Text>
                    </Box>
                  </Flex>
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(acompanhamentoEspecializado)} onCheckedChange={(details) => setAcompanhamentoEspecializado(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                </chakra.label>
              </Box>
            </Stack>
          </Box>

          {/* Bloco 2: Justificativa Médica */}
          <Box
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={2}>
              <chakra.label
                htmlFor="interconsulta-justificativa"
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
                02 / Resumo Clínico e Motivo da Interconsulta{' '}
                <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
              </chakra.label>
              <Textarea
                id="interconsulta-justificativa"
                required
                maxLength={10000}
                rows={4}
                placeholder="Descreva o quadro clínico atual, dúvida diagnóstica ou conduta esperada da especialidade..."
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
      </chakra.fieldset>

      <Flex
        as="footer"
        justify="flex-end"
        gap={2.5}
        borderTopWidth="1px"
        borderColor="border.subtle"
        pt={4}
      >
        <Button
          type="button"
          disabled={salvando}
          onClick={onClose}
          variant="outline"
          bg="bg.surface"
          borderColor="border.subtle"
          color="fg.secondary"
          _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
          size="sm"
          h="36px"
          rounded="sm"
          px={4}
          fontSize="12px"
          fontWeight="600"
          cursor="pointer"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={salvando || !especialidades?.length}
          colorPalette="brand"
          bg="brand.600"
          _hover={{ bg: 'brand.700' }}
          color="white"
          size="sm"
          h="36px"
          rounded="sm"
          px={5}
          fontSize="12px"
          fontWeight="600"
          cursor="pointer"
        >
          {salvando ? 'Solicitando…' : 'Solicitar interconsulta'}
        </Button>
      </Flex>
    </BaseItemFormModal>
  );
}
