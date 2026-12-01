'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  IconButton,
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
          <Heading as="h3" fontSize="sm" fontWeight="semibold" color="fg.primary">
            {item.nome}
          </Heading>
          <Badge
            colorPalette={item.ativo ? 'emerald' : 'slate'}
            variant="subtle"
            rounded="full"
            px={2.5}
            py={1}
            fontSize="xs"
            fontWeight="semibold"
          >
            {item.ativo ? 'Ativo no momento' : 'Encerrado'}
          </Badge>
        </Flex>

        <chakra.dl
          display="grid"
          gridTemplateColumns={{ base: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' }}
          columnGap={4}
          rowGap={3}
          fontSize="sm"
          m={0}
        >
          <Box>
            <chakra.dt fontSize="xs" color="fg.muted">Vínculo</chakra.dt>
            <chakra.dd m={0}>{item.vinculo.nome}</chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="xs" color="fg.muted">CPF</chakra.dt>
            <chakra.dd m={0}>{maskCPF(item.cpf)}</chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="xs" color="fg.muted">Telefone</chakra.dt>
            <chakra.dd m={0}>{item.telefone.length <= 11 ? maskTelefone(item.telefone) : item.telefone}</chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="xs" color="fg.muted">Entrada</chakra.dt>
            <chakra.dd m={0}>
              <time dateTime={item.data_entrada}>{horario.format(new Date(item.data_entrada))}</time>
            </chakra.dd>
          </Box>
          <Box>
            <chakra.dt fontSize="xs" color="fg.muted">Saída</chakra.dt>
            <chakra.dd m={0}>
              {item.data_saida ? (
                <time dateTime={item.data_saida}>{horario.format(new Date(item.data_saida))}</time>
              ) : (
                '—'
              )}
            </chakra.dd>
          </Box>
          {item.ativo && 'expira_em' in item && (
            <Box>
              <chakra.dt fontSize="xs" color="fg.muted">Acesso até</chakra.dt>
              <chakra.dd m={0}>
                <time dateTime={item.expira_em}>{horario.format(new Date(item.expira_em))}</time>
              </chakra.dd>
            </Box>
          )}
          {item.motivo_troca && (
            <GridItem colSpan={{ base: 2, sm: 3 }}>
              <chakra.dt fontSize="xs" color="fg.muted">Motivo da troca</chakra.dt>
              <chakra.dd m={0} whiteSpace="pre-wrap" wordBreak="break-word">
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
  const dialog = useRef<HTMLDialogElement>(null);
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
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, []);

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

  return (
    <chakra.dialog
      ref={dialog}
      aria-labelledby={titulo}
      onCancel={(event) => {
        event.preventDefault();
        if (!registrandoSaida) fechar();
      }}
      m="auto"
      w="calc(100% - 1rem)"
      maxW="2xl"
      overflow="hidden"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      color="fg.primary"
      p={0}
      shadow="2xl"
      _backdrop={{ bg: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)' }}
    >
      <Flex maxH="90dvh" direction="column">
        <chakra.header
          display="flex"
          flexShrink={0}
          alignItems="flex-start"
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
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              <Icon icon="lucide:users" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" id={titulo} fontSize="md" fontWeight="bold">
                Acompanhantes e visitantes de {ficha.paciente.nome}
              </Heading>
              <Flex mt={1.5} flexWrap="wrap" gap={1.5}>
                <Badge
                  variant="outline"
                  rounded="md"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  px={2}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                >
                  Ficha {ficha.num_ficha}
                </Badge>
                <Badge
                  colorPalette="brand"
                  variant="subtle"
                  rounded="md"
                  px={2}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  {ficha.setor.nome} · Leito {ficha.leito.numero}
                </Badge>
              </Flex>
            </Box>
          </Flex>
          <IconButton
            type="button"
            aria-label="Fechar gerenciamento de acompanhantes e visitantes"
            disabled={Boolean(registrandoSaida)}
            onClick={fechar}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </chakra.header>

        <Box
          as="section"
          aria-label={
            verHistorico
              ? 'Histórico de acompanhantes e visitantes'
              : 'Acompanhante e visitante atuais'
          }
          aria-busy={!atual}
          minH={0}
          overflow="auto"
          p={6}
        >
          <Stack gap={5}>
            {!atual ? (
              <TableSkeleton rows={2} cols={3} />
            ) : atual.erro ? (
              <Flex flexWrap="wrap" gap={3} fontSize="sm" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                <Text role="alert">{atual.erro}</Text>
                <Button
                  type="button"
                  variant="plain"
                  size="xs"
                  fontWeight="semibold"
                  textDecoration="underline"
                  color="inherit"
                  onClick={atualizar}
                >
                  Tentar novamente
                </Button>
              </Flex>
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
                      <Heading as="h3" fontSize="sm" fontWeight="bold">
                        {verHistorico ? `Histórico de ${tipo}s` : `${rotulo} atual`}
                      </Heading>
                      {!verHistorico && (
                        <Flex flexWrap="wrap" gap={2}>
                          {ativo && (
                            <Can permission="acompanhante:registrar_saida">
                              <Button
                                type="button"
                                variant="subtle"
                                colorPalette="slate"
                                size="sm"
                                rounded="xl"
                                px={4}
                                py={2.5}
                                h="auto"
                                fontSize="xs"
                                fontWeight="semibold"
                                disabled={Boolean(registrandoSaida)}
                                onClick={() => void registrarSaida(ativo.id, tipo)}
                                aria-label={`Registrar saída de ${tipo}`}
                              >
                                <Icon icon="lucide:log-out" width={16} height={16} />
                                {registrandoSaida === tipo ? 'Registrando…' : 'Registrar saída'}
                              </Button>
                            </Can>
                          )}
                          <Can permission="acompanhante:criar">
                            <Button
                              type="button"
                              colorPalette="brand"
                              size="sm"
                              rounded="xl"
                              px={4}
                              py={2.5}
                              h="auto"
                              fontSize="xs"
                              fontWeight="semibold"
                              disabled={Boolean(registrandoSaida)}
                              onClick={() => setFormulario({ tipo, troca: Boolean(ativo) })}
                              aria-haspopup="dialog"
                            >
                              <Icon
                                icon={ativo ? 'lucide:repeat-2' : 'lucide:user-plus'}
                                width={16}
                                height={16}
                              />
                              {ativo ? `Trocar ${tipo}` : `Adicionar ${tipo}`}
                            </Button>
                          </Can>
                        </Flex>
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
                      <Text rounded="xl" bg="bg.subtle" px={4} py={3} fontSize="sm" color="fg.secondary">
                        Paciente sem {tipo} ativo.
                      </Text>
                    )}
                  </Stack>
                );
              })
            )}
          </Stack>
        </Box>

        <chakra.footer
          display="flex"
          flexShrink={0}
          flexWrap="wrap"
          justifyContent="flex-end"
          gap={2}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="subtle"
            colorPalette="slate"
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            onClick={() => setVerHistorico((visivel) => !visivel)}
          >
            <Icon
              icon={verHistorico ? 'lucide:arrow-left' : 'lucide:history'}
              width={16}
              height={16}
            />
            {verHistorico ? 'Voltar aos registros atuais' : 'Ver histórico'}
          </Button>
        </chakra.footer>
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
    </chakra.dialog>
  );
}
