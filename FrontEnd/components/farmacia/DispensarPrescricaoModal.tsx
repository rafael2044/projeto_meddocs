'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { IndicadoresMedicamento } from '@/components/pedido/IndicadoresMedicamento';
import { CartaAntimicrobianoViewModal } from '@/components/prescricao/CartaAntimicrobianoViewModal';
import { tratamentoAntimicrobianoService } from '@/services/tratamentoAntimicrobianoService';
import {
  dispensacaoPrescricaoService,
  type ItemParaDispensacao,
  type PrescricaoDetalheDispensacao,
} from '@/services/dispensacaoPrescricaoService';
import type { CartaAntimicrobianoDados } from '@/types/internacao/prescricao';
import { getApiErrorMessage } from '@/utils/apiError';

interface DispensarPrescricaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  detalhe: PrescricaoDetalheDispensacao | null;
  somenteLeitura?: boolean;
}

const CATEGORIA_LABEL: Record<ItemParaDispensacao['categoria_item'], string> = {
  MEDICACAO: 'Medicação',
  SOLUCAO: 'Solução / Soro',
  DILUENTE: 'Diluente',
  RECONSTITUINTE: 'Reconstituinte',
  COMPONENTE_SOLUCAO: 'Componente',
  INALACAO: 'Inalação',
};

function parseQtd(val: unknown): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const n = Number(String(val).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

function formatarDataHora(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
}

export function DispensarPrescricaoModal({
  isOpen,
  onClose,
  onSuccess,
  detalhe,
  somenteLeitura = false,
}: DispensarPrescricaoModalProps) {
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [observacao, setObservacao] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [cartaModal, setCartaModal] = useState<CartaAntimicrobianoDados | null>(null);
  const [abrindoCartaId, setAbrindoCartaId] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen || !detalhe) return;

    const iniciais: Record<string, string> = {};
    for (const item of detalhe.itens) {
      const bloqueado = item.tratamento_suspenso || item.tratamento_periodo_encerrado;
      iniciais[item.chave] = bloqueado ? '0' : String(item.quantidade_sugerida ?? 0);
    }
    setQuantidades(iniciais);
    setObservacao(detalhe.observacao_dispensacao || '');
  }, [isOpen, detalhe]);

  if (!isOpen || !detalhe) return null;

  const isReadOnly = somenteLeitura || detalhe.dispensacao_status === 'DISPENSADA';
  const isAmbulatorial = detalhe.origem === 'AMBULATORIAL' || Boolean(detalhe.atendimento_id);
  const localInternacao = isAmbulatorial
    ? `Ambulatório • Atendimento #${detalhe.atendimento_id ?? detalhe.num_ficha ?? '—'}`
    : [
        detalhe.setor,
        detalhe.leito ? `Leito ${detalhe.leito}` : null,
      ]
        .filter(Boolean)
        .join(' • ');

  const abrirCarta = async (tratamentoId: number) => {
    if (abrindoCartaId !== null) return;
    setAbrindoCartaId(tratamentoId);
    try {
      const dados = await tratamentoAntimicrobianoService.carta(tratamentoId);
      setCartaModal(dados);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível abrir a carta de antimicrobiano.'));
    } finally {
      setAbrindoCartaId(null);
    }
  };

  const totalComQuantidade = detalhe.itens.filter((item) => {
    const bloqueado = item.tratamento_suspenso || item.tratamento_periodo_encerrado;
    return !bloqueado && parseQtd(quantidades[item.chave]) > 0;
  }).length;

  const handleConfirmar = async () => {
    if (isReadOnly) return;

    for (const item of detalhe.itens) {
      const qtd = parseQtd(quantidades[item.chave]);
      if (qtd < 0) {
        toast.error(`Quantidade inválida para ${item.produto_nome}.`);
        return;
      }
      if ((item.tratamento_suspenso || item.tratamento_periodo_encerrado) && qtd > 0) {
        toast.error(`Não é possível dispensar ${item.produto_nome}: tratamento antimicrobiano suspenso/encerrado.`);
        return;
      }
    }

    setSalvando(true);
    try {
      const res = await dispensacaoPrescricaoService.dispensar(detalhe.id, {
        estoque_origem_id: null,
        observacao_dispensacao: observacao.trim() || undefined,
        itens: detalhe.itens.map((item) => ({
          produto_id: item.produto_id,
          quantidade:
            item.tratamento_suspenso || item.tratamento_periodo_encerrado
              ? 0
              : parseQtd(quantidades[item.chave]),
          tratamento_id: item.tratamento_id,
          diluente_de_item_id: item.diluente_de_item_id,
          diluente_de_nome: item.diluente_de_nome,
          dose_solicitada: item.dose_solicitada,
          tipo_dosagem_id: item.tipo_dosagem_id,
        })),
      });

      if (res.pedido_gerado) {
        toast.success(
          `Triagem concluída! Pedido ${res.pedido_gerado.codigo_pedido} validado e liberado para dispensação.`,
        );
      } else {
        toast.success('Triagem concluída sem geração de pedido.');
      }
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a triagem da prescrição.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={90}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="4xl"
          maxH="92vh"
          direction="column"
          overflow="hidden"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Cabeçalho Editorial */}
          <Flex
            px={6}
            py={4.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            justify="space-between"
            align="flex-start"
            gap={4}
            flexShrink={0}
          >
            <Box minW={0}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={1}
              >
                TRIAGEM FARMACÊUTICA • {isAmbulatorial ? 'AMBULATÓRIO' : 'INTERNAÇÃO'}
              </Text>
              <HStack gap={2.5} wrap="wrap" align="center">
                <Heading
                  as="h2"
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  {isReadOnly ? 'Detalhes da Triagem Farmacêutica' : 'Triar Prescrição'}
                </Heading>
                <Badge
                  px={2}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  bg={
                    isAmbulatorial
                      ? { base: 'teal.50', _dark: 'teal.950/60' }
                      : { base: 'brand.50', _dark: 'brand.950/60' }
                  }
                  color={
                    isAmbulatorial
                      ? { base: 'teal.700', _dark: 'teal.300' }
                      : { base: 'brand.700', _dark: 'brand.300' }
                  }
                >
                  {detalhe.tipo}
                </Badge>
                {detalhe.pedido_gerado && (
                  <Badge
                    px={2}
                    py={0.5}
                    rounded="sm"
                    fontSize="10px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="700"
                    bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' }}
                    color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                  >
                    Pedido: {detalhe.pedido_gerado.codigo_pedido}
                  </Badge>
                )}
              </HStack>
              <HStack gap={2} mt={1} fontSize="xs" color="fg.muted" wrap="wrap">
                <Text fontWeight="600" color="fg.secondary">
                  {detalhe.paciente}
                </Text>
                {localInternacao && (
                  <>
                    <Text>•</Text>
                    <Text>{localInternacao}</Text>
                  </>
                )}
                <Text>•</Text>
                <Text>Médico: {detalhe.profissional || '—'}</Text>
                {detalhe.vigencia_inicio && (
                  <>
                    <Text>•</Text>
                    <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="11px">
                      Vigência: {formatarDataHora(detalhe.vigencia_inicio)}
                    </Text>
                  </>
                )}
              </HStack>
            </Box>

            <IconButton
              type="button"
              aria-label="Fechar modal"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              onClick={onClose}
              color="fg.muted"
              rounded="sm"
              cursor="pointer"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* Corpo */}
          <Box flex={1} overflowY="auto" p={6}>
            <Stack gap={4}>
              {detalhe.orientacoes_gerais && (
                <Box
                  p={3.5}
                  rounded="sm"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  fontSize="xs"
                >
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Orientações Gerais da Prescrição
                  </Text>
                  <Text color="fg.primary" whiteSpace="pre-wrap">
                    {detalhe.orientacoes_gerais}
                  </Text>
                </Box>
              )}

              {!isReadOnly && (
                <Flex
                  align="center"
                  gap={2.5}
                  px={3.5}
                  py={2.5}
                  rounded="sm"
                  bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
                  fontSize="xs"
                  color={{ base: 'brand.800', _dark: 'brand.200' }}
                >
                  <Box flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:info" width={15} height={15} />
                  </Box>
                  <Text>
                    Informe a quantidade a ser liberada de cada medicamento, solução e diluente. Itens com{' '}
                    <strong>0</strong> não serão incluídos no pedido gerado. Após a triagem, o botão{' '}
                    <strong>Dispensação</strong> ficará disponível nesta mesma tela para seleção de lote e baixa.
                  </Text>
                </Flex>
              )}

              {detalhe.itens.map((item) => {
                const bloqueado = item.tratamento_suspenso || item.tratamento_periodo_encerrado;
                const motivoBloqueio = item.tratamento_suspenso
                  ? 'Tratamento antimicrobiano suspenso.'
                  : item.tratamento_periodo_encerrado
                    ? 'Período de vigência do tratamento/prescrição encerrado.'
                    : undefined;

                return (
                  <Box
                    key={item.chave}
                    p={4}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={
                      bloqueado ? { base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' } : 'border.subtle'
                    }
                    borderLeftWidth={bloqueado ? '3px' : '1px'}
                    borderLeftColor={
                      bloqueado ? { base: 'rose.600', _dark: 'rose.400' } : 'border.subtle'
                    }
                    bg={bloqueado ? { base: 'rose.50/60', _dark: 'rgba(244, 63, 94, 0.08)' } : 'bg.subtle'}
                  >
                    <Flex
                      direction={{ base: 'column', md: 'row' }}
                      justify="space-between"
                      align={{ base: 'stretch', md: 'flex-start' }}
                      gap={4}
                    >
                      <Box flex={1} minW={0}>
                        <Flex wrap="wrap" align="center" gap={2}>
                          <Badge
                            px={2}
                            py={0.5}
                            rounded="sm"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            textTransform="uppercase"
                            bg="bg.surface"
                            color="fg.secondary"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            {CATEGORIA_LABEL[item.categoria_item]}
                          </Badge>
                          <Text fontSize="sm" fontWeight="600" color="fg.primary">
                            {item.produto_nome}
                          </Text>
                          <IndicadoresMedicamento
                            antimicrobiano={item.is_antimicrobiano}
                            psicotropico={item.is_psicotropico}
                          />
                          {item.tratamento_id && item.tratamento_dia && item.tratamento_duracao && (
                            <Badge
                              px={2}
                              py={0.5}
                              rounded="sm"
                              fontSize="10px"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontWeight="700"
                              bg={{ base: 'amber.100', _dark: 'amber.900/40' }}
                              color={{ base: 'amber.800', _dark: 'amber.300' }}
                            >
                              ATB D{item.tratamento_dia} de {item.tratamento_duracao}
                            </Badge>
                          )}
                          {item.tratamento_id && (
                            <Button
                              type="button"
                              size="2xs"
                              variant="outline"
                              rounded="sm"
                              px={2}
                              py={1}
                              h="auto"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.04em"
                              bg="bg.surface"
                              borderColor={{ base: 'brand.300', _dark: 'brand.700' }}
                              color={{ base: 'brand.700', _dark: 'brand.300' }}
                              cursor="pointer"
                              disabled={abrindoCartaId !== null}
                              onClick={() => abrirCarta(item.tratamento_id!)}
                            >
                              <Icon icon="lucide:file-text" width={12} height={12} />
                              {abrindoCartaId === item.tratamento_id ? 'Abrindo...' : 'Ver Carta ATB'}
                            </Button>
                          )}
                        </Flex>

                        {item.terapia_respiratoria && (
                          <Box mt={2} p={2.5} bg="bg.subtle" borderWidth="1px" borderLeftWidth="3px" borderColor="border.subtle" borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }} rounded="sm">
                            <Flex align="center" wrap="wrap" gap={2}>
                              <Icon icon="lucide:wind" width={14} height={14} />
                              <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.primary">{item.terapia_respiratoria.finalidade}</Text>
                              <Badge rounded="sm" fontFamily="mono" fontSize="10px" colorPalette="brand">
                                {item.terapia_respiratoria.componente === 'DILUENTE' ? 'Diluente' : 'Medicamento'}
                              </Badge>
                            </Flex>
                            <Text fontSize="xs" color="fg.secondary" mt={1}>
                              Nebulização · {item.terapia_respiratoria.dispositivo}
                            </Text>
                          </Box>
                        )}

                        {item.diluente_de_nome && (
                          <Text fontSize="xs" color="fg.muted" mt={1}>
                            Vinculado a: <Text as="strong">{item.diluente_de_nome}</Text>
                          </Text>
                        )}

                        {bloqueado && motivoBloqueio && (
                          <HStack
                            gap={1.5}
                            mt={2}
                            fontSize="xs"
                            fontWeight="600"
                            color={{ base: 'rose.700', _dark: 'rose.300' }}
                          >
                            <Icon icon="lucide:ban" width={14} height={14} />
                            <Text>{motivoBloqueio}</Text>
                          </HStack>
                        )}

                        {/* Posologia */}
                        <Box
                          mt={2.5}
                          px={3}
                          py={2}
                          rounded="sm"
                          bg="bg.surface"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          fontSize="xs"
                        >
                          <Flex wrap="wrap" align="center" gap={2}>
                            <Text
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.08em"
                              textTransform="uppercase"
                              color="fg.muted"
                            >
                              Posologia:
                            </Text>
                            {item.posologia.dosagem && (
                              <Text color="fg.secondary" fontFamily="mono" fontVariantNumeric="tabular-nums">
                                {item.posologia.dosagem} {item.posologia.tipo_dosagem || ''}
                              </Text>
                            )}
                            {item.posologia.via && (
                              <Badge
                                px={1.5}
                                py={0}
                                rounded="sm"
                                fontSize="10px"
                                fontFamily="mono"
                                bg="bg.subtle"
                                color="fg.secondary"
                              >
                                Via {item.posologia.via}
                              </Badge>
                            )}
                            {item.posologia.frequencia && (
                              <Text color="fg.secondary">• {item.posologia.frequencia}</Text>
                            )}
                            {item.posologia.se_necessario && (
                              <Badge
                                px={2}
                                py={0}
                                rounded="sm"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                bg={{ base: 'purple.100', _dark: 'purple.900/40' }}
                                color={{ base: 'purple.700', _dark: 'purple.300' }}
                              >
                                ACM / Se necessário
                              </Badge>
                            )}
                          </Flex>
                          {item.posologia.observacoes && (
                            <Text color="fg.muted" mt={1}>
                              Obs.: {item.posologia.observacoes}
                            </Text>
                          )}
                        </Box>
                      </Box>

                      {/* Quantidade */}
                      <Box
                        w={{ base: 'full', md: '48' }}
                        flexShrink={0}
                        p={3}
                        rounded="sm"
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Flex justify="space-between" align="center" mb={1.5}>
                          <Text
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.08em"
                            color="fg.muted"
                            textTransform="uppercase"
                          >
                            Qtd. ({item.unidade})
                          </Text>
                          <Text
                            fontSize="10px"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            color="fg.muted"
                          >
                            Sug.:{' '}
                            <strong>
                              {item.quantidade_sugerida.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}
                            </strong>
                          </Text>
                        </Flex>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          h="38px"
                          disabled={isReadOnly || bloqueado || salvando}
                          value={quantidades[item.chave] ?? '0'}
                          onChange={(e) =>
                            setQuantidades((prev) => ({ ...prev, [item.chave]: e.target.value }))
                          }
                          rounded="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontWeight="700"
                          fontSize="sm"
                          textAlign="right"
                          bg={isReadOnly || bloqueado ? 'bg.subtle' : 'bg.surface'}
                          borderColor="border.subtle"
                          color="fg.primary"
                          _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                        />
                      </Box>
                    </Flex>
                  </Box>
                );
              })}

              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Observação Farmacêutica (opcional)
                </Text>
                <Textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  disabled={isReadOnly || salvando}
                  placeholder="Observações sobre ajustes de quantidade, diluição ou orientações para separação..."
                  rows={2}
                  rounded="sm"
                  fontSize="sm"
                  bg={isReadOnly ? 'bg.subtle' : 'bg.surface'}
                  borderColor="border.subtle"
                  color="fg.primary"
                  _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                />
              </Box>
            </Stack>
          </Box>

          {/* Rodapé Editorial */}
          <Flex
            px={6}
            py={3.5}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="space-between"
            align="center"
            gap={3}
            flexShrink={0}
          >
            <Text
              fontSize="11px"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              color="fg.muted"
            >
              {isReadOnly ? (
                <>
                  Triada por{' '}
                  <Text as="strong" color="fg.primary">
                    {detalhe.dispensada_por || '—'}
                  </Text>{' '}
                  em {formatarDataHora(detalhe.dispensada_em)}
                </>
              ) : (
                <>
                  Itens que entrarão no pedido:{' '}
                  <Text as="strong" color="fg.primary">
                    {totalComQuantidade} de {detalhe.itens.length}
                  </Text>
                </>
              )}
            </Text>

            <HStack gap={2}>
              <Button
                type="button"
                variant="outline"
                h="36px"
                px={4}
                rounded="sm"
                bg="bg.surface"
                borderColor="border.subtle"
                fontSize="xs"
                fontWeight="600"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
                onClick={onClose}
                disabled={salvando}
              >
                {isReadOnly ? 'Fechar' : 'Cancelar'}
              </Button>
              {!isReadOnly && (
                <Button
                  type="button"
                  h="36px"
                  px={5}
                  rounded="sm"
                  bg={{ base: 'brand.600', _dark: 'brand.500' }}
                  color="white"
                  fontSize="xs"
                  fontWeight="600"
                  letterSpacing="0.02em"
                  _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                  disabled={salvando}
                  onClick={handleConfirmar}
                  gap={1.5}
                  cursor="pointer"
                >
                  <Icon icon="lucide:check-circle-2" width={15} height={15} />
                  {salvando
                    ? 'Processando...'
                    : totalComQuantidade > 0
                      ? 'Confirmar Triagem e Gerar Pedido'
                      : 'Concluir Triagem sem Pedido'}
                </Button>
              )}
            </HStack>
          </Flex>
        </Flex>
      </Flex>

      {cartaModal && (
        <CartaAntimicrobianoViewModal
          isOpen
          {...cartaModal}
          onClose={() => setCartaModal(null)}
        />
      )}
    </>
  );
}
