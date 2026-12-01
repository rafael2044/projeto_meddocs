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
  SimpleGrid,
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
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.subtle"
      p={4}
    >
      <Stack gap={3}>
        <Flex flexWrap="wrap" align="center" justify="space-between" gap={2}>
          <HStack gap={2.5} minW={0}>
            <Flex
              w={8}
              h={8}
              rounded="lg"
              bg={item.ativo ? { base: 'brand.100', _dark: 'brand.950/60' } : 'bg.muted'}
              color={item.ativo ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.muted'}
              align="center"
              justify="center"
              fontSize="xs"
              fontWeight="bold"
              flexShrink={0}
            >
              {item.nome.charAt(0).toUpperCase()}
            </Flex>
            <Heading as="h3" fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
              {item.nome}
            </Heading>
          </HStack>
          <Badge
            colorPalette={item.ativo ? 'emerald' : 'slate'}
            variant="subtle"
            rounded="full"
            px={2.5}
            py={0.5}
            fontSize="xs"
            fontWeight="semibold"
            textTransform="none"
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
            <chakra.dt fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Vínculo
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.primary" fontWeight="medium">
              {item.vinculo.nome}
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              CPF
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.primary" fontFamily="mono">
              {maskCPF(item.cpf)}
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Telefone
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.primary" fontFamily="mono">
              {item.telefone.length <= 11 ? maskTelefone(item.telefone) : item.telefone}
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Entrada
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.secondary">
              <time dateTime={item.data_entrada}>{horario.format(new Date(item.data_entrada))}</time>
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Saída
            </chakra.dt>
            <chakra.dd m={0} mt={0.5} color="fg.secondary">
              {item.data_saida ? (
                <time dateTime={item.data_saida}>{horario.format(new Date(item.data_saida))}</time>
              ) : (
                '—'
              )}
            </chakra.dd>
          </Box>
          {item.ativo && 'expira_em' in item && (
            <Box>
              <chakra.dt fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                Acesso até
              </chakra.dt>
              <chakra.dd m={0} mt={0.5} color={{ base: 'amber.700', _dark: 'amber.300' }} fontWeight="medium">
                <time dateTime={item.expira_em}>{horario.format(new Date(item.expira_em))}</time>
              </chakra.dd>
            </Box>
          )}
          {item.motivo_troca && (
            <GridItem colSpan={{ base: 2, sm: 3 }}>
              <chakra.dt fontSize="2xs" fontWeight="semibold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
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

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={60}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(4px)"
        p={4}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="2xl"
          overflow="hidden"
          direction="column"
          maxH="90vh"
          color="fg.primary"
        >
          {/* CABEÇALHO MINIMALISTA */}
          <Flex
            px={6}
            pt={5}
            pb={4}
            justify="space-between"
            align="flex-start"
            gap={3}
            flexShrink={0}
          >
            <HStack gap={3} align="center" minW={0}>
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                align="center"
                justify="center"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:users" width={18} height={18} />
              </Flex>
              <Box minW={0}>
                <Heading as="h2" id={titulo} fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em" truncate>
                  {ficha.paciente.nome}
                </Heading>
                <HStack mt={1} flexWrap="wrap" gap={1.5}>
                  <Badge
                    variant="outline"
                    rounded="full"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    textTransform="none"
                  >
                    Ficha {ficha.num_ficha}
                  </Badge>
                  <Badge
                    colorPalette="brand"
                    variant="subtle"
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    textTransform="none"
                  >
                    {ficha.setor.nome} · Leito {ficha.leito.numero}
                  </Badge>
                </HStack>
              </Box>
            </HStack>

            <IconButton
              type="button"
              aria-label="Fechar gerenciamento de acompanhantes e visitantes"
              disabled={Boolean(registrandoSaida)}
              onClick={fechar}
              variant="ghost"
              size="sm"
              rounded="xl"
              color="fg.muted"
              cursor="pointer"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            >
              <Icon icon="lucide:x" width={18} height={18} />
            </IconButton>
          </Flex>

          {/* ABAS DE NAVEGAÇÃO (ATUAIS / HISTÓRICO) */}
          <Box px={6} pb={4} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
            <SimpleGrid columns={2} gap={2}>
              {[
                {
                  id: 'atuais',
                  ativa: !verHistorico,
                  titulo: 'Registros Atuais',
                  icone: 'lucide:user-check',
                  contagem: atual ? totalAtivos : undefined,
                  onClick: () => setVerHistorico(false),
                },
                {
                  id: 'historico',
                  ativa: verHistorico,
                  titulo: 'Histórico Completo',
                  icone: 'lucide:history',
                  contagem: atual ? totalHistorico : undefined,
                  onClick: () => setVerHistorico(true),
                },
              ].map((aba) => (
                <chakra.button
                  key={aba.id}
                  type="button"
                  onClick={aba.onClick}
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={2}
                  px={3.5}
                  py={2.5}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={aba.ativa ? 'brand.500' : 'border.subtle'}
                  bg={aba.ativa ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                  cursor="pointer"
                  transition="all 0.15s ease"
                  _hover={{ borderColor: aba.ativa ? 'brand.500' : 'border.strong' }}
                >
                  <HStack gap={2} minW={0}>
                    <Box color={aba.ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'} display="inline-flex">
                      <Icon icon={aba.icone} width={15} height={15} />
                    </Box>
                    <Text
                      fontSize="xs"
                      fontWeight={aba.ativa ? 'semibold' : 'medium'}
                      color={aba.ativa ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                      truncate
                    >
                      {aba.titulo}
                    </Text>
                  </HStack>
                  {aba.contagem !== undefined && (
                    <Badge
                      rounded="full"
                      px={2}
                      py={0.5}
                      fontSize="2xs"
                      fontWeight="bold"
                      variant="subtle"
                      colorPalette={aba.ativa ? 'brand' : 'slate'}
                    >
                      {aba.contagem}
                    </Badge>
                  )}
                </chakra.button>
              ))}
            </SimpleGrid>
          </Box>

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
                  p={3.5}
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="medium"
                  justify="space-between"
                  flexWrap="wrap"
                  gap={2}
                >
                  <HStack gap={2}>
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                    <Text>{atual.erro}</Text>
                  </HStack>
                  <Button
                    type="button"
                    variant="plain"
                    size="xs"
                    fontWeight="semibold"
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
                        <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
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
                                  h="34px"
                                  px={3}
                                  rounded="xl"
                                  borderColor="border.subtle"
                                  bg="bg.surface"
                                  color="fg.secondary"
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  cursor="pointer"
                                  _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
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
                                colorPalette="brand"
                                bg="brand.600"
                                color="white"
                                _hover={{ bg: 'brand.700' }}
                                size="xs"
                                h="34px"
                                px={3.5}
                                rounded="xl"
                                fontSize="xs"
                                fontWeight="semibold"
                                shadow="xs"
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
                          rounded="xl"
                          bg="bg.subtle"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          px={4}
                          py={3}
                          fontSize="xs"
                          color="fg.muted"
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

          {/* RODAPÉ */}
          <Flex
            px={6}
            py={4}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            align="center"
            justify="flex-end"
            gap={2}
            flexShrink={0}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              h="38px"
              px={4}
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              fontSize="xs"
              fontWeight="semibold"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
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
