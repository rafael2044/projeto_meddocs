'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import dynamic from 'next/dynamic';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Input,
  Spinner,
  Stack,
  Text,
  VisuallyHidden,
  chakra,
} from '@chakra-ui/react';
import { Can } from '@/components/Can';
import { Icon } from '@iconify/react';
import { CardSkeleton, EmptyState } from '@/components/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { setorService } from '@/services/setorService';
import { leitoService } from '@/services/leitoService';
import { internacaoService } from '@/services/internacaoService';
import { laudoAihService } from '@/services/laudoAihService';
import { StatusInternacao, type Internacao } from '@/types/internacao/internacao';
import type { LaudoAih } from '@/types/internacao/laudoAih';
import { StatusLeito, type Leito } from '@/types/internacao/leito';
import type { Setor } from '@/types/estoque/estoque';
import { getApiErrorMessage } from '@/utils/apiError';
import { QuadroListagens, type SituacaoLeito } from './QuadroListagens';
import { SolicitacoesInternacaoAba } from './SolicitacoesInternacaoAba';

const NovaInternacaoModal = dynamic(() =>
  import('@/components/internacao/NovaInternacaoModal').then(
    (m) => m.NovaInternacaoModal,
  ),
);
const TransferenciaModal = dynamic(() =>
  import('@/components/internacao/TransferenciaModal').then((m) => m.TransferenciaModal),
);
const InternacaoViewModal = dynamic(() =>
  import('@/components/internacao/InternacaoViewModal').then((m) => m.InternacaoViewModal),
);

async function listarTudo<T>(
  buscar: (skip: number, limit: number) => Promise<{ dados: T[]; total: number }>,
  limit: number,
  signal: AbortSignal,
) {
  const registros: T[] = [];
  while (!signal.aborted) {
    const pagina = await buscar(registros.length, limit);
    registros.push(...pagina.dados);
    if (!pagina.dados.length || registros.length >= pagina.total) break;
  }
  return registros;
}

function Carregando({ mensagem }: { mensagem: string }) {
  return (
    <Box role="status" p={4}>
      <VisuallyHidden>{mensagem}</VisuallyHidden>
      <Stack gap={4} aria-hidden="true">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </Stack>
    </Box>
  );
}

export default function QuadroInternacoesPage() {
  const { user, permissions, isAdmin } = useAuth();
  const autorizado =
    isAdmin ||
    ['internacao:pagina', 'internacao:ler', 'setor:ler', 'leito:ler'].every(
      (permissao) => permissions.includes(permissao),
    );

  if (!autorizado) {
    return (
      <Text p={6} fontSize="sm" color="fg.muted">
        Seu perfil não tem acesso ao quadro de internações.
      </Text>
    );
  }

  return <Quadro />;
}

const abasQuadro = [
  { chave: 'internacoes', rotulo: '01 / INTERNAÇÕES', icone: 'lucide:hospital' },
  { chave: 'solicitacoes', rotulo: '02 / SOLICITAÇÕES', icone: 'lucide:clipboard-plus' },
  { chave: 'transferencias', rotulo: '03 / TRANSFERÊNCIAS', icone: 'lucide:arrow-left-right' },
  { chave: 'altas', rotulo: '04 / ALTAS', icone: 'lucide:log-out' },
  { chave: 'leitos', rotulo: '05 / LEITOS', icone: 'lucide:bed-double' },
] as const;
type AbaQuadro = typeof abasQuadro[number]['chave'];

function Quadro() {
  const { hasPermission } = useAuth();
  const abasVisiveis = abasQuadro.filter(({ chave }) => chave !== 'altas' || hasPermission('alta_hospitalar:pagina'));
  const idAbas = useId();
  const botoesAbas = useRef<Partial<Record<AbaQuadro, HTMLButtonElement | null>>>({});
  const [aba, setAba] = useState<AbaQuadro>('internacoes');
  const [enfermariaId, setEnfermariaId] = useState<number>();
  const [revisao, setRevisao] = useState(0);
  const [transferenciaAberta, setTransferenciaAberta] = useState(false);
  const [isNovaInternacaoModalOpen, setIsNovaInternacaoModalOpen] =
    useState(false);
  const [solicitacaoParaInternar, setSolicitacaoParaInternar] = useState<LaudoAih | null>(null);
  const [totalSolicitacoesPendentes, setTotalSolicitacoesPendentes] = useState(0);

  useEffect(() => {
    let ativo = true;
    laudoAihService
      .listar({ status: 'SOLICITADA', limit: 1 })
      .then((res) => {
        if (ativo) setTotalSolicitacoesPendentes(res.total || 0);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [revisao]);

  function focarAba(destino: AbaQuadro) {
    setAba(destino);
    botoesAbas.current[destino]?.focus();
  }

  function navegarAbas(event: KeyboardEvent<HTMLButtonElement>) {
    const atual = abasVisiveis.findIndex(({ chave }) => chave === aba);
    const ultimo = abasVisiveis.length - 1;
    const destinos: Record<string, number> = {
      ArrowLeft: (atual + ultimo) % abasVisiveis.length,
      ArrowRight: (atual + 1) % abasVisiveis.length,
      Home: 0,
      End: ultimo,
    };
    const destino = abasVisiveis[destinos[event.key]];
    if (!destino) return;
    event.preventDefault();
    focarAba(destino.chave);
  }

  return (
    <chakra.main
      display="flex"
      flexDirection="column"
      h="calc(100vh - 5.5rem)"
      minH={0}
      bg="bg.surface"
      color="fg.primary"
      borderWidth="1px"
      borderColor="border.subtle"
      rounded="md"
      overflow="hidden"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <chakra.header flexShrink={0}>
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'flex-start', lg: 'flex-end' }}
          gap={4}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={1}
            >
              GESTÃO HOSPITALAR • INTERNAÇÕES &amp; LEITOS
            </Text>
            <Heading
              as="h1"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="700"
              letterSpacing="-0.02em"
              lineHeight={1.1}
              color="fg.primary"
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Central de Internações &amp; Leitos
            </Heading>
            <Text mt={1} fontSize="xs" color="fg.muted">
              Gestão em tempo real de ocupação, solicitações, transferências e altas hospitalares
            </Text>
          </Box>

          <HStack flexShrink={0} flexWrap="wrap" gap={2}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              rounded="sm"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              px={3.5}
              fontSize="xs"
              fontWeight="600"
              gap={1.5}
              cursor="pointer"
              _hover={{ borderColor: 'border.strong', bg: 'bg.subtle', color: 'fg.primary' }}
              onClick={() => setRevisao((valor) => valor + 1)}
            >
              <Icon icon="lucide:refresh-cw" width={14} height={14} />
              Atualizar
            </Button>
            {aba === 'internacoes' && (
              <Can permissions={['internacao:criar']}>
                <Button
                  type="button"
                  size="sm"
                  h="36px"
                  rounded="sm"
                  px={4}
                  bg={{ base: 'brand.600', _dark: 'brand.500' }}
                  color="white"
                  fontSize="xs"
                  fontWeight="600"
                  letterSpacing="0.02em"
                  gap={1.5}
                  cursor="pointer"
                  _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                  onClick={() => setIsNovaInternacaoModalOpen(true)}
                >
                  <Icon icon="lucide:plus" width={15} height={15} />
                  Nova Internação
                </Button>
              </Can>
            )}
            {aba === 'transferencias' && (
              <Can permission="internacao:transferir">
                <Button
                  type="button"
                  size="sm"
                  h="36px"
                  rounded="sm"
                  px={4}
                  bg={{ base: 'brand.600', _dark: 'brand.500' }}
                  color="white"
                  fontSize="xs"
                  fontWeight="600"
                  letterSpacing="0.02em"
                  gap={1.5}
                  cursor="pointer"
                  _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                  onClick={() => setTransferenciaAberta(true)}
                >
                  <Icon icon="lucide:arrow-left-right" width={15} height={15} />
                  Transferir leito
                </Button>
              </Can>
            )}
          </HStack>
        </Flex>

        {/* Abas Editoriais */}
        <Flex
          role="tablist"
          aria-label="Quadro de internações"
          bg="bg.subtle"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          px={{ base: 5, md: 7 }}
          overflowX="auto"
          gap={1}
        >
          {abasVisiveis.map(({ chave, rotulo }) => {
            const selecionada = aba === chave;
            return (
              <chakra.button
                key={chave}
                type="button"
                role="tab"
                id={`${idAbas}-aba-${chave}`}
                aria-controls={`${idAbas}-painel-${chave}`}
                aria-selected={selecionada}
                tabIndex={selecionada ? 0 : -1}
                ref={(elemento: HTMLButtonElement | null) => {
                  botoesAbas.current[chave] = elemento;
                }}
                onClick={() => setAba(chave)}
                onKeyDown={navegarAbas}
                display="inline-flex"
                flexShrink={0}
                alignItems="center"
                gap={2}
                px={3}
                py={2.5}
                mb="-1px"
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                cursor="pointer"
                bg="transparent"
                borderBottomWidth="2px"
                borderBottomColor={
                  selecionada
                    ? { base: 'brand.600', _dark: 'brand.400' }
                    : 'transparent'
                }
                color={
                  selecionada
                    ? { base: 'brand.600', _dark: 'brand.400' }
                    : 'fg.muted'
                }
                transition="color 0.15s, border-color 0.15s"
                _hover={{
                  color: selecionada
                    ? { base: 'brand.600', _dark: 'brand.400' }
                    : 'fg.primary',
                }}
                _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '-2px' }}
              >
                {rotulo}
                {chave === 'solicitacoes' && totalSolicitacoesPendentes > 0 && (
                  <Badge
                    colorPalette="amber"
                    variant="subtle"
                    rounded="sm"
                    px={1.5}
                    py={0.5}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    fontVariantNumeric="tabular-nums"
                    lineHeight={1.1}
                  >
                    {totalSolicitacoesPendentes}
                  </Badge>
                )}
              </chakra.button>
            );
          })}
        </Flex>
      </chakra.header>

      {abasVisiveis.map(({ chave }) => (
        <Flex
          key={chave}
          role="tabpanel"
          hidden={aba !== chave}
          id={`${idAbas}-painel-${chave}`}
          aria-labelledby={`${idAbas}-aba-${chave}`}
          display={aba === chave ? 'flex' : 'none'}
          direction="column"
          minH={0}
          flex={1}
        >
          {aba === chave &&
            (chave === 'internacoes' ? (
              <Enfermarias key={revisao} enfermariaId={enfermariaId} selecionar={setEnfermariaId} />
            ) : chave === 'solicitacoes' ? (
              <SolicitacoesInternacaoAba
                revisao={revisao}
                onConcluirInternacao={(sol) => {
                  setSolicitacaoParaInternar(sol);
                  setIsNovaInternacaoModalOpen(true);
                }}
                onAtualizado={() => setRevisao((valor) => valor + 1)}
              />
            ) : (
              <QuadroListagens
                aba={chave}
                revisao={revisao}
                situacoesLeito={situacoesLeito}
                onAtualizar={() => setRevisao((valor) => valor + 1)}
                verEnfermaria={(id) => {
                  setEnfermariaId(id);
                  focarAba('internacoes');
                }}
              />
            ))}
        </Flex>
      ))}

      <Can permissions={['internacao:criar']}>
        {isNovaInternacaoModalOpen && (
          <NovaInternacaoModal
            isOpen
            solicitacaoAih={solicitacaoParaInternar}
            onClose={() => {
              setIsNovaInternacaoModalOpen(false);
              setSolicitacaoParaInternar(null);
            }}
            onSuccess={() => setRevisao((valor) => valor + 1)}
          />
        )}
      </Can>
      {transferenciaAberta && (
        <Can permission="internacao:transferir">
          <TransferenciaModal
            isOpen
            escolherPaciente
            onClose={() => setTransferenciaAberta(false)}
            onSuccess={() => setRevisao((valor) => valor + 1)}
          />
        </Can>
      )}
    </chakra.main>
  );
}

type Resumo = Setor & {
  leitos: Leito[];
  ocupados: number;
  livres: number;
  manutencao: number;
};

function Enfermarias({
  enfermariaId,
  selecionar,
}: {
  enfermariaId?: number;
  selecionar: (id: number) => void;
}) {
  const [enfermarias, setEnfermarias] = useState<Resumo[] | null>(null);
  const [buscaEnfermaria, setBuscaEnfermaria] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([
      listarTudo((skip, limit) => setorService.lists(skip, limit, undefined, true, { possui_leitos: true }), 100, signal),
      listarTudo(leitoService.listar, 500, signal),
    ])
      .then(([lista, leitos]) => {
        if (signal.aborted) return;
        const resumos = new Map(
          lista.map((enfermaria) => [
            enfermaria.id,
            {
              ...enfermaria,
              leitos: [] as Leito[],
              ocupados: 0,
              livres: 0,
              manutencao: 0,
            },
          ]),
        );
        for (const leito of leitos) {
          const resumo = resumos.get(leito.setor_id);
          if (!resumo) continue;
          resumo.leitos.push(leito);
          if (leito.status === StatusLeito.OCUPADO) resumo.ocupados++;
          if (leito.status === StatusLeito.LIVRE) resumo.livres++;
          if (leito.status === StatusLeito.EM_MANUTENCAO) resumo.manutencao++;
        }
        setEnfermarias([...resumos.values()]);
      })
      .catch((error) => {
        if (!signal.aborted) {
          setErro(
            getApiErrorMessage(
              error,
              'Não foi possível carregar o quadro de internações.',
            ),
          );
        }
      });
    return () => controller.abort();
  }, []);

  if (erro) {
    return (
      <Flex direction="column" minH={0} flex={1} overflow="hidden" bg="bg.surface">
        <Flex
          role="alert"
          m={5}
          align="center"
          gap={2.5}
          rounded="sm"
          borderWidth="1px"
          borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
          borderLeftWidth="3px"
          borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
          bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
          p={4}
          fontSize="sm"
          fontWeight="semibold"
          color={{ base: 'rose.700', _dark: 'rose.300' }}
        >
          <Icon icon="lucide:alert-circle" width={20} height={20} style={{ flexShrink: 0 }} />
          {erro}
        </Flex>
      </Flex>
    );
  }
  if (!enfermarias) {
    return (
      <Flex direction="column" minH={0} flex={1} overflow="hidden" bg="bg.surface">
        <Carregando mensagem="Carregando enfermarias e leitos…" />
      </Flex>
    );
  }
  if (!enfermarias.length) {
    return (
      <Flex
        direction="column"
        minH={0}
        flex={1}
        overflow="hidden"
        bg="bg.surface"
        align="center"
        justify="center"
      >
        <EmptyState
          title="Nenhuma enfermaria cadastrada"
          description="As enfermarias cadastradas na unidade aparecerão neste quadro."
          icon={<Icon icon="lucide:bed-double" width={28} height={28} />}
        />
      </Flex>
    );
  }

  const totalLeitos = enfermarias.reduce((acc, e) => acc + e.leitos.length, 0);
  const totalOcupados = enfermarias.reduce((acc, e) => acc + e.ocupados, 0);
  const totalLivres = enfermarias.reduce((acc, e) => acc + e.livres, 0);
  const totalManutencao = enfermarias.reduce((acc, e) => acc + e.manutencao, 0);
  const taxaOcupacaoGlobal =
    totalLeitos > 0 ? Math.round((totalOcupados / totalLeitos) * 100) : 0;

  const termoEnf = buscaEnfermaria.trim().toLocaleLowerCase('pt-BR');
  const enfermariasFiltradas = enfermarias.filter((e) =>
    e.nome.toLocaleLowerCase('pt-BR').includes(termoEnf),
  );
  const selecionada = enfermarias.find((item) => item.id === enfermariaId);

  const getCorTaxa = (pct: number) => {
    if (pct >= 90) {
      return {
        bg: { base: 'rose.50', _dark: 'rose.950/60' },
        color: { base: 'rose.700', _dark: 'rose.300' },
        border: { base: 'rose.200', _dark: 'rose.800' },
        bar: 'rose.500',
      };
    }
    if (pct >= 75) {
      return {
        bg: { base: 'amber.50', _dark: 'amber.950/60' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        border: { base: 'amber.200', _dark: 'amber.800' },
        bar: 'amber.500',
      };
    }
    return {
      bg: { base: 'brand.50', _dark: 'brand.950/50' },
      color: { base: 'brand.700', _dark: 'brand.300' },
      border: { base: 'brand.200', _dark: 'brand.800' },
      bar: 'brand.600',
    };
  };

  return (
    <Flex direction="column" minH={0} flex={1}>
      {/* Faixa de Telemetria Editorial (4 KPIs em Grade 1px) */}
      <Grid
        flexShrink={0}
        templateColumns={{ base: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        fontVariantNumeric="tabular-nums"
      >
        <Box
          px={{ base: 4, md: 6 }}
          py={3.5}
          borderRightWidth="1px"
          borderBottomWidth={{ base: '1px', lg: '0px' }}
          borderColor="border.subtle"
        >
          <Flex align="center" justify="space-between" gap={2}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color="fg.muted"
            >
              01 / TAXA DE OCUPAÇÃO
            </Text>
            <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
              <Icon icon="lucide:gauge" width={15} height={15} />
            </Box>
          </Flex>
          <Flex align="baseline" gap={2} mt={1}>
            <Text
              fontSize="2xl"
              fontFamily="mono"
              fontWeight="700"
              color="fg.primary"
              lineHeight={1.1}
            >
              {taxaOcupacaoGlobal}%
            </Text>
            <Text fontSize="11px" color="fg.muted">
              {totalLeitos} leitos · {enfermarias.length} enf.
            </Text>
          </Flex>
          <Box mt={2} h="3px" w="full" bg="bg.muted" overflow="hidden">
            <Box h="full" w={`${taxaOcupacaoGlobal}%`} bg={getCorTaxa(taxaOcupacaoGlobal).bar} transition="width 0.25s" />
          </Box>
        </Box>

        <Box
          px={{ base: 4, md: 6 }}
          py={3.5}
          borderRightWidth={{ base: '0px', lg: '1px' }}
          borderBottomWidth={{ base: '1px', lg: '0px' }}
          borderColor="border.subtle"
        >
          <Flex align="center" justify="space-between" gap={2}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color="fg.muted"
            >
              02 / LEITOS OCUPADOS
            </Text>
            <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
              <Icon icon="lucide:user-check" width={15} height={15} />
            </Box>
          </Flex>
          <Flex align="baseline" gap={2} mt={1}>
            <Text
              fontSize="2xl"
              fontFamily="mono"
              fontWeight="700"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              lineHeight={1.1}
            >
              {totalOcupados}
            </Text>
            <Text fontSize="11px" color="fg.muted">
              em assistência
            </Text>
          </Flex>
        </Box>

        <Box
          px={{ base: 4, md: 6 }}
          py={3.5}
          borderRightWidth="1px"
          borderColor="border.subtle"
        >
          <Flex align="center" justify="space-between" gap={2}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color="fg.muted"
            >
              03 / LEITOS DESOCUPADOS
            </Text>
            <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
              <Icon icon="lucide:check-circle-2" width={15} height={15} />
            </Box>
          </Flex>
          <Flex align="baseline" gap={2} mt={1}>
            <Text
              fontSize="2xl"
              fontFamily="mono"
              fontWeight="700"
              color={{ base: 'emerald.600', _dark: 'emerald.400' }}
              lineHeight={1.1}
            >
              {totalLivres}
            </Text>
            <Text fontSize="11px" color="fg.muted">
              prontos para admissão
            </Text>
          </Flex>
        </Box>

        <Box px={{ base: 4, md: 6 }} py={3.5}>
          <Flex align="center" justify="space-between" gap={2}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color="fg.muted"
            >
              04 / INDISPONÍVEIS
            </Text>
            <Box color={{ base: 'amber.600', _dark: 'amber.400' }}>
              <Icon icon="lucide:wrench" width={15} height={15} />
            </Box>
          </Flex>
          <Flex align="baseline" gap={2} mt={1}>
            <Text
              fontSize="2xl"
              fontFamily="mono"
              fontWeight="700"
              color={{ base: 'amber.600', _dark: 'amber.400' }}
              lineHeight={1.1}
            >
              {totalManutencao}
            </Text>
            <Text fontSize="11px" color="fg.muted">
              em manutenção
            </Text>
          </Flex>
        </Box>
      </Grid>

      {/* Master-Detail: Enfermarias (Esquerda) + Mapa de Leitos (Direita) */}
      <Flex flex={1} minH={0} direction={{ base: 'column', lg: 'row' }}>
        {/* COLUNA ESQUERDA: ENFERMARIAS */}
        <Flex
          as="section"
          aria-labelledby="enfermarias-titulo"
          w={{ base: 'full', lg: '360px', xl: '400px' }}
          flexShrink={0}
          minH={0}
          direction="column"
          borderRightWidth={{ lg: '1px' }}
          borderBottomWidth={{ base: '1px', lg: '0' }}
          borderColor="border.subtle"
          bg="bg.surface"
          overflow="hidden"
        >
          <Box px={4} py={3} bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
            <Flex align="center" justify="space-between" mb={2.5}>
              <Heading
                as="h2"
                id="enfermarias-titulo"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.12em"
                textTransform="uppercase"
                color="fg.muted"
              >
                ENFERMARIAS DA UNIDADE
              </Heading>
              <Badge
                rounded="sm"
                px={2}
                py={0.5}
                fontSize="10px"
                fontFamily="mono"
                fontWeight="600"
                fontVariantNumeric="tabular-nums"
                bg="bg.surface"
                color="fg.muted"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                {enfermariasFiltradas.length} {enfermariasFiltradas.length === 1 ? 'setor' : 'setores'}
              </Badge>
            </Flex>
            <Box position="relative">
              <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                type="text"
                value={buscaEnfermaria}
                onChange={(e) => setBuscaEnfermaria(e.target.value)}
                placeholder="Filtrar enfermaria..."
                size="sm"
                h="34px"
                pl={9}
                pr={3}
                rounded="sm"
                bg="bg.surface"
                borderColor="border.subtle"
                fontSize="xs"
                _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '1px' }}
              />
            </Box>
          </Box>

          <Box flex={1} overflowY="auto" p={2.5}>
            <Stack gap={2}>
              {enfermariasFiltradas.map((item) => {
                const ativa = item.id === selecionada?.id;
                const qtdLeitos = item.leitos.length;
                const pctOcupado =
                  qtdLeitos > 0 ? Math.round((item.ocupados / qtdLeitos) * 100) : 0;
                const corTaxa = getCorTaxa(pctOcupado);

                return (
                  <chakra.button
                    key={item.id}
                    type="button"
                    onClick={() => selecionar(item.id)}
                    aria-pressed={ativa}
                    w="full"
                    p={3}
                    rounded="sm"
                    textAlign="left"
                    cursor="pointer"
                    display="flex"
                    alignItems="center"
                    gap={3}
                    borderWidth="1px"
                    borderColor={
                      ativa
                        ? { base: 'brand.300', _dark: 'brand.700' }
                        : 'border.subtle'
                    }
                    borderLeftWidth={ativa ? '3px' : '1px'}
                    borderLeftColor={
                      ativa
                        ? { base: 'brand.600', _dark: 'brand.400' }
                        : 'border.subtle'
                    }
                    bg={
                      ativa
                        ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                        : 'bg.surface'
                    }
                    transition="background-color 0.15s, border-color 0.15s"
                    _hover={
                      ativa
                        ? undefined
                        : { bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' }, borderColor: 'border.strong' }
                    }
                    _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '1px' }}
                  >
                    {/* Bloco Visual de Ocupação (%) */}
                    <Flex
                      direction="column"
                      align="center"
                      justify="center"
                      w={14}
                      minH={14}
                      px={1}
                      rounded="sm"
                      flexShrink={0}
                      bg={corTaxa.bg}
                      color={corTaxa.color}
                      borderWidth="1px"
                      borderColor={corTaxa.border}
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                    >
                      <Text fontSize="sm" fontWeight="700" lineHeight={1.1}>
                        {pctOcupado}%
                      </Text>
                      <Text fontSize="9px" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em" opacity={0.8}>
                        ocup.
                      </Text>
                    </Flex>

                    <Box flex={1} minW={0}>
                      <Flex align="center" justify="space-between" gap={2}>
                        <Text truncate fontSize="xs" fontWeight="700" color="fg.primary">
                          {item.nome}
                        </Text>
                        <Text fontSize="11px" fontFamily="mono" fontWeight="600" color="fg.muted" fontVariantNumeric="tabular-nums" flexShrink={0}>
                          {qtdLeitos} {qtdLeitos === 1 ? 'leito' : 'leitos'}
                        </Text>
                      </Flex>

                      {qtdLeitos > 0 && (
                        <Box mt={1.5} h="3px" w="full" overflow="hidden" bg="bg.muted">
                          <Box h="full" w={`${pctOcupado}%`} bg={corTaxa.bar} transition="width 0.2s" />
                        </Box>
                      )}

                      <Flex flexWrap="wrap" gap={1.5} mt={2} fontVariantNumeric="tabular-nums">
                        <Badge colorPalette="brand" variant="subtle" rounded="sm" px={2} py={0.5} fontSize="10px" fontFamily="mono" fontWeight="600">
                          {item.ocupados} ocup.
                        </Badge>
                        <Badge colorPalette="emerald" variant="subtle" rounded="sm" px={2} py={0.5} fontSize="10px" fontFamily="mono" fontWeight="600">
                          {item.livres} livres
                        </Badge>
                        {item.manutencao > 0 && (
                          <Badge colorPalette="amber" variant="subtle" rounded="sm" px={2} py={0.5} fontSize="10px" fontFamily="mono" fontWeight="600">
                            {item.manutencao} bloq.
                          </Badge>
                        )}
                      </Flex>
                    </Box>
                  </chakra.button>
                );
              })}
            </Stack>
          </Box>
        </Flex>

        {/* COLUNA DIREITA: MAPA DE LEITOS DA ENFERMARIA */}
        <Flex
          flex={1}
          minW={0}
          minH={0}
          direction="column"
          bg="bg.surface"
          overflow="hidden"
        >
          {selecionada ? (
            <LeitosEnfermaria key={selecionada.id} enfermaria={selecionada} />
          ) : (
            <Flex h="full" direction="column" align="center" justify="center" p={{ base: 6, sm: 10 }}>
              <Stack maxW="lg" w="full" gap={5} align="center" textAlign="center">
                <Flex
                  w={14}
                  h={14}
                  bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  rounded="sm"
                  align="center"
                  justify="center"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                >
                  <Icon icon="lucide:layout-grid" width={26} height={26} />
                </Flex>

                <Box>
                  <Heading
                    as="h2"
                    fontSize="xl"
                    fontWeight="700"
                    letterSpacing="-0.02em"
                    color="fg.primary"
                    style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                  >
                    Mapa de Leitos da Unidade
                  </Heading>
                  <Text fontSize="xs" color="fg.muted" mt={1}>
                    Selecione uma enfermaria ao lado (ou clique em um setor abaixo) para acompanhar pacientes, disponibilidade e ocupação por leito.
                  </Text>
                </Box>

                <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5} w="full" fontVariantNumeric="tabular-nums">
                  {enfermarias.slice(0, 4).map((enf) => {
                    const qtd = enf.leitos.length;
                    const pct = qtd > 0 ? Math.round((enf.ocupados / qtd) * 100) : 0;
                    return (
                      <chakra.button
                        key={enf.id}
                        type="button"
                        onClick={() => selecionar(enf.id)}
                        p={3.5}
                        rounded="sm"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        textAlign="left"
                        cursor="pointer"
                        transition="border-color 0.15s, background-color 0.15s"
                        _hover={{ bg: 'bg.surface', borderColor: { base: 'brand.400', _dark: 'brand.600' } }}
                        _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '2px' }}
                      >
                        <Flex align="center" justify="space-between" gap={2}>
                          <Text fontSize="xs" fontWeight="700" color="fg.primary" truncate>
                            {enf.nome}
                          </Text>
                          <Badge
                            colorPalette={pct >= 90 ? 'rose' : pct >= 75 ? 'amber' : 'brand'}
                            variant="subtle"
                            rounded="sm"
                            px={2}
                            py={0.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                          >
                            {pct}%
                          </Badge>
                        </Flex>
                        <Text fontSize="11px" fontFamily="mono" color="fg.muted" mt={1.5}>
                          {enf.ocupados} ocupados · {enf.livres} livres
                        </Text>
                      </chakra.button>
                    );
                  })}
                </Grid>
              </Stack>
            </Flex>
          )}
        </Flex>
      </Flex>
    </Flex>
  );
}

const situacoesLeito: Record<StatusLeito, SituacaoLeito> = {
  [StatusLeito.LIVRE]: {
    nome: 'Desocupado',
    palette: 'emerald',
    pontoBg: 'emerald.500',
    icone: 'lucide:bed',
    cardBorderColor: { base: 'border.subtle', _dark: 'border.subtle' },
    cardHoverBorderColor: { base: 'emerald.400', _dark: 'emerald.700' },
  },
  [StatusLeito.OCUPADO]: {
    nome: 'Ocupado',
    palette: 'brand',
    pontoBg: 'brand.500',
    icone: 'lucide:bed-double',
    cardBorderColor: { base: 'brand.200', _dark: 'brand.800' },
    cardHoverBorderColor: { base: 'brand.400', _dark: 'brand.600' },
  },
  [StatusLeito.EM_MANUTENCAO]: {
    nome: 'Em manutenção',
    palette: 'amber',
    pontoBg: 'amber.500',
    icone: 'lucide:wrench',
    cardBorderColor: { base: 'amber.200', _dark: 'amber.800' },
    cardHoverBorderColor: { base: 'amber.400', _dark: 'amber.600' },
  },
};

function LeitosEnfermaria({ enfermaria }: { enfermaria: Resumo }) {
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [internacoes, setInternacoes] = useState<Internacao[] | null>(null);
  const [internacaoVisualizando, setInternacaoVisualizando] = useState<Internacao | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    listarTudo(
      (skip, limit) =>
        internacaoService.listar(
          skip,
          limit,
          undefined,
          undefined,
          StatusInternacao.ATIVA,
          enfermaria.id,
        ),
      100,
      signal,
    )
      .then((lista) => {
        if (!signal.aborted) setInternacoes(lista);
      })
      .catch((error) => {
        if (!signal.aborted) {
          setErro(
            getApiErrorMessage(
              error,
              'Não foi possível carregar os pacientes internados.',
            ),
          );
        }
      });
    return () => controller.abort();
  }, [enfermaria.id]);

  const internacoesPorLeito = new Map(
    internacoes?.map((internacao) => [
      internacao.leito?.id ?? internacao.leito_id,
      internacao,
    ]),
  );
  const termo = busca.trim().toLocaleLowerCase('pt-BR');
  const leitos = enfermaria.leitos.filter((leito) => {
    if (status && leito.status !== status) return false;
    if (!termo) return true;
    const internacao = internacoesPorLeito.get(leito.id);
    return (
      leito.numero.toLocaleLowerCase('pt-BR').includes(termo) ||
      (leito.quarto?.nome || '').toLocaleLowerCase('pt-BR').includes(termo) ||
      (internacao?.paciente?.nome || '').toLocaleLowerCase('pt-BR').includes(termo)
    );
  });

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'PC';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  return (
    <>
      <Flex
        as="section"
        minH={0}
        flex={1}
        direction="column"
        aria-labelledby="leitos-titulo"
      >
        {/* Cabeçalho da Enfermaria + Chips de Filtro de Status */}
        <Box
          flexShrink={0}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={{ base: 4, sm: 5 }}
          py={3.5}
        >
          <Flex flexWrap="wrap" align="center" justify="space-between" gap={3}>
            <Box minW={0}>
              <Heading
                as="h2"
                id="leitos-titulo"
                truncate
                fontSize="lg"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                lineHeight={1.2}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {enfermaria.nome}
              </Heading>
              <Text
                mt={0.5}
                fontSize="11px"
                fontFamily="mono"
                color="fg.muted"
                fontVariantNumeric="tabular-nums"
              >
                Exibindo {leitos.length} de {enfermaria.leitos.length} leitos
              </Text>
            </Box>

            {/* Busca rápida por leito ou paciente */}
            <Box position="relative" w={{ base: 'full', sm: '260px' }}>
              <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                type="search"
                size="sm"
                h="36px"
                pl={9}
                pr={3}
                rounded="sm"
                borderColor="border.subtle"
                bg="bg.surface"
                fontSize="xs"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar leito ou paciente..."
                _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '1px' }}
              />
            </Box>
          </Flex>

          {/* Chips Interativos de Status de Leito */}
          <Flex flexWrap="wrap" align="center" gap={1.5} mt={3} fontVariantNumeric="tabular-nums">
            {[
              { valor: '', label: 'Todos', qtd: enfermaria.leitos.length, palette: 'brand' as const, icone: 'lucide:layers' },
              { valor: StatusLeito.OCUPADO, label: 'Ocupados', qtd: enfermaria.ocupados, palette: 'brand' as const, icone: 'lucide:bed-double' },
              { valor: StatusLeito.LIVRE, label: 'Desocupados', qtd: enfermaria.livres, palette: 'emerald' as const, icone: 'lucide:bed' },
              { valor: StatusLeito.EM_MANUTENCAO, label: 'Indisponíveis', qtd: enfermaria.manutencao, palette: 'amber' as const, icone: 'lucide:wrench' },
            ].map((chip) => {
              const ativo = status === chip.valor;
              return (
                <chakra.button
                  key={chip.label}
                  type="button"
                  onClick={() => setStatus(chip.valor)}
                  aria-pressed={ativo}
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  px={2.5}
                  py={1}
                  rounded="sm"
                  borderWidth="1px"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.04em"
                  textTransform="uppercase"
                  cursor="pointer"
                  transition="background-color 0.15s, border-color 0.15s"
                  bg={ativo ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` } : 'bg.surface'}
                  borderColor={ativo ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` } : 'border.subtle'}
                  color={ativo ? 'white' : 'fg.secondary'}
                  _hover={ativo ? undefined : { borderColor: 'border.strong', bg: 'bg.muted' }}
                  _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '2px' }}
                >
                  <Icon icon={chip.icone} width={12} height={12} />
                  <Text as="span">{chip.label}</Text>
                  <Badge
                    rounded="sm"
                    px={1.5}
                    py={0}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    bg={ativo ? 'whiteAlpha.300' : 'bg.subtle'}
                    color={ativo ? 'white' : 'fg.primary'}
                  >
                    {chip.qtd}
                  </Badge>
                </chakra.button>
              );
            })}
          </Flex>
        </Box>

        {/* Área Rolável dos Cards de Leito */}
        <Box flex={1} minH={0} overflowY="auto" bg="bg.canvas">
          {erro && (
            <Flex
              role="alert"
              m={4}
              align="center"
              gap={2.5}
              rounded="sm"
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
              p={4}
              fontSize="sm"
              fontWeight="semibold"
              color={{ base: 'rose.700', _dark: 'rose.300' }}
            >
              <Icon icon="lucide:alert-circle" width={20} height={20} style={{ flexShrink: 0 }} />
              {erro}
            </Flex>
          )}

          {!leitos.length ? (
            <Flex h="full" align="center" justify="center" p={6}>
              <EmptyState
                title="Nenhum leito encontrado"
                description={
                  enfermaria.leitos.length
                    ? 'Tente outro termo ou filtro de status.'
                    : 'Esta enfermaria ainda não tem leitos cadastrados.'
                }
                icon={<Icon icon="lucide:bed-double" width={28} height={28} />}
              />
            </Flex>
          ) : (
            <Grid
              as="ul"
              listStyleType="none"
              m={0}
              templateColumns={{ base: '1fr', xl: 'repeat(2, 1fr)' }}
              gap={3}
              p={{ base: 4, sm: 5 }}
            >
              {leitos.map((leito) => {
                const internacao = internacoesPorLeito.get(leito.id);
                const situacao = situacoesLeito[leito.status];

                return (
                  <Flex
                    as="li"
                    key={leito.id}
                    direction="column"
                    justify="space-between"
                    gap={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={situacao.cardBorderColor}
                    borderLeftWidth="3px"
                    borderLeftColor={situacao.pontoBg}
                    bg="bg.surface"
                    p={4}
                    transition="border-color 0.15s"
                    _hover={{ borderColor: situacao.cardHoverBorderColor, borderLeftColor: situacao.pontoBg }}
                  >
                    {/* Topo: Bloco do Leito + Status */}
                    <Flex align="center" justify="space-between" gap={3}>
                      <Flex align="center" gap={3} minW={0}>
                        <Flex
                          direction="column"
                          align="center"
                          justify="center"
                          w={14}
                          minH={12}
                          px={1.5}
                          rounded="sm"
                          flexShrink={0}
                          bg={{ base: `${situacao.palette}.50`, _dark: `${situacao.palette}.950/60` }}
                          color={{ base: `${situacao.palette}.700`, _dark: `${situacao.palette}.300` }}
                          borderWidth="1px"
                          borderColor={{ base: `${situacao.palette}.200`, _dark: `${situacao.palette}.800` }}
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                        >
                          <Text fontSize="9px" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em" opacity={0.8}>
                            Leito
                          </Text>
                          <Text fontSize="sm" fontWeight="700" lineHeight={1.1} truncate maxW="full">
                            {leito.numero}
                          </Text>
                        </Flex>
                        <Box minW={0}>
                          <Text truncate fontSize="xs" fontWeight="700" color="fg.primary">
                            {leito.quarto ? leito.quarto.nome : enfermaria.nome}
                          </Text>
                          <Text truncate fontSize="11px" color="fg.muted">
                            {leito.tipo_leito?.descricao || leito.tipo || 'Leito hospitalar'}
                          </Text>
                        </Box>
                      </Flex>

                      <Badge
                        colorPalette={situacao.palette}
                        variant="subtle"
                        flexShrink={0}
                        rounded="sm"
                        px={2}
                        py={0.5}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.04em"
                        textTransform="uppercase"
                        display="inline-flex"
                        alignItems="center"
                        gap={1.5}
                      >
                        <Icon icon={situacao.icone} width={11} height={11} />
                        {leito.status_leito?.descricao ?? situacao.nome}
                      </Badge>
                    </Flex>

                    {/* Corpo: Paciente ou Estado */}
                    {internacao ? (
                      <Box
                        rounded="sm"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        p={3}
                      >
                        <Flex align="center" justify="space-between" gap={2}>
                          <Flex align="center" gap={2.5} minW={0}>
                            <Flex
                              w={8}
                              h={8}
                              rounded="sm"
                              bg={{ base: 'brand.600', _dark: 'brand.500' }}
                              color="white"
                              align="center"
                              justify="center"
                              fontSize="2xs"
                              fontFamily="mono"
                              fontWeight="700"
                              flexShrink={0}
                            >
                              {obterIniciais(internacao.paciente?.nome)}
                            </Flex>
                            <Box minW={0}>
                              <Text truncate fontSize="xs" fontWeight="700" color="fg.primary">
                                {internacao.paciente?.nome || 'Paciente sem nome informado'}
                              </Text>
                              <Text fontSize="11px" fontFamily="mono" color="fg.muted" fontVariantNumeric="tabular-nums">
                                Ficha #{internacao.num_ficha}
                                {internacao.paciente?.numero_prontuario ? ` · Pront. ${internacao.paciente.numero_prontuario}` : ''}
                                {typeof internacao.quant_dias === 'number' ? ` · ${internacao.quant_dias}d` : ''}
                              </Text>
                            </Box>
                          </Flex>

                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            rounded="sm"
                            bg="bg.surface"
                            borderColor="border.subtle"
                            color="fg.secondary"
                            px={2.5}
                            gap={1}
                            flexShrink={0}
                            cursor="pointer"
                            _hover={{ borderColor: 'border.strong', bg: 'bg.muted', color: 'fg.primary' }}
                            onClick={async () => {
                              try {
                                const completa = await internacaoService.get_by_id(internacao.id);
                                setInternacaoVisualizando(completa);
                              } catch {
                                setInternacaoVisualizando(internacao);
                              }
                            }}
                          >
                            <Icon icon="lucide:eye" width={13} height={13} />
                            Detalhes
                          </Button>
                        </Flex>

                        {(internacao.paciente?.possui_alergias || internacao.data_alta_medica) && (
                          <Flex flexWrap="wrap" gap={1.5} mt={2}>
                            {internacao.paciente?.possui_alergias && (
                              <Badge
                                colorPalette="rose"
                                variant="solid"
                                rounded="sm"
                                px={2}
                                py={0.5}
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                display="inline-flex"
                                alignItems="center"
                                gap={1}
                              >
                                <Icon icon="lucide:shield-alert" width={10} height={10} />
                                Alérgico
                              </Badge>
                            )}
                            {internacao.data_alta_medica && (
                              <Badge
                                colorPalette="emerald"
                                variant="subtle"
                                rounded="sm"
                                px={2}
                                py={0.5}
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                              >
                                Alta Médica Registrada
                              </Badge>
                            )}
                          </Flex>
                        )}
                      </Box>
                    ) : leito.status === StatusLeito.OCUPADO && !internacoes && !erro ? (
                      <Flex
                        align="center"
                        gap={2}
                        rounded="sm"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        p={3}
                      >
                        <Spinner size="xs" color="brand.600" />
                        <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                          Carregando paciente…
                        </Text>
                      </Flex>
                    ) : (
                      <Flex
                        align="center"
                        gap={2}
                        rounded="sm"
                        borderWidth="1px"
                        borderStyle="dashed"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        px={3}
                        py={2.5}
                        fontSize="xs"
                        color="fg.muted"
                      >
                        <Icon
                          icon={
                            leito.status === StatusLeito.EM_MANUTENCAO
                              ? 'lucide:cone'
                              : 'lucide:sparkles'
                          }
                          width={14}
                          height={14}
                          style={{ flexShrink: 0 }}
                        />
                        <Text as="span">
                          {leito.status === StatusLeito.EM_MANUTENCAO
                            ? 'Indisponível para internação'
                            : 'Pronto para admissão'}
                        </Text>
                      </Flex>
                    )}
                  </Flex>
                );
              })}
            </Grid>
          )}
        </Box>
      </Flex>

      {internacaoVisualizando && (
        <InternacaoViewModal
          isOpen
          onClose={() => setInternacaoVisualizando(null)}
          internacao={internacaoVisualizando}
        />
      )}
    </>
  );
}
