'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { internacaoService } from '@/services/internacaoService';
import { setorService } from '@/services/setorService';
import { leitoService } from '@/services/leitoService';
import type { Internacao, InternacaoTransferivel } from '@/types/internacao/internacao';
import type { Setor } from '@/types/estoque/estoque';
import type { Leito } from '@/types/internacao/leito';
import { getApiErrorMessage } from '@/utils/apiError';

interface TransferenciaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  internacao?: Internacao | null;
  escolherPaciente?: boolean;
}

function BuscaPaciente({ selecionar }: { selecionar: (internacao: InternacaoTransferivel) => void }) {
  const [busca, setBusca] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [resultado, setResultado] = useState<{
    chave: string;
    dados?: InternacaoTransferivel[];
    erro?: string;
  }>();
  const termo = busca.trim();
  const podeBuscar = termo.length >= 2 || /^\d$/.test(termo);
  const chave = `${tentativa}/${termo}`;
  const atual = resultado?.chave === chave ? resultado : undefined;

  useEffect(() => {
    if (!podeBuscar) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void internacaoService
        .buscarParaTransferencia(termo, controller.signal)
        .then((dados) => {
          if (!controller.signal.aborted) setResultado({ chave, dados });
        })
        .catch((error) => {
          if (!controller.signal.aborted) {
            setResultado({
              chave,
              erro: getApiErrorMessage(error, 'Não foi possível buscar os pacientes.'),
            });
          }
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [termo, chave, podeBuscar]);

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <Stack gap={2.5}>
      <Box>
        <chakra.label
          display="block"
          fontSize="10px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.1em"
          textTransform="uppercase"
          color={swissFgMuted}
          mb={1.5}
        >
          Paciente internado <Box as="span" color={swissAccent}>*</Box>
          <Input
            type="search"
            autoFocus
            maxLength={150}
            value={busca}
            placeholder="Buscar por nome ou número da ficha"
            mt={1.5}
            h="38px"
            rounded="sm"
            borderColor={swissBorder}
            bg={swissSurface}
            color={swissFgPrimary}
            fontSize="sm"
            fontFamily="var(--font-public-sans), system-ui, sans-serif"
            fontWeight="normal"
            letterSpacing="normal"
            textTransform="none"
            _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
            onChange={(event) => {
              setBusca(event.target.value);
              setTentativa((valor) => valor + 1);
            }}
          />
        </chakra.label>
      </Box>

      {podeBuscar &&
        (!atual ? (
          <Text role="status" fontSize="xs" fontFamily="mono" color={swissFgMuted}>
            Buscando pacientes internados…
          </Text>
        ) : atual.erro ? (
          <HStack
            role="alert"
            px={3.5}
            py={2.5}
            bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
            color={{ base: 'rose.700', _dark: 'rose.300' }}
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
            borderLeftWidth="3px"
            borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
            rounded="sm"
            fontSize="xs"
            gap={2.5}
            flexWrap="wrap"
            justify="space-between"
          >
            <HStack gap={2}>
              <Icon icon="lucide:alert-circle" width={14} height={14} />
              <Text fontWeight="medium">{atual.erro}</Text>
            </HStack>
            <Button
              type="button"
              variant="plain"
              size="xs"
              fontWeight="600"
              textDecoration="underline"
              color="inherit"
              cursor="pointer"
              onClick={() => setTentativa((valor) => valor + 1)}
            >
              Tentar novamente
            </Button>
          </HStack>
        ) : atual.dados?.length ? (
          <Box
            as="ul"
            aria-label="Pacientes encontrados"
            maxH={48}
            overflowY="auto"
            rounded="sm"
            borderWidth="1px"
            borderColor={swissBorder}
            bg={swissSurface}
            listStyleType="none"
            m={0}
            p={0}
          >
            {atual.dados.map((item, idx) => (
              <chakra.li
                key={item.id}
                borderTopWidth={idx > 0 ? '1px' : '0'}
                borderColor={swissBorder}
              >
                <chakra.button
                  type="button"
                  onClick={() => selecionar(item)}
                  w="full"
                  px={3.5}
                  py={2.5}
                  textAlign="left"
                  bg="transparent"
                  cursor="pointer"
                  _hover={{ bg: swissSubtle }}
                  _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '-2px' }}
                >
                  <Text display="block" fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                    {item.paciente.nome}
                  </Text>
                  <Text
                    fontSize="11px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    color={swissFgMuted}
                    mt={0.5}
                  >
                    FICHA {item.num_ficha} • {item.setor.nome} • LEITO {item.leito.numero}
                  </Text>
                </chakra.button>
              </chakra.li>
            ))}
          </Box>
        ) : (
          <Text role="status" fontSize="xs" color={swissFgMuted}>
            Nenhum paciente internado encontrado.
          </Text>
        ))}
    </Stack>
  );
}

export function TransferenciaModal(props: TransferenciaModalProps) {
  if (!props.isOpen || (!props.internacao && !props.escolherPaciente)) return null;
  return <TransferenciaForm key={props.internacao?.id ?? 'busca'} {...props} />;
}

function TransferenciaForm({
  onClose,
  onSuccess,
  internacao,
  escolherPaciente,
}: TransferenciaModalProps) {
  const titulo = useId();
  const formId = useId();
  const [selecionada, setSelecionada] = useState<InternacaoTransferivel>();
  const paciente = internacao ?? selecionada;
  const [enfermarias, setEnfermarias] = useState<Setor[]>();
  const [enfermariaId, setEnfermariaId] = useState('');
  const [leitoId, setLeitoId] = useState('');
  const [opcoesLeito, setOpcoesLeito] = useState<{
    enfermariaId: string;
    dados?: Leito[];
    erro?: string;
  }>();
  const [erroEnfermarias, setErroEnfermarias] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const destino = opcoesLeito?.enfermariaId === enfermariaId ? opcoesLeito : undefined;
  const leitos = destino?.dados?.filter((leito) => leito.id !== paciente?.leito_id) ?? [];
  const podeTransferir = Boolean(
    paciente && enfermariaId && leitoId && leitos.some((leito) => leito.id === Number(leitoId)),
  );

  useEffect(() => {
    const controller = new AbortController();
    void setorService
      .lists(0, 100, undefined, true, { possui_leitos: true })
      .then((resposta) => {
        if (!controller.signal.aborted) setEnfermarias(resposta.dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setErroEnfermarias(getApiErrorMessage(error, 'Não foi possível carregar os setores.'));
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!enfermariaId) return;
    const controller = new AbortController();
    void leitoService
      .listarDisponiveis(Number(enfermariaId), controller.signal)
      .then((resposta) => {
        if (!controller.signal.aborted) setOpcoesLeito({ enfermariaId, dados: resposta.dados });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setOpcoesLeito({
            enfermariaId,
            erro: getApiErrorMessage(error, 'Não foi possível carregar os leitos disponíveis.'),
          });
        }
      });
    return () => controller.abort();
  }, [enfermariaId]);

  function mudarEnfermaria(id: string) {
    setEnfermariaId(id);
    setLeitoId('');
    setOpcoesLeito(undefined);
  }

  async function transferir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paciente || !podeTransferir || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await internacaoService.transferirLeito(paciente.id, {
        setor_id: Number(enfermariaId),
        leito_id: Number(leitoId),
      });
      toast.success('Paciente transferido com sucesso.');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível transferir o paciente.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        as="section"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        maxH="90vh"
        w="full"
        maxW="lg"
        direction="column"
        overflow="hidden"
        rounded="md"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        bg={swissSurface}
        shadow="xl"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <chakra.header
          display="flex"
          flexShrink={0}
          alignItems="flex-start"
          justifyContent="space-between"
          gap={4}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSurface}
          px={6}
          py={4.5}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              MOVIMENTAÇÃO DE LEITO • MEDDOCS
            </Text>
            <Heading
              as="h2"
              id={titulo}
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Transferir paciente
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Selecione a enfermaria e o leito disponível de destino
            </Text>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fechar transferência"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </chakra.header>

        <Box flex={1} minH={0} overflowY="auto" p={6}>
          <chakra.form id={formId} onSubmit={transferir}>
            <Stack gap={4}>
              {!paciente ? (
                <BuscaPaciente selecionar={setSelecionada} />
              ) : (
                <>
                  <Flex
                    flexWrap="wrap"
                    align="center"
                    justify="space-between"
                    gap={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                    bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                    px={3.5}
                    py={3}
                  >
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                        {paciente.paciente?.nome}
                      </Text>
                      <Text
                        mt={0.5}
                        fontSize="11px"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        color={swissFgMuted}
                      >
                        FICHA {paciente.num_ficha} • {paciente.setor?.nome ?? 'Setor'} • LEITO{' '}
                        {paciente.leito?.numero ?? '—'}
                      </Text>
                    </Box>
                    {escolherPaciente && !internacao && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        h="28px"
                        px={3}
                        rounded="sm"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgPrimary}
                        fontSize="xs"
                        fontWeight="600"
                        cursor="pointer"
                        disabled={isSubmitting}
                        _hover={{ borderColor: swissBorderStrong }}
                        onClick={() => {
                          setSelecionada(undefined);
                          mudarEnfermaria('');
                        }}
                      >
                        Trocar paciente
                      </Button>
                    )}
                  </Flex>

                  <chakra.fieldset disabled={isSubmitting} border="none" p={0} m={0}>
                    <Stack gap={4}>
                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                          mb={1.5}
                        >
                          Enfermaria de destino <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: '', label: String(!enfermarias ? 'Carregando enfermarias…' : 'Selecione') }, ...(enfermarias ?? []).map((item) => ({ value: String(item.id), label: `${item.nome}${item.id === paciente.setor_id ? ' (atual)' : ''}` }))] });
                          return (
                            <Select.Root collection={_col1} value={[String((enfermariaId) ?? '')]} onValueChange={(details) => mudarEnfermaria((details.value[0] ?? ''))} disabled={!enfermarias?.length} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger
                                  aria-required="true"
                                  h="38px"
                                  px={3}
                                  rounded="sm"
                                  borderColor={swissBorder}
                                  bg={swissSurface}
                                  fontSize="sm"
                                  fontWeight="normal"
                                  cursor="pointer"
                                >
                                  <Select.ValueText placeholder={String(!enfermarias ? 'Carregando enfermarias…' : 'Selecione')} truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col1.items.map((item) => (
                                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                        <Select.ItemText>{item.label}</Select.ItemText>
                                        <Select.ItemIndicator color={swissAccent} />
                                      </Select.Item>
                                    ))}
                                  </Select.Content>
                                </Select.Positioner>
                              </Portal>
                            </Select.Root>
                          );
                        })()}
                      </Box>

                      {erroEnfermarias && (
                        <HStack
                          role="alert"
                          px={3.5}
                          py={2.5}
                          bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                          color={{ base: 'rose.700', _dark: 'rose.300' }}
                          borderWidth="1px"
                          borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                          borderLeftWidth="3px"
                          borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                          rounded="sm"
                          fontSize="xs"
                          gap={2}
                        >
                          <Icon icon="lucide:alert-circle" width={14} height={14} />
                          <Text fontWeight="medium">{erroEnfermarias}</Text>
                        </HStack>
                      )}

                      <Box>
                        <chakra.label
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                          mb={1.5}
                        >
                          Leito de destino <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: '', label: String(!enfermariaId
                                ? 'Selecione a enfermaria'
                                : !destino
                                  ? 'Carregando leitos…'
                                  : leitos.length
                                    ? 'Selecione'
                                    : 'Nenhum leito disponível') }, ...leitos.map((leito) => ({ value: String(leito.id), label: `Leito ${leito.numero} · ${leito.tipo_leito?.descricao ?? leito.tipo}${leito.quarto ? ` · ${leito.quarto.nome}` : ''}` }))] });
                          return (
                            <Select.Root collection={_col2} value={[String((leitoId) ?? '')]} onValueChange={(details) => setLeitoId((details.value[0] ?? ''))} disabled={!leitos.length} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger
                                  aria-required="true"
                                  h="38px"
                                  px={3}
                                  rounded="sm"
                                  borderColor={swissBorder}
                                  bg={!leitos.length ? swissSubtle : swissSurface}
                                  fontSize="sm"
                                  fontWeight="normal"
                                  cursor="pointer"
                                >
                                  <Select.ValueText placeholder={String(!enfermariaId
                                ? 'Selecione a enfermaria'
                                : !destino
                                  ? 'Carregando leitos…'
                                  : leitos.length
                                    ? 'Selecione'
                                    : 'Nenhum leito disponível')} truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col2.items.map((item) => (
                                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                        <Select.ItemText>{item.label}</Select.ItemText>
                                        <Select.ItemIndicator color={swissAccent} />
                                      </Select.Item>
                                    ))}
                                  </Select.Content>
                                </Select.Positioner>
                              </Portal>
                            </Select.Root>
                          );
                        })()}
                      </Box>

                      {destino?.erro && (
                        <HStack
                          role="alert"
                          px={3.5}
                          py={2.5}
                          bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                          color={{ base: 'rose.700', _dark: 'rose.300' }}
                          borderWidth="1px"
                          borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                          borderLeftWidth="3px"
                          borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                          rounded="sm"
                          fontSize="xs"
                          gap={2}
                        >
                          <Icon icon="lucide:alert-circle" width={14} height={14} />
                          <Text fontWeight="medium">{destino.erro}</Text>
                        </HStack>
                      )}
                    </Stack>
                  </chakra.fieldset>
                </>
              )}
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé Editorial */}
        <chakra.footer
          display="flex"
          flexShrink={0}
          alignItems="center"
          justifyContent="space-between"
          gap={3}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          px={6}
          py={3.5}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form={formId}
              h="36px"
              px={5}
              rounded="sm"
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              gap={1.5}
              cursor="pointer"
              disabled={isSubmitting || !podeTransferir}
            >
              {isSubmitting ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={14} height={14} />
              )}
              {isSubmitting ? 'Transferindo…' : 'Transferir paciente'}
            </Button>
          </HStack>
        </chakra.footer>
      </Flex>
    </Flex>
  );
}
