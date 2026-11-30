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
  NativeSelect,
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
  const { user, permissions } = useAuth();
  const autorizado =
    user?.role_nome === 'ADMINISTRADOR' ||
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
  { chave: 'internacoes', rotulo: 'Internações', icone: 'lucide:hospital' },
  { chave: 'solicitacoes', rotulo: 'Solicitações de Internação', icone: 'lucide:clipboard-plus' },
  { chave: 'transferencias', rotulo: 'Transferências', icone: 'lucide:arrow-left-right' },
  { chave: 'altas', rotulo: 'Altas', icone: 'lucide:log-out' },
  { chave: 'leitos', rotulo: 'Leitos', icone: 'lucide:bed-double' },
] as const;
type AbaQuadro = typeof abasQuadro[number]['chave'];

function Quadro() {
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
    const atual = abasQuadro.findIndex(({ chave }) => chave === aba);
    const ultimo = abasQuadro.length - 1;
    const destinos: Record<string, number> = {
      ArrowLeft: (atual + ultimo) % abasQuadro.length,
      ArrowRight: (atual + 1) % abasQuadro.length,
      Home: 0,
      End: ultimo,
    };
    const destino = abasQuadro[destinos[event.key]];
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
      gap={4}
      color="fg.primary"
    >
      <chakra.header
        flexShrink={0}
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={{ base: 4, sm: 5 }}
        shadow="xs"
      >
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ sm: 'center' }}
          gap={4}
        >
          <Flex align="center" gap={3.5}>
            <Flex
              h={12}
              w={12}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="2xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:bed-double" width={24} height={24} />
            </Flex>
            <Box>
              <Flex flexWrap="wrap" align="center" gap={2.5}>
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Quadro de internações
                </Heading>
              </Flex>
              <Text mt={0.5} fontSize="xs" color="fg.muted">
                Acompanhe internações, transferências, altas e leitos da unidade.
              </Text>
            </Box>
          </Flex>

          <Flex flexShrink={0} direction={{ base: 'column', sm: 'row' }} gap={2.5}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              w={{ base: 'full', sm: 'auto' }}
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.subtle"
              color="fg.secondary"
              px={4}
              py={2.5}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              _hover={{ bg: 'bg.muted' }}
              onClick={() => setRevisao((valor) => valor + 1)}
            >
              <Icon icon="lucide:refresh-cw" width={16} height={16} />
              Atualizar quadro
            </Button>
            {aba === 'internacoes' && (
              <Can permissions={['internacao:criar']}>
                <Button
                  type="button"
                  colorPalette="blue"
                  size="sm"
                  w={{ base: 'full', sm: 'auto' }}
                  rounded="xl"
                  px={4}
                  py={2.5}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  shadow="sm"
                  onClick={() => setIsNovaInternacaoModalOpen(true)}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Nova Internação
                </Button>
              </Can>
            )}
            {aba === 'transferencias' && (
              <Can permission="internacao:atualizar">
                <Button
                  type="button"
                  colorPalette="blue"
                  size="sm"
                  w={{ base: 'full', sm: 'auto' }}
                  rounded="xl"
                  px={4}
                  py={2.5}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  shadow="sm"
                  onClick={() => setTransferenciaAberta(true)}
                >
                  <Icon icon="lucide:arrow-left-right" width={16} height={16} />
                  Transferir leito
                </Button>
              </Can>
            )}
          </Flex>
        </Flex>

        <Flex
          role="tablist"
          aria-label="Quadro de internações"
          mt={4}
          gap={2}
          overflowX="auto"
          borderTopWidth="1px"
          borderColor="border.subtle"
          pt={3}
        >
          {abasQuadro.map(({ chave, rotulo, icone }) => {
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
                rounded="xl"
                borderWidth="1px"
                px={3.5}
                py={2}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                transition="colors 0.15s"
                borderColor={
                  selecionada
                    ? { base: 'blue.200', _dark: 'blue.800' }
                    : 'transparent'
                }
                bg={
                  selecionada
                    ? { base: 'blue.50', _dark: 'blue.900/30' }
                    : 'transparent'
                }
                color={
                  selecionada
                    ? { base: 'blue.700', _dark: 'blue.200' }
                    : 'fg.secondary'
                }
                _hover={
                  selecionada
                    ? undefined
                    : { bg: 'bg.subtle' }
                }
                _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '-2px' }}
              >
                <Icon icon={icone} width={16} height={16} aria-hidden="true" />
                {rotulo}
                {chave === 'solicitacoes' && totalSolicitacoesPendentes > 0 && (
                  <Badge
                    colorPalette="amber"
                    variant="solid"
                    rounded="full"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                    lineHeight={1.2}
                  >
                    {totalSolicitacoesPendentes}
                  </Badge>
                )}
              </chakra.button>
            );
          })}
        </Flex>
      </chakra.header>

      {abasQuadro.map(({ chave }) => (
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
        <Can permission="internacao:atualizar">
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
      <Flex
        direction="column"
        minH={0}
        flex={1}
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="xs"
      >
        <Flex
          role="alert"
          m={4}
          align="center"
          gap={2.5}
          rounded="xl"
          borderWidth="1px"
          borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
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
      <Flex
        direction="column"
        minH={0}
        flex={1}
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="xs"
      >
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
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="xs"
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

  const selecionada = enfermarias.find((item) => item.id === enfermariaId);

  return (
    <Flex
      direction="column"
      minH={0}
      flex={1}
      overflow="hidden"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      shadow="xs"
    >
      {/* Faixa de Resumo Geral de Ocupação da Unidade */}
      <Box
        flexShrink={0}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        px={{ base: 4, sm: 5 }}
        py={3}
      >
        <Grid templateColumns={{ base: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }} gap={2.5}>
          <Flex
            align="center"
            justify="space-between"
            gap={2}
            rounded="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            px={3.5}
            py={2}
            shadow="xs"
          >
            <Box minW={0}>
              <Text truncate fontSize="11px" fontWeight="semibold" color="fg.muted">
                Total da Unidade
              </Text>
              <Flex mt={0.5} align="baseline" gap={1.5}>
                <Text fontSize="sm" fontWeight="bold" fontVariantNumeric="tabular-nums" color="fg.primary">
                  {totalLeitos} leitos
                </Text>
                <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                  • {enfermarias.length} enf.
                </Text>
              </Flex>
            </Box>
            <Flex
              h={8}
              w={8}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="lg"
              bg="bg.subtle"
              color="fg.secondary"
            >
              <Icon icon="lucide:building-2" width={16} height={16} />
            </Flex>
          </Flex>

          <Flex
            align="center"
            justify="space-between"
            gap={2}
            rounded="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            px={3.5}
            py={2}
            shadow="xs"
          >
            <Box minW={0}>
              <HStack gap={1.5}>
                <Box h={2} w={2} rounded="full" bg="blue.500" flexShrink={0} />
                <Text truncate fontSize="11px" fontWeight="semibold" color="fg.muted">
                  Ocupados
                </Text>
              </HStack>
              <Flex mt={0.5} align="baseline" gap={1.5}>
                <Text fontSize="sm" fontWeight="bold" fontVariantNumeric="tabular-nums" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  {totalOcupados}
                </Text>
                <Text fontSize="11px" fontWeight="semibold" fontVariantNumeric="tabular-nums" color="fg.muted">
                  ({taxaOcupacaoGlobal}%)
                </Text>
              </Flex>
            </Box>
            <Flex
              h={8}
              w={8}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="lg"
              bg={{ base: 'blue.50', _dark: 'blue.900/30' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:user-check" width={16} height={16} />
            </Flex>
          </Flex>

          <Flex
            align="center"
            justify="space-between"
            gap={2}
            rounded="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            px={3.5}
            py={2}
            shadow="xs"
          >
            <Box minW={0}>
              <HStack gap={1.5}>
                <Box h={2} w={2} rounded="full" bg="emerald.500" flexShrink={0} />
                <Text truncate fontSize="11px" fontWeight="semibold" color="fg.muted">
                  Desocupados
                </Text>
              </HStack>
              <Flex mt={0.5} align="baseline" gap={1.5}>
                <Text fontSize="sm" fontWeight="bold" fontVariantNumeric="tabular-nums" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                  {totalLivres}
                </Text>
                <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                  disponíveis
                </Text>
              </Flex>
            </Box>
            <Flex
              h={8}
              w={8}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="lg"
              bg={{ base: 'emerald.50', _dark: 'emerald.900/30' }}
              color={{ base: 'emerald.600', _dark: 'emerald.400' }}
            >
              <Icon icon="lucide:check-circle-2" width={16} height={16} />
            </Flex>
          </Flex>

          <Flex
            align="center"
            justify="space-between"
            gap={2}
            rounded="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            px={3.5}
            py={2}
            shadow="xs"
          >
            <Box minW={0}>
              <HStack gap={1.5}>
                <Box h={2} w={2} rounded="full" bg="amber.500" flexShrink={0} />
                <Text truncate fontSize="11px" fontWeight="semibold" color="fg.muted">
                  Indisponíveis
                </Text>
              </HStack>
              <Flex mt={0.5} align="baseline" gap={1.5}>
                <Text fontSize="sm" fontWeight="bold" fontVariantNumeric="tabular-nums" color={{ base: 'amber.600', _dark: 'amber.400' }}>
                  {totalManutencao}
                </Text>
                <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                  bloqueados
                </Text>
              </Flex>
            </Box>
            <Flex
              h={8}
              w={8}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="lg"
              bg={{ base: 'amber.50', _dark: 'amber.900/30' }}
              color={{ base: 'amber.600', _dark: 'amber.400' }}
            >
              <Icon icon="lucide:wrench" width={16} height={16} />
            </Flex>
          </Flex>
        </Grid>
      </Box>

      {/* Área Master-Detail: Enfermarias (Esquerda) e Leitos (Direita) */}
      <Grid
        minH={0}
        flex={1}
        alignContent={{ base: 'start', lg: 'stretch' }}
        overflowY={{ base: 'auto', lg: 'hidden' }}
        templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1.65fr)' }}
      >
        <chakra.section
          minH={0}
          borderBottomWidth={{ base: '1px', lg: '0' }}
          borderRightWidth={{ lg: '1px' }}
          borderColor="border.subtle"
          overflowY={{ lg: 'auto' }}
          aria-labelledby="enfermarias-titulo"
        >
          <Flex
            position="sticky"
            top={0}
            zIndex={10}
            align="center"
            justify="space-between"
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            px={5}
            py={3.5}
          >
            <Heading
              as="h2"
              id="enfermarias-titulo"
              display="flex"
              alignItems="center"
              gap={2}
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
            >
              <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                <Icon icon="lucide:layers" width={16} height={16} />
              </Box>
              Enfermarias
            </Heading>
            <Text fontSize="11px" fontWeight="medium" color="fg.muted">
              {enfermarias.length} {enfermarias.length === 1 ? 'setor' : 'setores'}
            </Text>
          </Flex>

          <chakra.ul listStyleType="none" m={0} p={0}>
            {enfermarias.map((item, idx) => {
              const ativa = item.id === selecionada?.id;
              const qtdLeitos = item.leitos.length;
              const pctOcupado =
                qtdLeitos > 0 ? Math.round((item.ocupados / qtdLeitos) * 100) : 0;

              return (
                <chakra.li
                  key={item.id}
                  borderTopWidth={idx > 0 ? '1px' : '0'}
                  borderColor="border.subtle"
                >
                  <chakra.button
                    type="button"
                    onClick={() => selecionar(item.id)}
                    aria-pressed={ativa}
                    display="flex"
                    w="full"
                    alignItems="center"
                    gap={4}
                    borderLeftWidth="4px"
                    borderLeftColor={ativa ? 'blue.600' : 'transparent'}
                    bg={ativa ? { base: 'blue.50', _dark: 'blue.950/30' } : 'transparent'}
                    px={5}
                    py={4}
                    textAlign="left"
                    cursor="pointer"
                    transition="all 0.15s"
                    _hover={ativa ? undefined : { bg: 'bg.subtle' }}
                    _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '-2px' }}
                  >
                    <Stack minW={0} flex={1} gap={2}>
                      <Flex align="center" justify="space-between" gap={2}>
                        <Text truncate fontSize="sm" fontWeight="bold" color="fg.primary">
                          {item.nome}
                        </Text>
                        <Badge
                          flexShrink={0}
                          rounded="md"
                          bg="bg.subtle"
                          px={2}
                          py={0.5}
                          fontSize="11px"
                          fontWeight="semibold"
                          fontVariantNumeric="tabular-nums"
                          color="fg.secondary"
                        >
                          {qtdLeitos} {qtdLeitos === 1 ? 'leito' : 'leitos'}
                        </Badge>
                      </Flex>

                      {/* Barra de progresso compacta de ocupação */}
                      {qtdLeitos > 0 && (
                        <Flex
                          aria-hidden="true"
                          h={1.5}
                          w="full"
                          overflow="hidden"
                          rounded="full"
                          bg="bg.muted"
                        >
                          <Box w={`${pctOcupado}%`} bg="blue.500" transition="all 0.2s" />
                        </Flex>
                      )}

                      <Flex flexWrap="wrap" gap={1.5} pt={0.5}>
                        <Badge
                          colorPalette="blue"
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          fontVariantNumeric="tabular-nums"
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                        >
                          <Box h={1.5} w={1.5} rounded="full" bg="blue.500" />
                          {item.ocupados} ocupados
                        </Badge>
                        <Badge
                          colorPalette="emerald"
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          fontVariantNumeric="tabular-nums"
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                        >
                          <Box h={1.5} w={1.5} rounded="full" bg="emerald.500" />
                          {item.livres} desocupados
                        </Badge>
                        {item.manutencao > 0 && (
                          <Badge
                            colorPalette="amber"
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="semibold"
                            fontVariantNumeric="tabular-nums"
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                          >
                            <Box h={1.5} w={1.5} rounded="full" bg="amber.500" />
                            {item.manutencao} indisponíveis
                          </Badge>
                        )}
                      </Flex>
                    </Stack>

                    <Box
                      flexShrink={0}
                      color={ativa ? { base: 'blue.600', _dark: 'blue.400' } : 'fg.muted'}
                      transform={ativa ? 'translateX(4px)' : undefined}
                      transition="transform 0.15s"
                    >
                      <Icon icon="lucide:chevron-right" width={20} height={20} />
                    </Box>
                  </chakra.button>
                </chakra.li>
              );
            })}
          </chakra.ul>
        </chakra.section>

        {selecionada ? (
          <LeitosEnfermaria key={selecionada.id} enfermaria={selecionada} />
        ) : (
          <Flex
            as="section"
            align="center"
            justify="center"
            bg="bg.canvas"
            p={6}
          >
            <EmptyState
              title="Selecione uma enfermaria"
              description="Os leitos da enfermaria selecionada aparecerão aqui."
              icon={<Icon icon="lucide:users" width={28} height={28} />}
            />
          </Flex>
        )}
      </Grid>
    </Flex>
  );
}

const situacoesLeito: Record<StatusLeito, SituacaoLeito> = {
  [StatusLeito.LIVRE]: {
    nome: 'Desocupado',
    palette: 'emerald',
    pontoBg: 'emerald.500',
    icone: 'lucide:bed',
    cardBorderColor: { base: 'slate.200', _dark: 'slate.800' },
    cardHoverBorderColor: { base: 'emerald.300', _dark: 'emerald.800' },
  },
  [StatusLeito.OCUPADO]: {
    nome: 'Ocupado',
    palette: 'blue',
    pontoBg: 'blue.500',
    icone: 'lucide:bed-double',
    cardBorderColor: { base: 'blue.200', _dark: 'blue.800' },
    cardHoverBorderColor: { base: 'blue.300', _dark: 'blue.700' },
  },
  [StatusLeito.EM_MANUTENCAO]: {
    nome: 'Em manutenção',
    palette: 'amber',
    pontoBg: 'amber.500',
    icone: 'lucide:wrench',
    cardBorderColor: { base: 'amber.200', _dark: 'amber.800' },
    cardHoverBorderColor: { base: 'amber.300', _dark: 'amber.700' },
  },
};

function LeitosEnfermaria({ enfermaria }: { enfermaria: Resumo }) {
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [internacoes, setInternacoes] = useState<Internacao[] | null>(null);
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
  const leitos = enfermaria.leitos.filter(
    (leito) =>
      leito.numero.toLocaleLowerCase('pt-BR').includes(termo) &&
      (!status || leito.status === status),
  );

  return (
    <Box
      as="section"
      minH={0}
      bg="bg.canvas"
      overflowY={{ lg: 'auto' }}
      aria-labelledby="leitos-titulo"
      display="flex"
      flexDirection="column"
    >
      <chakra.header
        position="sticky"
        top={0}
        zIndex={10}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        px={5}
        py={4}
      >
        <Stack gap={3.5}>
          <Flex flexWrap="wrap" align="center" justify="space-between" gap={3}>
            <Flex align="center" gap={3} minW={0}>
              <Flex
                h={10}
                w={10}
                flexShrink={0}
                align="center"
                justify="center"
                rounded="xl"
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
              >
                <Icon icon="lucide:layout-grid" width={20} height={20} />
              </Flex>
              <Box minW={0}>
                <Text fontSize="xs" fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  Leitos da enfermaria
                </Text>
                <Heading as="h2" id="leitos-titulo" truncate fontSize="md" fontWeight="bold" color="fg.primary">
                  {enfermaria.nome}
                </Heading>
              </Box>
            </Flex>

            <Badge
              role="status"
              colorPalette="blue"
              variant="subtle"
              rounded="full"
              px={2.5}
              py={0.5}
              fontSize="xs"
              fontWeight="semibold"
              display="inline-flex"
              alignItems="center"
              gap={1.5}
            >
              <Box h={1.5} w={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
              {leitos.length} de {enfermaria.leitos.length} leitos
            </Badge>
          </Flex>

          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
            <chakra.label display="block">
              <Text mb={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                Buscar leito
              </Text>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="search"
                  pl={10}
                  pr={3.5}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  fontSize="sm"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Nome ou número do leito"
                />
              </Box>
            </chakra.label>

            <chakra.label display="block">
              <Text mb={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                Status
              </Text>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:activity" width={16} height={16} />
                </Box>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    pl={10}
                    pr={8}
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    fontSize="sm"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="">Todos os status</option>
                    {Object.entries(situacoesLeito).map(([valor, situacao]) => (
                      <option key={valor} value={valor}>
                        {valor === StatusLeito.EM_MANUTENCAO ? 'Indisponível' : situacao.nome}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Box>
            </chakra.label>
          </Grid>
        </Stack>
      </chakra.header>

      {erro && (
        <Flex
          role="alert"
          m={4}
          align="center"
          gap={2.5}
          rounded="xl"
          borderWidth="1px"
          borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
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
        <Flex flex={1} align="center" justify="center" p={6}>
          <EmptyState
            title="Nenhum leito encontrado"
            description={
              enfermaria.leitos.length
                ? 'Tente outro termo ou status.'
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
          templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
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
                rounded="2xl"
                borderWidth="1px"
                borderColor={situacao.cardBorderColor}
                bg="bg.surface"
                p={4}
                shadow="xs"
                transition="all 0.15s"
                _hover={{ borderColor: situacao.cardHoverBorderColor }}
              >
                {/* Topo do Card do Leito */}
                <Flex align="flex-start" justify="space-between" gap={2.5}>
                  <Flex align="center" gap={2.5} minW={0}>
                    <Flex
                      h={9}
                      w={9}
                      flexShrink={0}
                      align="center"
                      justify="center"
                      rounded="xl"
                      bg={{ base: `${situacao.palette}.100`, _dark: `${situacao.palette}.900/30` }}
                      color={{ base: `${situacao.palette}.600`, _dark: `${situacao.palette}.400` }}
                    >
                      <Icon icon={situacao.icone} width={16} height={16} />
                    </Flex>
                    <Box minW={0}>
                      <Text truncate fontSize="sm" fontWeight="bold" color="fg.primary">
                        Leito {leito.numero}
                      </Text>
                      <Text truncate fontSize="11px" fontWeight="medium" color="fg.muted">
                        {enfermaria.nome}
                        {leito.quarto ? ` · ${leito.quarto.nome}` : ''}
                      </Text>
                    </Box>
                  </Flex>

                  <Badge
                    colorPalette={situacao.palette}
                    variant="subtle"
                    flexShrink={0}
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    fontVariantNumeric="tabular-nums"
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                  >
                    <Box h={1.5} w={1.5} rounded="full" bg={situacao.pontoBg} />
                    {leito.status_leito?.descricao ?? situacao.nome}
                  </Badge>
                </Flex>

                {/* Corpo do Card do Leito (Paciente ou Estado) */}
                {internacao ? (
                  <Box
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    p={3}
                  >
                    <Flex align="center" gap={2}>
                      <Box color={{ base: 'blue.600', _dark: 'blue.400' }} flexShrink={0}>
                        <Icon icon="lucide:user-round" width={16} height={16} />
                      </Box>
                      <Text truncate fontSize="sm" fontWeight="bold" color="fg.primary">
                        {internacao.paciente?.nome || 'Paciente sem nome informado'}
                      </Text>
                    </Flex>
                    <Flex mt={2} flexWrap="wrap" align="center" gap={1.5}>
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
                        display="inline-flex"
                        alignItems="center"
                        gap={1}
                      >
                        <Icon icon="lucide:file-text" width={12} height={12} />
                        Ficha nº {internacao.num_ficha}
                      </Badge>
                      {internacao.paciente?.numero_prontuario && (
                        <Badge
                          variant="outline"
                          rounded="md"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          px={2}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="medium"
                          color="fg.muted"
                        >
                          Pront. {internacao.paciente.numero_prontuario}
                        </Badge>
                      )}
                    </Flex>
                  </Box>
                ) : leito.status === StatusLeito.OCUPADO && !internacoes && !erro ? (
                  <Flex
                    align="center"
                    gap={2}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    p={3}
                  >
                    <Spinner size="xs" color="blue.600" />
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      Carregando paciente…
                    </Text>
                  </Flex>
                ) : (
                  <Flex
                    align="center"
                    gap={2}
                    rounded="xl"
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
  );
}
