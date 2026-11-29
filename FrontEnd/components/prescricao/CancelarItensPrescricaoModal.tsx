'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import { ItemTipo, type Prescricao, type PrescricaoItem } from '@/types/internacao/prescricao';
import { prescricaoService } from '@/services/prescricaoService';
import { getApiErrorMessage } from '@/utils/apiError';

interface CancelarItensPrescricaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  prescricao: Prescricao | null;
  onSuccess: (prescricaoAtualizada: Prescricao) => void;
}

const TIPO_LABEL: Record<string, string> = {
  [ItemTipo.MEDICACAO]: 'Medicação',
  [ItemTipo.SORO]: 'Soro',
  [ItemTipo.DIETA]: 'Dieta',
  [ItemTipo.DIETA_ENTERAL]: 'Dieta Enteral',
  [ItemTipo.EXAME]: 'Exame',
  [ItemTipo.PROCEDIMENTO]: 'Procedimento',
  [ItemTipo.MONITORIZACAO]: 'Monitorização',
  [ItemTipo.INALACAO]: 'Inalação',
  [ItemTipo.HEMOTERAPIA]: 'Hemoterapia',
  [ItemTipo.INTER_CONSULTA]: 'Inter-consulta',
};

function formatarDataHora(iso?: string | null) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function resumirItem(item: PrescricaoItem): string {
  const d = (
    typeof item.detalhes_json === 'string'
      ? (() => {
          try {
            return JSON.parse(item.detalhes_json);
          } catch {
            return {};
          }
        })()
      : item.detalhes_json || {}
  ) as Record<string, any>;

  const partes: string[] = [];
  if (d.dose || d.dosagem) partes.push(`Dose: ${d.dose || d.dosagem}`);
  if (d.via_original || d.via) partes.push(`Via: ${d.via_original || d.via}`);
  if (d.frequencia_original || d.frequencia) partes.push(`Freq.: ${d.frequencia_original || d.frequencia}`);
  if (d.orientacao_original || d.motivo) partes.push(String(d.orientacao_original || d.motivo));
  return partes.join(' · ');
}

export function CancelarItensPrescricaoModal({
  isOpen,
  onClose,
  prescricao,
  onSuccess,
}: CancelarItensPrescricaoModalProps) {
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelecionados([]);
      setMotivo('');
    }
  }, [isOpen, prescricao?.id]);

  if (!isOpen || !prescricao) return null;

  const itens = prescricao.itens || [];
  const itensAtivos = itens.filter((it) => !it.cancelado && it.id != null);
  const todosAtivosSelecionados =
    itensAtivos.length > 0 && selecionados.length === itensAtivos.length;

  const alternarItem = (id: number) => {
    setSelecionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const alternarTodos = () => {
    if (todosAtivosSelecionados) {
      setSelecionados([]);
    } else {
      setSelecionados(itensAtivos.map((it) => it.id!).filter(Boolean));
    }
  };

  const handleConfirmar = async () => {
    if (selecionados.length === 0) {
      toast.error('Selecione ao menos um item para cancelar.');
      return;
    }
    if (motivo.trim().length < 3) {
      toast.error('Informe um motivo com ao menos 3 caracteres.');
      return;
    }
    setSalvando(true);
    try {
      const atualizada = await prescricaoService.cancelarItens(
        prescricao.id,
        selecionados,
        motivo.trim(),
      );
      toast.success(
        selecionados.length === 1
          ? 'Item cancelado com sucesso.'
          : `${selecionados.length} itens cancelados com sucesso.`,
      );
      onSuccess(atualizada);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao cancelar itens da prescrição.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={125}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.65)"
      backdropFilter="blur(4px)"
      p={4}
      color="fg.primary"
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="2xl"
        maxH="90vh"
        direction="column"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'rose.100', _dark: 'rose.900/30' }}
              color={{ base: 'rose.600', _dark: 'rose.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:list-x" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Cancelar Itens da Prescrição #{prescricao.id}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Selecione os itens que deseja suspender. O histórico permanece visível para segurança clínica.
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            disabled={salvando}
            onClick={onClose}
            aria-label="Fechar"
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Corpo com scroll seguro */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={4}>
            <Flex
              align="start"
              gap={2.5}
              p={3}
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
              bg={{ base: 'amber.50', _dark: 'amber.900/20' }}
            >
              <Box color={{ base: 'amber.600', _dark: 'amber.400' }} mt={0.5} flexShrink={0}>
                <Icon icon="lucide:info" width={16} height={16} />
              </Box>
              <Text fontSize="xs" color={{ base: 'amber.800', _dark: 'amber.200' }}>
                Itens cancelados ficam bloqueados para novas dispensações na farmácia e aparecem riscados na prescrição. Medicamentos já dispensados devem ser devolvidos pelo fluxo de devolução da farmácia.
              </Text>
            </Flex>

            {itensAtivos.length > 0 && (
              <Flex justify="space-between" align="center">
                <chakra.label
                  display="inline-flex"
                  alignItems="center"
                  gap={2}
                  cursor="pointer"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                >
                  <chakra.input
                    type="checkbox"
                    w={4}
                    h={4}
                    accentColor="rose.600"
                    checked={todosAtivosSelecionados}
                    onChange={alternarTodos}
                  />
                  Selecionar todos os itens ativos ({itensAtivos.length})
                </chakra.label>
                <Text fontSize="xs" color="fg.muted" fontWeight="medium">
                  {selecionados.length} selecionado(s)
                </Text>
              </Flex>
            )}

            <Stack gap={2.5}>
              {itens.map((item) => {
                const jaCancelado = Boolean(item.cancelado);
                const marcado = item.id != null && selecionados.includes(item.id);
                const resumo = resumirItem(item);

                return (
                  <chakra.label
                    key={item.id ?? `${item.item_tipo}-${item.item_nome}`}
                    display="flex"
                    alignItems="flex-start"
                    gap={3}
                    p={3.5}
                    rounded="xl"
                    borderWidth="1px"
                    cursor={jaCancelado ? 'default' : 'pointer'}
                    transition="all 0.15s"
                    borderColor={
                      jaCancelado
                        ? 'border.subtle'
                        : marcado
                          ? { base: 'rose.400', _dark: 'rose.600' }
                          : 'border.subtle'
                    }
                    bg={
                      jaCancelado
                        ? 'bg.muted'
                        : marcado
                          ? { base: 'rose.50', _dark: 'rose.950/30' }
                          : 'bg.subtle'
                    }
                    opacity={jaCancelado ? 0.75 : 1}
                  >
                    <chakra.input
                      type="checkbox"
                      w={4}
                      h={4}
                      mt={0.5}
                      accentColor="rose.600"
                      disabled={jaCancelado || item.id == null}
                      checked={marcado}
                      onChange={() => {
                        if (!jaCancelado && item.id != null) alternarItem(item.id);
                      }}
                    />
                    <Box flex={1} minW={0}>
                      <Flex align="center" gap={2} flexWrap="wrap">
                        <Badge colorPalette="blue" variant="subtle" rounded="md" px={2} py={0.5} fontSize="10px">
                          {TIPO_LABEL[item.item_tipo] || item.item_tipo}
                        </Badge>
                        {jaCancelado && (
                          <Badge colorPalette="red" variant="solid" rounded="md" px={2} py={0.5} fontSize="10px">
                            CANCELADO
                          </Badge>
                        )}
                        <Text
                          fontSize="xs"
                          fontWeight="bold"
                          color="fg.primary"
                          textDecoration={jaCancelado ? 'line-through' : 'none'}
                        >
                          {item.item_nome}
                        </Text>
                      </Flex>

                      {resumo && (
                        <Text
                          fontSize="11px"
                          color="fg.muted"
                          mt={1}
                          textDecoration={jaCancelado ? 'line-through' : 'none'}
                        >
                          {resumo}
                        </Text>
                      )}

                      {jaCancelado && (
                        <Text fontSize="11px" color={{ base: 'rose.700', _dark: 'rose.300' }} mt={1}>
                          Cancelado {item.cancelado_em ? `em ${formatarDataHora(item.cancelado_em)}` : ''}
                          {item.cancelado_por_nome ? ` por ${item.cancelado_por_nome}` : ''}
                          {item.motivo_cancelamento ? ` — Motivo: ${item.motivo_cancelamento}` : ''}
                        </Text>
                      )}
                    </Box>
                  </chakra.label>
                );
              })}
            </Stack>

            {itensAtivos.length > 0 && (
              <Box pt={2}>
                <chakra.label
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Motivo do cancelamento *
                </chakra.label>
                <Textarea
                  rows={3}
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  fontSize="sm"
                  placeholder="Informe a justificativa clínica para cancelar os itens selecionados..."
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                />
              </Box>
            )}
          </Stack>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            disabled={salvando}
            onClick={onClose}
          >
            Fechar
          </Button>
          {itensAtivos.length > 0 && (
            <Button
              type="button"
              colorPalette="red"
              size="sm"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              gap={1.5}
              disabled={salvando || selecionados.length === 0 || motivo.trim().length < 3}
              onClick={handleConfirmar}
            >
              <Icon icon="lucide:list-x" width={15} height={15} />
              {salvando
                ? 'Cancelando...'
                : `Cancelar ${selecionados.length || ''} ${selecionados.length === 1 ? 'item' : 'itens'}`}
            </Button>
          )}
        </Flex>
      </Flex>
    </Flex>
  );
}
