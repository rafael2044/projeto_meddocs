'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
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

  return (
    <Stack gap={2}>
      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
        Paciente internado
        <Input
          type="search"
          autoFocus
          maxLength={150}
          value={busca}
          placeholder="Buscar por nome ou número da ficha"
          mt={1.5}
          rounded="xl"
          borderColor="border.subtle"
          bg="bg.surface"
          fontSize="sm"
          fontWeight="normal"
          onChange={(event) => {
            setBusca(event.target.value);
            setTentativa((valor) => valor + 1);
          }}
        />
      </chakra.label>

      {podeBuscar &&
        (!atual ? (
          <Text role="status" fontSize="xs" color="fg.muted">
            Buscando pacientes internados…
          </Text>
        ) : atual.erro ? (
          <Flex flexWrap="wrap" align="center" columnGap={2} fontSize="xs" color={{ base: 'rose.700', _dark: 'rose.300' }}>
            <Text role="alert">{atual.erro}</Text>
            <Button
              type="button"
              variant="plain"
              size="xs"
              fontWeight="semibold"
              textDecoration="underline"
              color="inherit"
              onClick={() => setTentativa((valor) => valor + 1)}
            >
              Tentar novamente
            </Button>
          </Flex>
        ) : atual.dados?.length ? (
          <Box
            as="ul"
            aria-label="Pacientes encontrados"
            maxH={48}
            overflowY="auto"
            rounded="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            listStyleType="none"
            m={0}
            p={0}
          >
            {atual.dados.map((item, idx) => (
              <chakra.li
                key={item.id}
                borderTopWidth={idx > 0 ? '1px' : '0'}
                borderColor="border.subtle"
              >
                <chakra.button
                  type="button"
                  onClick={() => selecionar(item)}
                  w="full"
                  px={3.5}
                  py={2}
                  textAlign="left"
                  cursor="pointer"
                  _hover={{ bg: { base: 'blue.50', _dark: 'blue.900/30' } }}
                  _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '-2px' }}
                >
                  <Text display="block" fontSize="sm" fontWeight="semibold" color="fg.primary">
                    {item.paciente.nome}
                  </Text>
                  <Text fontSize="xs" color="fg.muted">
                    Ficha {item.num_ficha} · {item.setor.nome} · Leito {item.leito.numero}
                  </Text>
                </chakra.button>
              </chakra.li>
            ))}
          </Box>
        ) : (
          <Text role="status" fontSize="xs" color="fg.muted">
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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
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
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="2xl"
      >
        <chakra.header
          display="flex"
          flexShrink={0}
          alignItems="center"
          justifyContent="space-between"
          gap={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Flex align="center" gap={3}>
            <Flex
              h={11}
              w={11}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:arrow-left-right" width={20} height={20} />
            </Flex>
            <Heading as="h2" id={titulo} fontSize="md" fontWeight="bold" color="fg.primary">
              Transferir paciente
            </Heading>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fechar transferência"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </chakra.header>

        <Box minH={0} overflowY="auto" p={6}>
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
                    gap={2}
                    rounded="2xl"
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                    bg={{ base: 'blue.50', _dark: 'blue.950/30' }}
                    p={4}
                  >
                    <Box>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                        {paciente.paciente?.nome}
                      </Text>
                      <Text mt={1} fontSize="xs" color="fg.secondary">
                        Ficha {paciente.num_ficha} · {paciente.setor?.nome ?? 'Setor'} · Leito{' '}
                        {paciente.leito?.numero ?? '—'}
                      </Text>
                    </Box>
                    {escolherPaciente && !internacao && (
                      <Button
                        type="button"
                        variant="ghost"
                        colorPalette="blue"
                        size="xs"
                        rounded="lg"
                        px={2}
                        py={1}
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        disabled={isSubmitting}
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
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Enfermaria de destino
                        <Box mt={1.5}>
                          {(() => {
                            const _col1 = createListCollection({ items: [{ value: '', label: String(!enfermarias ? 'Carregando enfermarias…' : 'Selecione') }, ...(enfermarias ?? []).map((item) => ({ value: String(item.id), label: `${item.nome}${item.id === paciente.setor_id ? ' (atual)' : ''}` }))] });
                            return (
                              <Select.Root collection={_col1} value={[String((enfermariaId) ?? '')]} onValueChange={(details) => mudarEnfermaria((details.value[0] ?? ''))} disabled={!enfermarias?.length} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="normal">
                                    <Select.ValueText placeholder={String(!enfermarias ? 'Carregando enfermarias…' : 'Selecione')} truncate />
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
                        </Box>
                      </chakra.label>

                      {erroEnfermarias && (
                        <Text role="alert" fontSize="xs" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                          {erroEnfermarias}
                        </Text>
                      )}

                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Leito de destino
                        <Box mt={1.5}>
                          {(() => {
                            const _col2 = createListCollection({ items: [{ value: '', label: String(!enfermariaId
                                  ? 'Selecione a enfermaria'
                                  : !destino
                                    ? 'Carregando leitos…'
                                    : leitos.length
                                      ? 'Selecione'
                                      : 'Nenhum leito disponível') }, ...leitos.map((leito) => ({ value: String(leito.id), label: `Leito ${leito.numero}· ${leito.tipo_leito?.descricao ?? leito.tipo}${leito.quarto ? ` · ${leito.quarto.nome}` : ''}` }))] });
                            return (
                              <Select.Root collection={_col2} value={[String((leitoId) ?? '')]} onValueChange={(details) => setLeitoId((details.value[0] ?? ''))} disabled={!leitos.length} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="normal">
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
                      </chakra.label>

                      {destino?.erro && (
                        <Text role="alert" fontSize="xs" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                          {destino.erro}
                        </Text>
                      )}
                    </Stack>
                  </chakra.fieldset>
                </>
              )}
            </Stack>
          </chakra.form>
        </Box>

        <chakra.footer
          display="flex"
          flexShrink={0}
          justifyContent="flex-end"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            colorPalette="blue"
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            disabled={isSubmitting || !podeTransferir}
          >
            {isSubmitting ? (
              <Spinner size="xs" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {isSubmitting ? 'Transferindo…' : 'Transferir paciente'}
          </Button>
        </chakra.footer>
      </Flex>
    </Flex>
  );
}
