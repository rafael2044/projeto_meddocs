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
        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
          <Icon icon="lucide:users" width={20} height={20} />
        </Box>
      }
      itemNome={pacienteNome || 'Paciente internado'}
      itemTipo="Interconsulta"
      hideFooter
    >
      <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
        <Stack gap={4}>
          {erro && (
            <Text role="alert" fontSize="sm" color={{ base: 'rose.700', _dark: 'rose.300' }}>
              {erro}
            </Text>
          )}

          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
            Especialidade
            {(() => {
              const _col1 = createListCollection({ items: [{ value: '', label: String(especialidades ? 'Selecione' : 'Carregando especialidades…') }, ...(especialidades ?? []).map((item) => ({ value: String(item.id), label: String(item.nome) }))] });
              return (
                <Select.Root collection={_col1} value={[String((especialidadeId) ?? '')]} onValueChange={(details) => setEspecialidadeId((details.value[0] ?? ''))} disabled={!especialidades?.length} mt={1.5} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-required="true" bg="bg.surface" borderColor="border.subtle" rounded="xl" fontSize="sm" color="fg.primary">
                      <Select.ValueText placeholder={String(especialidades ? 'Selecione' : 'Carregando especialidades…')} truncate />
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
          </chakra.label>

          {!especialidades && erro && (
            <Box>
              <Button
                type="button"
                variant="plain"
                size="sm"
                textDecoration="underline"
                fontSize="sm"
                p={0}
                h="auto"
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
            <Text fontSize="sm" color="fg.muted">
              Nenhuma especialidade ativa cadastrada.
            </Text>
          )}

          {/* Bloco 1: Prioridade e Modalidade */}
          <Box
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={4}>
              <Stack gap={2}>
                <Flex align="center" gap={2} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  <Box color="sky.500" display="inline-flex" flexShrink={0}>
                    <Icon icon="lucide:calendar-clock" width={16} height={16} />
                  </Box>
                  <Text as="span">Caráter da Solicitação</Text>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
                  <chakra.button
                    type="button"
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    px={4}
                    py={3}
                    rounded="xl"
                    borderWidth="1px"
                    textAlign="left"
                    cursor="pointer"
                    transition="all 0.15s"
                    onClick={() => setTipoInterconsulta('ELETIVA')}
                    bg={
                      tipoInterconsulta === 'ELETIVA'
                        ? { base: 'sky.50', _dark: 'sky.950' }
                        : 'bg.surface'
                    }
                    borderColor={
                      tipoInterconsulta === 'ELETIVA'
                        ? { base: 'sky.400', _dark: 'sky.700' }
                        : 'border.subtle'
                    }
                    color={
                      tipoInterconsulta === 'ELETIVA'
                        ? { base: 'sky.900', _dark: 'sky.200' }
                        : 'fg.secondary'
                    }
                    _hover={
                      tipoInterconsulta === 'ELETIVA' ? undefined : { borderColor: 'border.strong' }
                    }
                  >
                    <Box>
                      <Text fontSize="xs" fontWeight="bold">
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
                        tipoInterconsulta === 'ELETIVA' ? 'sky.600' : 'border.strong'
                      }
                      bg={tipoInterconsulta === 'ELETIVA' ? 'sky.600' : 'transparent'}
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
                    px={4}
                    py={3}
                    rounded="xl"
                    borderWidth="1px"
                    textAlign="left"
                    cursor="pointer"
                    transition="all 0.15s"
                    onClick={() => setTipoInterconsulta('EMERGENCIA')}
                    bg={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? { base: 'rose.50', _dark: 'rose.950' }
                        : 'bg.surface'
                    }
                    borderColor={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? { base: 'rose.400', _dark: 'rose.700' }
                        : 'border.subtle'
                    }
                    color={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? { base: 'rose.900', _dark: 'rose.200' }
                        : 'fg.secondary'
                    }
                    _hover={
                      tipoInterconsulta === 'EMERGENCIA'
                        ? undefined
                        : { borderColor: 'border.strong' }
                    }
                  >
                    <Box>
                      <Flex align="center" gap={1.5} fontSize="xs" fontWeight="bold">
                        <Box color="rose.500" display="inline-flex" flexShrink={0}>
                          <Icon icon="lucide:alert-circle" width={16} height={16} />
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
                  px={4}
                  py={3}
                  rounded="xl"
                  borderWidth="1px"
                  cursor="pointer"
                  transition="all 0.15s"
                  bg={
                    acompanhamentoEspecializado
                      ? { base: 'sky.50', _dark: 'sky.950' }
                      : 'bg.surface'
                  }
                  borderColor={
                    acompanhamentoEspecializado
                      ? { base: 'sky.300', _dark: 'sky.800' }
                      : 'border.subtle'
                  }
                  color={
                    acompanhamentoEspecializado
                      ? { base: 'sky.900', _dark: 'sky.200' }
                      : 'fg.secondary'
                  }
                  _hover={
                    acompanhamentoEspecializado ? undefined : { borderColor: 'border.strong' }
                  }
                >
                  <Flex align="center" gap={3}>
                    <Box color="sky.500" display="inline-flex" flexShrink={0}>
                      <Icon icon="lucide:user-check" width={16} height={16} />
                    </Box>
                    <Box>
                      <Text fontSize="xs" fontWeight="semibold">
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
            rounded="2xl"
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
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
              >
                <Box color="sky.500" display="inline-flex" flexShrink={0}>
                  <Icon icon="lucide:file-text" width={16} height={16} />
                </Box>
                Resumo Clínico e Motivo da Interconsulta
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
                rounded="xl"
                fontSize="sm"
                color="fg.primary"
                resize="none"
              />
            </Stack>
          </Box>
        </Stack>
      </chakra.fieldset>

      <Flex
        as="footer"
        justify="flex-end"
        gap={3}
        borderTopWidth="1px"
        borderColor="border.subtle"
        pt={4}
      >
        <Button
          type="button"
          disabled={salvando}
          onClick={onClose}
          variant="subtle"
          colorPalette="slate"
          size="sm"
          rounded="xl"
          px={4}
          py={2.5}
          fontSize="xs"
          fontWeight="semibold"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={salvando || !especialidades?.length}
          colorPalette="blue"
          size="sm"
          rounded="xl"
          px={4}
          py={2.5}
          fontSize="xs"
          fontWeight="semibold"
        >
          {salvando ? 'Solicitando…' : 'Solicitar interconsulta'}
        </Button>
      </Flex>
    </BaseItemFormModal>
  );
}
