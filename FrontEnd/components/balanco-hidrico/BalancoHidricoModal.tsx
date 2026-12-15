'use client';

import { useEffect, useId, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can, useCan } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { TableSkeleton } from '@/components/Skeleton';
import {
  balancoHidricoService,
  type BalancoHidricoResponse,
} from '@/services/balancoHidricoService';
import { getApiErrorMessage } from '@/utils/apiError';
import { BalancoHidricoFormulario } from './BalancoHidricoFormulario';
import { BalancoTabela, BalancoTotais } from './BalancoHidricoRegistros';

const limite = 15;

interface BalancoHidricoModalProps {
  internacaoId: number;
  pacienteNome: string;
  ativa: boolean;
  onClose: () => void;
}

export function BalancoHidricoModal(props: BalancoHidricoModalProps) {
  return (
    <Can permission="balanco_hidrico:pagina">
      <ConteudoBalancoHidrico {...props} />
    </Can>
  );
}

function ConteudoBalancoHidrico({ internacaoId, pacienteNome, ativa, onClose }: BalancoHidricoModalProps) {
  const titulo = useId();
  const podeConsultar = useCan({ permission: 'balanco_hidrico:ler' });
  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);
  const [novo, setNovo] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [resultado, setResultado] = useState<{
    chave: string;
    dados?: BalancoHidricoResponse;
    erro?: string;
  }>();
  const chave = `${internacaoId}/${pagina}/${revisao}`;
  const atual = podeConsultar && resultado?.chave === chave ? resultado : undefined;

  useEffect(() => {
    if (!podeConsultar) return;
    const controller = new AbortController();
    void balancoHidricoService
      .listar(internacaoId, (pagina - 1) * limite, limite, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setResultado({ chave, dados });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResultado({
            chave,
            erro: getApiErrorMessage(
              error,
              'Não foi possível carregar o balanço hídrico.',
            ),
          });
        }
      });
    return () => controller.abort();
  }, [internacaoId, pagina, chave, podeConsultar]);

  const dados = atual?.dados;

  return (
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
      <Flex
        as="section"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        direction="column"
        h="88vh"
        maxH="90vh"
        w="full"
        maxW="6xl"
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
          flexWrap="wrap"
          align="center"
          justify="space-between"
          gap={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          px={{ base: 4, sm: 6 }}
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
              CONTROLE HÍDRICO • MEDDOCS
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
                {novo ? 'Novo Balanço Hídrico' : 'Balanço Hídrico'}
              </Heading>
              {!novo && dados && (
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
                      {dados.total} {dados.total === 1 ? 'registro' : 'registros'}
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

          {!novo && (
            <HStack gap={2} flexShrink={0}>
              {ativa && (
                <Can permission="balanco_hidrico:criar">
                  <Button
                    type="button"
                    h="36px"
                    rounded="sm"
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    px={4}
                    fontSize="xs"
                    fontWeight="600"
                    color="white"
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                    onClick={() => {
                      setMensagem('');
                      setNovo(true);
                    }}
                  >
                    <Icon icon="lucide:plus" width={15} height={15} />
                    Novo balanço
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
                aria-label="Fechar balanço hídrico"
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </HStack>
          )}
        </Flex>

        {novo ? (
          <BalancoHidricoFormulario
            internacaoId={internacaoId}
            onCancel={() => setNovo(false)}
            onSaved={(quantidade) => {
              setPagina(1);
              setRevisao((valor) => valor + 1);
              setMensagem(
                quantidade === 1
                  ? 'Registro salvo.'
                  : `${quantidade} registros salvos.`,
              );
              setNovo(false);
            }}
          />
        ) : (
          <>
            {mensagem && (
              <Box mx={{ base: 4, sm: 6 }} mt={4} flexShrink={0}>
                <HStack
                  as="p"
                  role="status"
                  gap={2}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth="3px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
                  borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
                  px={3.5}
                  py={2.5}
                  fontSize="xs"
                  fontWeight="600"
                  color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:check-circle-2" width={16} height={16} />
                  </Box>
                  <Text as="span">{mensagem}</Text>
                </HStack>
              </Box>
            )}

            {dados && (
              <Box
                flexShrink={0}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={{ base: 4, sm: 6 }}
                py={4}
              >
                <Stack gap={2.5}>
                  <Flex align="center" justify="space-between" gap={2}>
                    <HStack gap={2}>
                      <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        <Icon icon="lucide:bar-chart-3" width={15} height={15} />
                      </Box>
                      <Heading
                        as="h3"
                        fontSize="sm"
                        fontWeight="700"
                        letterSpacing="-0.02em"
                        color="fg.primary"
                        style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                      >
                        Totais da internação
                      </Heading>
                    </HStack>
                    <HStack
                      display={{ base: 'none', sm: 'flex' }}
                      gap={3}
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="500"
                      color="fg.muted"
                    >
                      <HStack gap={1.5}>
                        <Box h={2} w={2} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                        <Text as="span">Entradas (Ganhos)</Text>
                      </HStack>
                      <HStack gap={1.5}>
                        <Box h={2} w={2} rounded="full" bg="rose.500" />
                        <Text as="span">Saídas (Perdas)</Text>
                      </HStack>
                    </HStack>
                  </Flex>
                  <BalancoTotais
                    ganhos={dados.resumo.total_ganhos}
                    perdas={dados.resumo.total_perdas}
                    saldo={dados.resumo.saldo_hidrico}
                  />
                </Stack>
              </Box>
            )}

            <Box minH={0} flex={1} overflowY="auto">
              {!podeConsultar ? (
                <Text px={{ base: 4, sm: 6 }} py={4} fontSize="xs" color="fg.muted">
                  A consulta do histórico e dos totais requer permissão de leitura do balanço hídrico.
                </Text>
              ) : !atual ? (
                <TableSkeleton rows={5} cols={9} />
              ) : atual.erro ? (
                <Stack gap={3} px={{ base: 4, sm: 6 }} py={6}>
                  <HStack
                    as="p"
                    role="alert"
                    gap={2.5}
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
                  <Box>
                    <Button
                      type="button"
                      h="36px"
                      rounded="sm"
                      bg={{ base: 'brand.600', _dark: 'brand.500' }}
                      px={4}
                      fontSize="xs"
                      fontWeight="600"
                      color="white"
                      _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                      onClick={() => setRevisao((valor) => valor + 1)}
                    >
                      <Icon icon="lucide:rotate-ccw" width={15} height={15} />
                      Tentar novamente
                    </Button>
                  </Box>
                </Stack>
              ) : dados ? (
                <BalancoTabela registros={dados.dados} />
              ) : null}
            </Box>

            {dados && dados.total_paginas > 1 && (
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
                  totalPaginas={dados.total_paginas}
                  totalRegistros={dados.total}
                  onPageChange={setPagina}
                />
              </Box>
            )}
          </>
        )}
      </Flex>
    </Flex>
  );
}
