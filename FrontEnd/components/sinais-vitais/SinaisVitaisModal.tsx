import { useEffect, useId, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can, useCan } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { sinalVitalService, type SinalVital } from '@/services/sinalVitalService';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';
import { SinalVitalFormModal } from './SinalVitalFormModal';

const limite = 15;
const colunas = [
  'Data e hora',
  'Profissional',
  'Temp. (°C)',
  'FC (bpm)',
  'PAS (mmHg)',
  'PAD (mmHg)',
  'PAM (mmHg)',
  'FR (irpm)',
  'SpO₂ (%)',
  'Glicemia (mg/dL)',
  'Dor (0–10)',
  'Observações',
];

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

type NivelClinico = 'normal' | 'atencao' | 'alerta';

function avaliarTemp(valor: number): NivelClinico {
  if (valor >= 37.8 || valor < 35.0) return 'alerta';
  if (valor >= 37.3 || valor < 35.5) return 'atencao';
  return 'normal';
}

function avaliarFC(valor: number): NivelClinico {
  if (valor > 120 || valor < 50) return 'alerta';
  if (valor > 100 || valor < 60) return 'atencao';
  return 'normal';
}

function avaliarPAS(valor: number): NivelClinico {
  if (valor >= 160 || valor < 90) return 'alerta';
  if (valor >= 140 || valor < 100) return 'atencao';
  return 'normal';
}

function avaliarPAD(valor: number): NivelClinico {
  if (valor >= 100 || valor < 50) return 'alerta';
  if (valor >= 90 || valor < 60) return 'atencao';
  return 'normal';
}

function avaliarPAM(valor: number): NivelClinico {
  if (valor > 110 || valor < 65) return 'alerta';
  if (valor > 100 || valor < 70) return 'atencao';
  return 'normal';
}

function avaliarFR(valor: number): NivelClinico {
  if (valor > 24 || valor < 10) return 'alerta';
  if (valor > 20 || valor < 12) return 'atencao';
  return 'normal';
}

function avaliarSpO2(valor: number): NivelClinico {
  if (valor < 90) return 'alerta';
  if (valor < 94) return 'atencao';
  return 'normal';
}

function avaliarGlicemia(valor: number): NivelClinico {
  if (valor >= 200 || valor < 70) return 'alerta';
  if (valor >= 140) return 'atencao';
  return 'normal';
}

function avaliarDor(valor: number): NivelClinico {
  if (valor >= 7) return 'alerta';
  if (valor >= 4) return 'atencao';
  return 'normal';
}

function badgeEstilo(nivel: NivelClinico) {
  if (nivel === 'alerta') {
    return {
      bg: { base: 'rose.50', _dark: 'rose.950/40' },
      color: { base: 'rose.700', _dark: 'rose.400' },
      borderColor: { base: 'rose.200', _dark: 'rose.800/60' },
    };
  }
  if (nivel === 'atencao') {
    return {
      bg: { base: 'amber.50', _dark: 'amber.950/40' },
      color: { base: 'amber.700', _dark: 'amber.400' },
      borderColor: { base: 'amber.200', _dark: 'amber.800/60' },
    };
  }
  return {
    bg: 'bg.subtle',
    color: 'fg.primary',
    borderColor: 'border.subtle',
  };
}

function dotCor(nivel: NivelClinico) {
  if (nivel === 'alerta') return 'rose.500';
  if (nivel === 'atencao') return 'amber.500';
  return 'emerald.500';
}

function formatarDataHora(data: string, hora: string) {
  return {
    dataFormatada: data.split('-').reverse().join('/'),
    horaFormatada: hora.slice(0, 5),
  };
}

interface SinaisVitaisModalProps {
  internacaoId: number;
  pacienteNome: string;
  ativa: boolean;
  onClose: () => void;
}

export function SinaisVitaisModal(props: SinaisVitaisModalProps) {
  return (
    <Can permission="sinal_vital:pagina">
      <ConteudoSinaisVitais {...props} />
    </Can>
  );
}

function ConteudoSinaisVitais({ internacaoId, pacienteNome, ativa, onClose }: SinaisVitaisModalProps) {
  const titulo = useId();
  const podeConsultar = useCan({ permission: 'sinal_vital:ler' });
  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);
  const [novo, setNovo] = useState(false);
  const [resultado, setResultado] = useState<{
    chave: string;
    dados?: PaginatedResponse<SinalVital>;
    erro?: string;
  }>();
  const chave = `${internacaoId}/${pagina}/${revisao}`;
  const atual = podeConsultar && resultado?.chave === chave ? resultado : undefined;

  useEffect(() => {
    if (!podeConsultar) return;
    const controller = new AbortController();
    void sinalVitalService
      .listar(internacaoId, (pagina - 1) * limite, limite, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setResultado({ chave, dados });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResultado({
            chave,
            erro: getApiErrorMessage(error, 'Não foi possível carregar os registros.'),
          });
        }
      });
    return () => controller.abort();
  }, [internacaoId, pagina, chave, podeConsultar]);

  const registros = atual?.dados?.dados ?? [];
  const ultimo = registros[0];

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={70}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        p={{ base: 2, sm: 4 }}
        backdropFilter="blur(2px)"
      >
        <chakra.section
          role="dialog"
          aria-modal={novo ? undefined : true}
          aria-labelledby={titulo}
          inert={novo}
          display="flex"
          flexDirection="column"
          h="88vh"
          maxH="90vh"
          w="full"
          maxW="7xl"
          overflow="hidden"
          rounded="md"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          bg="bg.surface"
          color="fg.primary"
          shadow="xl"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Cabeçalho */}
          <Flex
            as="header"
            flexShrink={0}
            align="center"
            justify="space-between"
            gap={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            px={6}
            py={4}
          >
            <Box minW={0}>
              <Text
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={0.5}
              >
                MONITORAMENTO CLÍNICO • MEDDOCS
              </Text>
              <Flex flexWrap="wrap" align="center" gap={2.5}>
                <Heading
                  as="h2"
                  id={titulo}
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Sinais Vitais
                </Heading>
                {atual?.dados && (
                  <Badge
                    colorPalette="brand"
                    variant="subtle"
                    rounded="sm"
                    px={2}
                    py={0.5}
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    textTransform="uppercase"
                  >
                    <HStack gap={1.5}>
                      <Box h={1.5} w={1.5} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                      <Text as="span">
                        {atual.dados.total}{' '}
                        {atual.dados.total === 1 ? 'aferição' : 'aferições'}
                      </Text>
                    </HStack>
                  </Badge>
                )}
                {!ativa && (
                  <Badge
                    variant="subtle"
                    rounded="sm"
                    px={2}
                    py={0.5}
                    bg="bg.subtle"
                    color="fg.muted"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    textTransform="uppercase"
                  >
                    Internação encerrada
                  </Badge>
                )}
              </Flex>
              <Text mt={0.5} truncate fontSize="xs" color="fg.muted">
                Paciente:{' '}
                <Text as="span" fontWeight="600" color="fg.secondary">
                  {pacienteNome}
                </Text>
              </Text>
            </Box>

            <HStack gap={2} flexShrink={0}>
              {ativa && (
                <Can permission="sinal_vital:criar">
                  <Button
                    type="button"
                    onClick={() => setNovo(true)}
                    h="36px"
                    rounded="sm"
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    px={4}
                    fontSize="xs"
                    fontWeight="600"
                    color="white"
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                  >
                    <Icon icon="lucide:plus" width={15} height={15} />
                    Novo registro
                  </Button>
                </Can>
              )}
              <IconButton
                type="button"
                variant="outline"
                size="sm"
                h="30px"
                w="30px"
                minW="30px"
                rounded="sm"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.muted"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={onClose}
                aria-label="Fechar sinais vitais"
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Painel Resumo da Última Aferição */}
          {ultimo && (
            <Box
              flexShrink={0}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              px={6}
              py={3.5}
            >
              <Flex mb={2.5} flexWrap="wrap" align="center" justify="space-between" gap={2}>
                <HStack gap={2} flexWrap="wrap">
                  <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                    <Icon icon="lucide:activity" width={15} height={15} />
                  </Box>
                  <Text
                    as="span"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.secondary"
                  >
                    Última aferição exibida
                  </Text>
                  <Box
                    as="span"
                    rounded="sm"
                    bg="bg.surface"
                    px={2}
                    py={0.5}
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="10px"
                    fontWeight="500"
                    color="fg.muted"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    {formatarDataHora(ultimo.data_registro, ultimo.hora_registro).dataFormatada}{' '}
                    às {formatarDataHora(ultimo.data_registro, ultimo.hora_registro).horaFormatada}{' '}
                    • {ultimo.profissional.nome}
                  </Box>
                </HStack>

                {/* Legenda de Referência Visual */}
                <HStack gap={3} fontFamily="mono" fontSize="10px" fontWeight="500" color="fg.muted">
                  <HStack gap={1.5}>
                    <Box h={2} w={2} rounded="full" bg="emerald.500" />
                    <Text as="span">Dentro do esperado</Text>
                  </HStack>
                  <HStack gap={1.5}>
                    <Box h={2} w={2} rounded="full" bg="amber.500" />
                    <Text as="span">Atenção</Text>
                  </HStack>
                  <HStack gap={1.5}>
                    <Box h={2} w={2} rounded="full" bg="rose.500" />
                    <Text as="span">Crítico / Alerta</Text>
                  </HStack>
                </HStack>
              </Flex>

              <SimpleGrid columns={{ base: 2, sm: 4, lg: 7 }} gap={2}>
                {[
                  {
                    titulo: 'Pressão Arterial',
                    valor: `${ultimo.pas}/${ultimo.pad}`,
                    unidade: `mmHg (PAM ${decimal.format(Number(ultimo.pam))})`,
                    icone: 'lucide:gauge',
                    nivel:
                      avaliarPAS(ultimo.pas) === 'alerta' || avaliarPAD(ultimo.pad) === 'alerta'
                        ? ('alerta' as NivelClinico)
                        : avaliarPAS(ultimo.pas) === 'atencao' ||
                            avaliarPAD(ultimo.pad) === 'atencao'
                          ? ('atencao' as NivelClinico)
                          : ('normal' as NivelClinico),
                  },
                  {
                    titulo: 'Freq. Cardíaca',
                    valor: `${ultimo.frequencia_cardiaca}`,
                    unidade: 'bpm',
                    icone: 'lucide:heart-pulse',
                    nivel: avaliarFC(ultimo.frequencia_cardiaca),
                  },
                  {
                    titulo: 'Saturação O₂',
                    valor: `${ultimo.saturacao_o2}%`,
                    unidade: 'SpO₂',
                    icone: 'lucide:wind',
                    nivel: avaliarSpO2(ultimo.saturacao_o2),
                  },
                  {
                    titulo: 'Temperatura',
                    valor: `${decimal.format(Number(ultimo.temperatura))}°C`,
                    unidade: 'axilar',
                    icone: 'lucide:thermometer',
                    nivel: avaliarTemp(Number(ultimo.temperatura)),
                  },
                  {
                    titulo: 'Freq. Respiratória',
                    valor: `${ultimo.frequencia_respiratoria}`,
                    unidade: 'irpm',
                    icone: 'lucide:activity',
                    nivel: avaliarFR(ultimo.frequencia_respiratoria),
                  },
                  {
                    titulo: 'Glicemia Capilar',
                    valor: `${ultimo.glicemia}`,
                    unidade: 'mg/dL',
                    icone: 'lucide:droplet',
                    nivel: avaliarGlicemia(ultimo.glicemia),
                  },
                  {
                    titulo: 'Escala de Dor',
                    valor: `${ultimo.escala_dor}/10`,
                    unidade:
                      ultimo.escala_dor === 0
                        ? 'Sem dor'
                        : ultimo.escala_dor <= 3
                          ? 'Dor leve'
                          : ultimo.escala_dor <= 6
                            ? 'Dor moderada'
                            : 'Dor intensa',
                    icone: 'lucide:smile-plus',
                    nivel: avaliarDor(ultimo.escala_dor),
                  },
                ].map((card) => (
                  <Flex
                    key={card.titulo}
                    direction="column"
                    justify="space-between"
                    rounded="sm"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    px={3}
                    py={2}
                  >
                    <Flex align="center" justify="space-between" gap={1.5}>
                      <Text
                        truncate
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        {card.titulo}
                      </Text>
                      <Box h={2} w={2} flexShrink={0} rounded="full" bg={dotCor(card.nivel)} />
                    </Flex>
                    <Flex mt={1} align="baseline" gap={1.5}>
                      <Text
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="sm"
                        fontWeight="700"
                        color="fg.primary"
                      >
                        {card.valor}
                      </Text>
                      <Text
                        truncate
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="10px"
                        color="fg.muted"
                      >
                        {card.unidade}
                      </Text>
                    </Flex>
                  </Flex>
                ))}
              </SimpleGrid>
            </Box>
          )}

          {/* Corpo / Tabela de Histórico */}
          <Box minH={0} flex={1} overflow="auto">
            {!podeConsultar ? (
              <Text px={6} py={4} fontSize="xs" color="fg.muted">
                A consulta do histórico requer permissão de leitura dos sinais vitais.
              </Text>
            ) : !atual ? (
              <TableSkeleton rows={5} cols={colunas.length} />
            ) : atual.erro ? (
              <Box p={6}>
                <HStack
                  role="alert"
                  gap={3}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth="3px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                  px={4}
                  py={3}
                  fontSize="sm"
                  fontWeight="500"
                  color={{ base: 'rose.700', _dark: 'rose.400' }}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={18} height={18} />
                  </Box>
                  <Text as="span">{atual.erro}</Text>
                </HStack>
              </Box>
            ) : !atual.dados?.dados.length ? (
              <EmptyState
                title="Nenhum registro de sinais vitais"
                description="Os registros desta internação aparecerão aqui."
                icon={<Icon icon="lucide:heart-pulse" width={28} height={28} />}
              />
            ) : (
              <Table.Root size="sm" w="full" textAlign="left">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                >
                  <Table.Row bg="transparent">
                    {colunas.map((coluna) => (
                      <Table.ColumnHeader
                        key={coluna}
                        whiteSpace="nowrap"
                        px={4}
                        py={3}
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        color="fg.muted"
                        textTransform="uppercase"
                      >
                        {coluna}
                      </Table.ColumnHeader>
                    ))}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {atual.dados.dados.map((item) => {
                    const tempNum = Number(item.temperatura);
                    const pamNum = Number(item.pam);
                    const valores = [
                      {
                        texto: decimal.format(tempNum),
                        nivel: avaliarTemp(tempNum),
                      },
                      {
                        texto: item.frequencia_cardiaca,
                        nivel: avaliarFC(item.frequencia_cardiaca),
                      },
                      {
                        texto: item.pas,
                        nivel: avaliarPAS(item.pas),
                      },
                      {
                        texto: item.pad,
                        nivel: avaliarPAD(item.pad),
                      },
                      {
                        texto: decimal.format(pamNum),
                        nivel: avaliarPAM(pamNum),
                      },
                      {
                        texto: item.frequencia_respiratoria,
                        nivel: avaliarFR(item.frequencia_respiratoria),
                      },
                      {
                        texto: item.saturacao_o2,
                        nivel: avaliarSpO2(item.saturacao_o2),
                      },
                      {
                        texto: item.glicemia,
                        nivel: avaliarGlicemia(item.glicemia),
                      },
                      {
                        texto: item.escala_dor,
                        nivel: avaliarDor(item.escala_dor),
                      },
                    ];

                    return (
                      <Table.Row
                        key={item.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        transition="background 0.15s"
                        _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                      >
                        <Table.Cell
                          whiteSpace="nowrap"
                          px={4}
                          py={3}
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="xs"
                          fontWeight="500"
                          color="fg.primary"
                        >
                          <HStack gap={1.5} display="inline-flex">
                            <Box color="fg.muted" flexShrink={0}>
                              <Icon icon="lucide:clock" width={13} height={13} />
                            </Box>
                            <Text as="span">
                              {item.data_registro.split('-').reverse().join('/')}{' '}
                              {item.hora_registro.slice(0, 5)}
                            </Text>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px={4} py={3} fontSize="xs" fontWeight="500" color="fg.secondary">
                          {item.profissional.nome}
                        </Table.Cell>
                        {valores.map((metrica, indice) => {
                          const estilo = badgeEstilo(metrica.nivel);
                          return (
                            <Table.Cell key={colunas[indice + 2]} px={4} py={3}>
                              <Flex
                                as="span"
                                display="inline-flex"
                                align="center"
                                gap={1.5}
                                rounded="sm"
                                borderWidth="1px"
                                px={2}
                                py={0.5}
                                fontFamily="mono"
                                fontSize="xs"
                                fontWeight="600"
                                fontVariantNumeric="tabular-nums"
                                bg={estilo.bg}
                                color={estilo.color}
                                borderColor={estilo.borderColor}
                              >
                                <Box h={1.5} w={1.5} rounded="full" bg={dotCor(metrica.nivel)} />
                                {metrica.texto}
                              </Flex>
                            </Table.Cell>
                          );
                        })}
                        <Table.Cell
                          minW="192px"
                          maxW="xs"
                          whiteSpace="pre-wrap"
                          wordBreak="break-word"
                          px={4}
                          py={3}
                          fontSize="xs"
                          color="fg.muted"
                        >
                          {item.observacoes || '—'}
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {atual?.dados && atual.dados.total > 0 && (
            <Box
              as="footer"
              px={6}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
            >
              <Pagination
                paginaAtual={pagina}
                totalPaginas={atual.dados.total_paginas}
                totalRegistros={atual.dados.total}
                onPageChange={setPagina}
              />
            </Box>
          )}
        </chakra.section>
      </Flex>

      {novo && (
        <SinalVitalFormModal
          internacaoId={internacaoId}
          pacienteNome={pacienteNome}
          onClose={() => setNovo(false)}
          onSaved={() => {
            setNovo(false);
            setPagina(1);
            setRevisao((valor) => valor + 1);
          }}
        />
      )}
    </>
  );
}
