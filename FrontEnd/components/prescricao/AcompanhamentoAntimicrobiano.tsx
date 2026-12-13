'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import {
  tratamentoAntimicrobianoService as service,
  TratamentoAntimicrobiano,
} from '@/services/tratamentoAntimicrobianoService';
import { getApiErrorMessage } from '@/utils/apiError';

type DadosTratamentoDetalhe = Awaited<ReturnType<typeof service.consultar>>;

export function PainelDetalheTratamento({
  id,
  podeSuspender = false,
  onSuspenso,
}: {
  id: number;
  podeSuspender?: boolean;
  onSuspenso?: () => void;
}) {
  const [dados, setDados] = useState<DadosTratamentoDetalhe>();
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [motivo, setMotivo] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    setErro('');
    setCarregando(true);
    try {
      setDados(await service.consultar(id));
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar o tratamento.'));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregar();
  }, [id]);

  async function suspender() {
    if (!motivo || motivo.trim().length < 3 || salvando) return;
    setSalvando(true);
    try {
      await service.suspender(id, motivo.trim());
      setMotivo(null);
      toast.success('Tratamento suspenso.');
      await carregar();
      onSuspenso?.();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível suspender o tratamento.'));
    } finally {
      setSalvando(false);
    }
  }

  if (erro) {
    return (
      <Box mt={3} pt={3} borderTopWidth="1px" borderColor="border.subtle">
        <Text role="alert" fontSize="xs" fontWeight="medium" color={{ base: 'rose.600', _dark: 'rose.400' }}>
          {erro}
        </Text>
      </Box>
    );
  }

  if (carregando || !dados) {
    return (
      <HStack mt={3} pt={3} borderTopWidth="1px" borderColor="border.subtle" gap={2} fontSize="xs" color="fg.muted">
        <Spinner size="xs" color="blue.600" />
        <Text role="status">Carregando tratamento...</Text>
      </HStack>
    );
  }

  const posologiaTexto = [
    dados.carta.dose || [dados.carta.dose_quantidade, dados.carta.dose_unidade].filter(Boolean).join(' '),
    dados.carta.via_original || dados.carta.via,
    dados.carta.frequencia_original || dados.carta.frequencia,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Grid
      mt={3}
      pt={3}
      borderTopWidth="1px"
      borderColor="border.subtle"
      templateColumns={{ base: '1fr', lg: 'repeat(12, 1fr)' }}
      gap={3}
      fontSize="xs"
      textAlign="left"
    >
      {/* Coluna Esquerda: Dados da Carta Antimicrobiana */}
      <GridItem colSpan={{ base: 1, lg: 7 }}>
        <Stack
          rounded="xl"
          bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.4)' }}
          borderWidth="1px"
          borderColor="border.subtle"
          p={3.5}
          gap={2.5}
        >
          <Flex wrap="wrap" align="center" justify="space-between" gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
            <HStack gap={2}>
              <Box color={{ base: 'amber.600', _dark: 'amber.400' }} flexShrink={0}>
                <Icon icon="lucide:shield-check" width={16} height={16} />
              </Box>
              <Text fontWeight="bold" color="fg.primary">
                {dados.nome} · D{dados.dia} de {dados.duracao}
              </Text>
            </HStack>
            <Text fontSize="11px" fontWeight="medium" color="fg.muted">
              Carta original de {dados.profissional} · {new Date(dados.inicio).toLocaleDateString('pt-BR')}
              {dados.prescricao_origem_id && ` · Prescrição #${dados.prescricao_origem_id}`}
            </Text>
          </Flex>

          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5}>
            <Box>
              <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Indicação</Text>
              <Text fontWeight="medium" color="fg.primary">
                Indicação: {dados.carta.indicacao || 'Não informada'}
              </Text>
            </Box>
            <Box>
              <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Posologia</Text>
              <Text fontWeight="medium" color="fg.primary">
                Posologia: {posologiaTexto || 'Não informada'}
              </Text>
            </Box>
            {dados.carta.foco_infeccioso && (
              <Box>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Foco infeccioso</Text>
                <Text fontWeight="medium" color="fg.primary">
                  Foco infeccioso: {dados.carta.foco_infeccioso}
                </Text>
              </Box>
            )}
            {dados.carta.justificativa && (
              <Box>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Justificativa</Text>
                <Text fontWeight="medium" color="fg.primary">
                  Justificativa: {dados.carta.justificativa}
                </Text>
              </Box>
            )}
            {dados.carta.informacoes_clinicas && (
              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                  Informações clínicas
                </Text>
                <Text fontWeight="medium" color="fg.primary">
                  Informações clínicas: {dados.carta.informacoes_clinicas}
                </Text>
              </GridItem>
            )}
            {dados.carta.orientacao_original && (
              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Orientações</Text>
                <Text fontWeight="medium" color="fg.primary">
                  Orientações: {dados.carta.orientacao_original}
                </Text>
              </GridItem>
            )}
          </Grid>

          {!!dados.carta.culturas?.length && (
            <Box pt={1.5} borderTopWidth="1px" borderColor="border.subtle">
              <Text fontSize="11px" fontWeight="semibold" color="fg.muted" mb={1}>Culturas</Text>
              <Stack as="ul" listStyleType="none" gap={1}>
                {dados.carta.culturas.map((cultura, index) => (
                  <Box
                    as="li"
                    key={index}
                    px={2.5}
                    py={1}
                    rounded="lg"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    color="fg.secondary"
                  >
                    {[cultura.cultura, cultura.data, cultura.material, cultura.microorganismo, cultura.sensibilidade]
                      .filter(Boolean)
                      .join(' · ')}
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          {dados.motivo_suspensao && (
            <Text
              px={3}
              py={2}
              rounded="lg"
              bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.5)' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
              fontWeight="semibold"
            >
              Suspenso: {dados.motivo_suspensao}
            </Text>
          )}

          {podeSuspender && dados.ativo && (
            <Can permission="prescricao:suspender_tratamento">
              <Box pt={2} borderTopWidth="1px" borderColor="border.subtle">
                {motivo === null ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => setMotivo('')}
                    px={2.5}
                    py={1}
                    rounded="lg"
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'rose.600', _dark: 'rose.400' }}
                    _hover={{ bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' } }}
                  >
                    <Icon icon="lucide:ban" width={14} height={14} />
                    Suspender tratamento
                  </Button>
                ) : (
                  <Stack
                    gap={2.5}
                    bg="bg.surface"
                    p={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                  >
                    <Box as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Motivo da suspensão
                      <Textarea
                        value={motivo}
                        maxLength={2000}
                        rows={2}
                        placeholder="Descreva a justificativa clínica para suspender o antimicrobiano..."
                        onChange={(e) => setMotivo(e.target.value)}
                        mt={1.5}
                        rounded="xl"
                        borderColor="border.subtle"
                        bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
                        p={2.5}
                        fontSize="xs"
                        color="fg.primary"
                      />
                    </Box>
                    <HStack justify="flex-end" gap={2}>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        disabled={salvando}
                        onClick={() => setMotivo(null)}
                        px={3}
                        py={1.5}
                        rounded="lg"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        disabled={salvando || motivo.trim().length < 3}
                        onClick={suspender}
                        px={3}
                        py={1.5}
                        rounded="lg"
                        bg="rose.600"
                        _hover={{ bg: 'rose.700' }}
                        fontSize="xs"
                        fontWeight="semibold"
                        color="white"
                      >
                        {salvando ? 'Suspendendo...' : 'Confirmar suspensão'}
                      </Button>
                    </HStack>
                  </Stack>
                )}
              </Box>
            </Can>
          )}
        </Stack>
      </GridItem>

      {/* Coluna Direita: Histórico de Liberações */}
      <GridItem colSpan={{ base: 1, lg: 5 }}>
        <Flex
          direction="column"
          rounded="xl"
          bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.4)' }}
          borderWidth="1px"
          borderColor="border.subtle"
          p={3.5}
          h="full"
        >
          <Flex align="center" justify="space-between" gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle" mb={2}>
            <HStack gap={1.5}>
              <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                <Icon icon="lucide:history" width={14} height={14} />
              </Box>
              <Heading as="h4" fontSize="xs" fontWeight="bold" color="fg.primary">
                Liberações registradas
              </Heading>
            </HStack>
            <Badge
              colorPalette="slate"
              variant="subtle"
              px={2}
              py={0.5}
              rounded="full"
              fontSize="11px"
              fontWeight="semibold"
              fontVariantNumeric="tabular-nums"
            >
              {dados.liberacoes.length}
            </Badge>
          </Flex>

          {dados.liberacoes.length ? (
            <Box maxH={40} overflowY="auto" pr={1}>
              <Stack as="ul" listStyleType="none" gap={1.5}>
                {dados.liberacoes.map((liberacao, indice) => (
                  <Flex
                    as="li"
                    key={`${liberacao.movimentacao_id}-${indice}`}
                    p={2}
                    rounded="lg"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    align="center"
                    justify="space-between"
                    gap={2}
                  >
                    <Box minW={0}>
                      <Text fontWeight="semibold" color="fg.primary" truncate>
                        {new Date(liberacao.data).toLocaleString('pt-BR')} ·{' '}
                        {Number(liberacao.quantidade).toLocaleString('pt-BR')}
                        {liberacao.lote && ` · Lote ${liberacao.lote}`} · {liberacao.usuario} · Mov. #
                        {liberacao.movimentacao_id}
                      </Text>
                    </Box>
                  </Flex>
                ))}
              </Stack>
            </Box>
          ) : (
            <Text color="fg.muted" my="auto" py={3} textAlign="center">
              Sem liberações registradas.
            </Text>
          )}
        </Flex>
      </GridItem>
    </Grid>
  );
}

export function DetalheTratamento({
  id,
  podeSuspender = false,
  onSuspenso,
}: {
  id: number;
  podeSuspender?: boolean;
  onSuspenso?: () => void;
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <Box textAlign="left" w="full">
      <Button
        type="button"
        size="xs"
        variant="outline"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
        px={2.5}
        py={1}
        rounded="md"
        fontSize="xs"
        fontWeight="semibold"
        bg={aberto ? { base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.5)' } : { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.25)' }}
        color={aberto ? { base: 'amber.900', _dark: 'amber.200' } : { base: 'amber.800', _dark: 'amber.300' }}
        borderColor={aberto ? { base: 'amber.300', _dark: 'amber.700' } : { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' }}
      >
        <Icon icon="lucide:file-check-2" width={14} height={14} />
        Carta e liberações
        <Icon icon={aberto ? 'lucide:chevron-up' : 'lucide:chevron-down'} width={14} height={14} />
      </Button>
      {aberto && <PainelDetalheTratamento id={id} podeSuspender={podeSuspender} onSuspenso={onSuspenso} />}
    </Box>
  );
}

export function AcompanhamentoAntimicrobiano({ internacaoId }: { internacaoId: number }) {
  const [tratamentos, setTratamentos] = useState<TratamentoAntimicrobiano[]>([]);
  const [abertos, setAbertos] = useState<Record<number, boolean>>({});
  const [erro, setErro] = useState('');

  const carregarLista = () => {
    service
      .listar(internacaoId)
      .then((dados) => setTratamentos(dados))
      .catch((error) => setErro(getApiErrorMessage(error, 'Não foi possível consultar os tratamentos.')));
  };

  useEffect(() => {
    let ativo = true;
    service
      .listar(internacaoId)
      .then((dados) => {
        if (ativo) setTratamentos(dados);
      })
      .catch((error) => {
        if (ativo) setErro(getApiErrorMessage(error, 'Não foi possível consultar os tratamentos.'));
      });
    return () => {
      ativo = false;
    };
  }, [internacaoId]);

  if (erro) {
    return (
      <Text role="alert" px={4} py={2} fontSize="xs" fontWeight="medium" color={{ base: 'rose.600', _dark: 'rose.400' }}>
        {erro}
      </Text>
    );
  }
  if (!tratamentos.length) return null;

  const toggleCarta = (id: number) => {
    setAbertos((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <chakra.details
      rounded="2xl"
      bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.3)' }}
      borderWidth="1px"
      borderColor="border.subtle"
      p={4}
      fontSize="xs"
    >
      <chakra.summary
        listStyleType="none"
        cursor="pointer"
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={3}
        userSelect="none"
      >
        <HStack gap={2.5}>
          <Flex
            w={8}
            h={8}
            rounded="xl"
            bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.3)' }}
            color={{ base: 'amber.600', _dark: 'amber.400' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon="lucide:shield-alert" width={16} height={16} />
          </Flex>
          <Box>
            <HStack gap={2}>
              <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                Tratamentos antimicrobianos
              </Text>
              <Badge
                colorPalette="amber"
                variant="subtle"
                px={2}
                py={0.5}
                rounded="full"
                fontSize="11px"
                fontWeight="semibold"
                fontVariantNumeric="tabular-nums"
              >
                {tratamentos.length}
              </Badge>
            </HStack>
            <Text fontSize="11px" color="fg.muted">
              Acompanhamento de ciclos, cartas de justificativa e histórico de liberações
            </Text>
          </Box>
        </HStack>

        <Flex
          w={7}
          h={7}
          rounded="lg"
          bg={{ base: 'white', _dark: 'slate.800' }}
          borderWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="center"
          color="fg.muted"
          flexShrink={0}
        >
          <Icon icon="lucide:chevron-down" width={16} height={16} />
        </Flex>
      </chakra.summary>

      <Stack as="ul" listStyleType="none" mt={3} pt={3} borderTopWidth="1px" borderColor="border.subtle" gap={2.5}>
        {tratamentos.map((tratamento) => {
          const cartaAberta = !!abertos[tratamento.id];
          const doseResumo =
            tratamento.carta?.dose ||
            [tratamento.carta?.dose_quantidade, tratamento.carta?.dose_unidade].filter(Boolean).join(' ');
          const viaResumo = tratamento.carta?.via_original || tratamento.carta?.via;
          const freqResumo = tratamento.carta?.frequencia_original || tratamento.carta?.frequencia;

          return (
            <Box
              as="li"
              key={tratamento.id}
              rounded="xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              p={3.5}
            >
              <Flex wrap="wrap" align="center" justify="space-between" gap={2}>
                <Flex wrap="wrap" align="center" gap={2} minW={0}>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    {tratamento.nome} · {tratamento.profissional}
                  </Text>
                  <Badge
                    colorPalette="amber"
                    variant="subtle"
                    px={2}
                    py={0.5}
                    rounded="md"
                    fontSize="11px"
                    fontWeight="semibold"
                    fontVariantNumeric="tabular-nums"
                  >
                    D{tratamento.dia} de {tratamento.duracao}
                  </Badge>
                  {!tratamento.ativo && (
                    <Badge colorPalette="rose" variant="subtle" px={2} py={0.5} rounded="md" fontSize="11px" fontWeight="semibold">
                      Suspenso
                    </Badge>
                  )}
                </Flex>

                <Flex wrap="wrap" align="center" gap={1.5} fontSize="xs">
                  {doseResumo && (
                    <Badge colorPalette="slate" variant="subtle" px={2} py={0.5} rounded="md" fontWeight="medium">
                      Dose: <Box as="strong" fontWeight="semibold">{doseResumo}</Box>
                    </Badge>
                  )}
                  {viaResumo && (
                    <Badge colorPalette="slate" variant="subtle" px={2} py={0.5} rounded="md" fontWeight="medium">
                      Via: <Box as="strong" fontWeight="semibold">{viaResumo}</Box>
                    </Badge>
                  )}
                  {freqResumo && (
                    <Badge colorPalette="blue" variant="subtle" px={2} py={0.5} rounded="md" fontWeight="semibold">
                      Freq.: {freqResumo}
                    </Badge>
                  )}

                  <Button
                    type="button"
                    size="2xs"
                    variant="outline"
                    aria-expanded={cartaAberta}
                    onClick={() => toggleCarta(tratamento.id)}
                    px={2.5}
                    py={0.5}
                    rounded="md"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={cartaAberta ? { base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.5)' } : { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.25)' }}
                    color={cartaAberta ? { base: 'amber.900', _dark: 'amber.200' } : { base: 'amber.800', _dark: 'amber.300' }}
                    borderColor={cartaAberta ? { base: 'amber.300', _dark: 'amber.700' } : { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' }}
                  >
                    <Icon icon="lucide:file-check-2" width={14} height={14} />
                    Carta e liberações
                    <Icon
                      icon={cartaAberta ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                      width={14}
                      height={14}
                    />
                  </Button>
                </Flex>
              </Flex>

              {cartaAberta && (
                <PainelDetalheTratamento
                  id={tratamento.id}
                  podeSuspender
                  onSuspenso={carregarLista}
                />
              )}
            </Box>
          );
        })}
      </Stack>
    </chakra.details>
  );
}
