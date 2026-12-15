'use client';

import { useEffect, useId, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { AcompanhanteFormModal } from '@/components/internacao/AcompanhanteFormModal';
import { acompanhanteService } from '@/services/acompanhanteService';
import type {
  AcompanhanteInternacao,
  InternacaoAcompanhantes,
  TipoPessoaInternacao,
  VisitanteInternacao,
} from '@/types/internacao/internacao';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCPF, maskTelefone } from '@/utils/masks';

const horario = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

function DadosPessoa({ item }: { item: AcompanhanteInternacao | VisitanteInternacao }) {
  return (
    <Box
      as="article"
      rounded="sm"
      borderWidth="1px"
      borderColor="border.subtle"
      borderLeftWidth="3px"
      borderLeftColor={
        item.ativo
          ? { base: 'emerald.600', _dark: 'emerald.400' }
          : 'border.strong'
      }
      bg="bg.subtle"
      p={4}
    >
      <Stack gap={3}>
        <Flex flexWrap="wrap" align="center" justify="space-between" gap={2}>
          <HStack gap={2.5} minW={0}>
            <Flex
              w={7}
              h={7}
              rounded="sm"
              bg={item.ativo ? { base: 'brand.50', _dark: 'brand.950/60' } : 'bg.surface'}
              borderWidth="1px"
              borderColor={item.ativo ? { base: 'brand.200', _dark: 'brand.800' } : 'border.subtle'}
              color={item.ativo ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
              align="center"
              justify="center"
              fontSize="xs"
              fontFamily="mono"
              fontWeight="700"
              flexShrink={0}
            >
              {item.nome.charAt(0).toUpperCase()}
            </Flex>
            <Heading as="h3" fontSize="sm" fontWeight="600" color="fg.primary" truncate>
              {item.nome}
            </Heading>
          </HStack>
          <Badge
            colorPalette={item.ativo ? 'emerald' : 'slate'}
            variant="subtle"
            rounded="sm"
            px={2}
            py={0.5}
            fontSize="10px"
            fontFamily="mono"
            fontWeight="700"
            letterSpacing="0.06em"
            textTransform="uppercase"
          >
            {item.ativo ? 'Ativo no momento' : 'Encerrado'}
          </Badge>
        </Flex>

        <chakra.dl
          display="grid"
          gridTemplateColumns={{ base: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' }}
          columnGap={4}
          rowGap={3}
          fontSize="xs"
          m={0}
        >
          <Box>
            <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
              Vínculo
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.primary" fontWeight="medium">
              {item.vinculo.nome}
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
              CPF
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.primary" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {maskCPF(item.cpf)}
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
              Telefone
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.primary" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {item.telefone.length <= 11 ? maskTelefone(item.telefone) : item.telefone}
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
              Entrada
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.secondary" fontFamily="mono" fontVariantNumeric="tabular-nums">
              <time dateTime={item.data_entrada}>{horario.format(new Date(item.data_entrada))}</time>
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
              Saída
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.secondary" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {item.data_saida ? (
                <time dateTime={item.data_saida}>{horario.format(new Date(item.data_saida))}</time>
              ) : (
                '—'
              )}
            </chakra.dd>
          </Box>
          {item.ativo && 'expira_em' in item && (
            <Box>
              <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
                Acesso até
              </chakra.dt>
              <chakra.dd m={0} mt={0.5} color={{ base: 'amber.700', _dark: 'amber.300' }} fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="600">
                <time dateTime={item.expira_em}>{horario.format(new Date(item.expira_em))}</time>
              </chakra.dd>
            </Box>
          )}
          {item.motivo_troca && (
            <GridItem colSpan={{ base: 2, sm: 3 }}>
              <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted">
                Motivo da troca
              </chakra.dt>
              <chakra.dd m={0} mt={0.5} color="fg.secondary" whiteSpace="pre-wrap" wordBreak="break-word">
                {item.motivo_troca}
              </chakra.dd>
            </GridItem>
          )}
        </chakra.dl>
      </Stack>
    </Box>
  );
}

export function GerenciarAcompanhanteModal({
  ficha,
  fechar,
}: {
  ficha: InternacaoAcompanhantes;
  fechar: () => void;
}) {
  const titulo = useId();
  const [revisao, setRevisao] = useState(0);
  const [resultado, setResultado] = useState<{
    revisao: number;
    registros?: { acompanhantes: AcompanhanteInternacao[]; visitantes: VisitanteInternacao[] };
    erro?: string;
  }>();
  const [formulario, setFormulario] = useState<{ tipo: TipoPessoaInternacao; troca: boolean }>();
  const [registrandoSaida, setRegistrandoSaida] = useState<TipoPessoaInternacao>();
  const [verHistorico, setVerHistorico] = useState(false);
  const atual = resultado?.revisao === revisao ? resultado : undefined;
  const registrosPorTipo = atual?.registros;
  const expiraEm = registrosPorTipo?.visitantes.find((item) => item.ativo)?.expira_em;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !formulario && !registrandoSaida) fechar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fechar, formulario, registrandoSaida]);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      acompanhanteService.listar(ficha.id, controller.signal),
      acompanhanteService.listarVisitantes(ficha.id, controller.signal),
    ])
      .then(([acompanhantes, visitantes]) => {
        if (!controller.signal.aborted)
          setResultado({ revisao, registros: { acompanhantes, visitantes } });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResultado({
            revisao,
            erro: getApiErrorMessage(error, 'Não foi possível carregar acompanhantes e visitantes.'),
          });
      });
    return () => controller.abort();
  }, [ficha.id, revisao]);

  useEffect(() => {
    if (!expiraEm) return;
    const restante = Date.parse(expiraEm) - Date.now();
    const timer = window.setTimeout(
      () => setRevisao((valor) => valor + 1),
      restante > 0 ? restante + 250 : 15000,
    );
    return () => window.clearTimeout(timer);
  }, [expiraEm, revisao]);

  const atualizar = () => setRevisao((valor) => valor + 1);

  async function registrarSaida(registroId: number, tipo: TipoPessoaInternacao) {
    if (registrandoSaida) return;
    setRegistrandoSaida(tipo);
    try {
      await acompanhanteService.registrarSaida(registroId, tipo);
      toast.success(`Saída de ${tipo} registrada.`);
      atualizar();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível registrar a saída.'));
    } finally {
      setRegistrandoSaida(undefined);
    }
  }

  const totalAtivos =
    (registrosPorTipo?.acompanhantes.some((i) => i.ativo) ? 1 : 0) +
    (registrosPorTipo?.visitantes.some((i) => i.ativo) ? 1 : 0);
  const totalHistorico =
    (registrosPorTipo?.acompanhantes.length ?? 0) + (registrosPorTipo?.visitantes.length ?? 0);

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
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={60}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
      >
        <Flex
          bg={swissSurface}
          borderWidth="1px"
          borderColor={swissBorder}
          borderTopWidth="2.5px"
          borderTopColor={swissAccent}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="2xl"
          overflow="hidden"
          direction="column"
          maxH="90vh"
          color={swissFgPrimary}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* CABEÇALHO EDITORIAL */}
          <Flex
            px={6}
            py={4.5}
            borderBottomWidth="1px"
            borderColor={swissBorder}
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
                color={swissAccent}
                mb={1}
              >
                INTERNAÇÃO • CONTROLE DE ACESSO
              </Text>
              <Heading
                as="h2"
                id={titulo}
                fontSize="xl"
                fontWeight="700"
                color={swissFgPrimary}
                letterSpacing="-0.025em"
                lineHeight="1.15"
                truncate
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {ficha.paciente.nome}
              </Heading>
              <HStack mt={1.5} flexWrap="wrap" gap={1.5}>
                <Badge
                  variant="outline"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSubtle}
                  px={2}
                  py={0.5}
                  fontSize="10px"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  color={swissFgSecondary}
                  textTransform="uppercase"
                >
                  Ficha {ficha.num_ficha}
                </Badge>
                <Badge
                  colorPalette="brand"
                  variant="subtle"
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontSize="10px"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                >
                  {ficha.setor.nome} · Leito {ficha.leito.numero}
                </Badge>
              </HStack>
            </Box>

            <IconButton
              type="button"
              aria-label="Fechar gerenciamento de acompanhantes e visitantes"
              disabled={Boolean(registrandoSaida)}
              onClick={fechar}
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              rounded="sm"
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* ABAS EDITORIAIS (ATUAIS / HISTÓRICO) */}
          <HStack gap={5} px={6} borderBottomWidth="1px" borderColor={swissBorder} bg={swissSubtle} flexShrink={0}>
            {[
              {
                id: 'atuais',
                ativa: !verHistorico,
                titulo: '01 / REGISTROS ATUAIS',
                contagem: atual ? totalAtivos : undefined,
                onClick: () => setVerHistorico(false),
              },
              {
                id: 'historico',
                ativa: verHistorico,
                titulo: '02 / HISTÓRICO COMPLETO',
                contagem: atual ? totalHistorico : undefined,
                onClick: () => setVerHistorico(true),
              },
            ].map((aba) => (
              <chakra.button
                key={aba.id}
                type="button"
                onClick={aba.onClick}
                display="inline-flex"
                alignItems="center"
                gap={2}
                py={2.5}
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                color={aba.ativa ? swissAccent : swissFgMuted}
                borderBottomWidth="2px"
                borderColor={aba.ativa ? swissAccent : 'transparent'}
                mb="-1px"
                bg="transparent"
                cursor="pointer"
                transition="color 0.15s ease"
                _hover={{ color: aba.ativa ? swissAccent : swissFgPrimary }}
              >
                <Text as="span">{aba.titulo}</Text>
                {aba.contagem !== undefined && (
                  <Badge
                    rounded="sm"
                    px={1.5}
                    py={0}
                    fontSize="10px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="700"
                    variant="subtle"
                    colorPalette={aba.ativa ? 'brand' : 'slate'}
                  >
                    {aba.contagem}
                  </Badge>
                )}
              </chakra.button>
            ))}
          </HStack>

          {/* CORPO */}
          <Box
            as="section"
            aria-label={
              verHistorico
                ? 'Histórico de acompanhantes e visitantes'
                : 'Acompanhante e visitante atuais'
            }
            aria-busy={!atual}
            minH={0}
            flex={1}
            overflowY="auto"
            px={6}
            py={5}
            className="custom-scrollbar"
          >
            <Stack gap={5}>
              {!atual ? (
                <TableSkeleton rows={2} cols={3} />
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
                  fontWeight="medium"
                  justify="space-between"
                  flexWrap="wrap"
                  gap={2}
                >
                  <HStack gap={2.5}>
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                    <Text>{atual.erro}</Text>
                  </HStack>
                  <Button
                    type="button"
                    variant="plain"
                    size="xs"
                    fontWeight="600"
                    textDecoration="underline"
                    color="inherit"
                    cursor="pointer"
                    onClick={atualizar}
                  >
                    Tentar novamente
                  </Button>
                </HStack>
              ) : (
                registrosPorTipo &&
                (['acompanhante', 'visitante'] as const).map((tipo) => {
                  const registros =
                    tipo === 'acompanhante'
                      ? registrosPorTipo.acompanhantes
                      : registrosPorTipo.visitantes;
                  const ativo = registros.find((item) => item.ativo);
                  const rotulo = tipo === 'acompanhante' ? 'Acompanhante' : 'Visitante';
                  return (
                    <Stack as="section" key={tipo} gap={3}>
                      <Flex as="header" flexWrap="wrap" align="center" justify="space-between" gap={2}>
                        <Heading
                          as="h3"
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.12em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                        >
                          {verHistorico ? `Histórico de ${tipo}s` : `${rotulo} atual`}
                        </Heading>
                        {!verHistorico && (
                          <HStack flexWrap="wrap" gap={2}>
                            {ativo && (
                              <Can permission="acompanhante:registrar_saida">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  h="32px"
                                  px={3}
                                  rounded="sm"
                                  borderColor={swissBorder}
                                  bg={swissSurface}
                                  color={swissFgSecondary}
                                  fontSize="xs"
                                  fontWeight="600"
                                  cursor="pointer"
                                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                                  disabled={Boolean(registrandoSaida)}
                                  onClick={() => void registrarSaida(ativo.id, tipo)}
                                  aria-label={`Registrar saída de ${tipo}`}
                                >
                                  {registrandoSaida === tipo ? (
                                    <Spinner size="xs" />
                                  ) : (
                                    <Icon icon="lucide:log-out" width={14} height={14} />
                                  )}
                                  {registrandoSaida === tipo ? 'Registrando…' : 'Registrar saída'}
                                </Button>
                              </Can>
                            )}
                            <Can permission="acompanhante:criar">
                              <Button
                                type="button"
                                bg={swissInk}
                                color="white"
                                _hover={{ bg: swissInkHover }}
                                size="xs"
                                h="32px"
                                px={3.5}
                                rounded="sm"
                                fontSize="xs"
                                fontWeight="600"
                                letterSpacing="0.02em"
                                cursor="pointer"
                                disabled={Boolean(registrandoSaida)}
                                onClick={() => setFormulario({ tipo, troca: Boolean(ativo) })}
                                aria-haspopup="dialog"
                              >
                                <Icon
                                  icon={ativo ? 'lucide:repeat-2' : 'lucide:user-plus'}
                                  width={14}
                                  height={14}
                                />
                                {ativo ? `Trocar ${tipo}` : `Adicionar ${tipo}`}
                              </Button>
                            </Can>
                          </HStack>
                        )}
                      </Flex>

                      {verHistorico ? (
                        registros.length ? (
                          <Stack as="ul" listStyleType="none" m={0} p={0} gap={3}>
                            {registros.map((item) => (
                              <chakra.li key={item.id}>
                                <DadosPessoa item={item} />
                              </chakra.li>
                            ))}
                          </Stack>
                        ) : (
                          <EmptyState
                            title={`Nenhum ${tipo} registrado`}
                            description="O histórico desta internação está vazio."
                            icon={<Icon icon="lucide:history" width={28} height={28} />}
                          />
                        )
                      ) : ativo ? (
                        <DadosPessoa item={ativo} />
                      ) : (
                        <HStack
                          rounded="sm"
                          bg={swissSubtle}
                          borderWidth="1px"
                          borderColor={swissBorder}
                          px={4}
                          py={3}
                          fontSize="xs"
                          color={swissFgMuted}
                          gap={2}
                        >
                          <Icon icon="lucide:user-x" width={15} height={15} />
                          <Text>Paciente sem {tipo} ativo no momento.</Text>
                        </HStack>
                      )}
                    </Stack>
                  );
                })
              )}
            </Stack>
          </Box>

          {/* RODAPÉ EDITORIAL */}
          <Flex
            px={6}
            py={3.5}
            bg={swissSubtle}
            borderTopWidth="1px"
            borderColor={swissBorder}
            align="center"
            justify="flex-end"
            gap={2}
            flexShrink={0}
          >
            <Button
              type="button"
              variant="outline"
              h="36px"
              px={4}
              rounded="sm"
              borderColor={swissBorder}
              bg={swissSurface}
              color={swissFgSecondary}
              fontSize="xs"
              fontWeight="600"
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              disabled={Boolean(registrandoSaida)}
              onClick={fechar}
            >
              Fechar
            </Button>
          </Flex>
        </Flex>
      </Flex>

      {formulario && (
        <AcompanhanteFormModal
          internacaoId={ficha.id}
          pacienteNome={ficha.paciente.nome}
          tipo={formulario.tipo}
          troca={formulario.troca}
          fechar={() => setFormulario(undefined)}
          aoSalvar={() => {
            setFormulario(undefined);
            atualizar();
          }}
        />
      )}
    </>
  );
}
