'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { InterConsulta, StatusInterConsulta } from '@/types/internacao/interConsulta';
import { interConsultaService } from '@/services/interConsultaService';
import { InterConsultaViewModal } from './InterConsultaViewModal';
import { Pagination } from '@/components/Pagination';

interface InterConsultasPendentesModalProps {
  isOpen: boolean;
  onClose: () => void;
  especialidadeId: number;
  especialidadeNome: string;
}

function calcularIdade(dataNascimento: string): number {
  const hoje = new Date();
  const nascimento = new Date(dataNascimento);
  let idade = hoje.getFullYear() - nascimento.getFullYear();
  const mes = hoje.getMonth() - nascimento.getMonth();
  if (mes < 0 || (mes === 0 && hoje.getDate() < nascimento.getDate())) {
    idade--;
  }
  return idade;
}

export function InterConsultasPendentesModal({
  isOpen,
  onClose,
  especialidadeId,
  especialidadeNome,
}: InterConsultasPendentesModalProps) {
  const [interConsultas, setInterConsultas] = useState<InterConsulta[]>([]);
  const [loading, setLoading] = useState(false);
  const [interConsultaSelecionada, setInterConsultaSelecionada] = useState<number | null>(null);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  useEffect(() => {
    if (isOpen && especialidadeId) {
      setPaginaAtual(1);
      carregarInterConsultas(1);
    }
  }, [isOpen, especialidadeId]);

  const carregarInterConsultas = async (pagina: number) => {
    setLoading(true);
    try {
      const skip = (pagina - 1) * limit;
      const response = await interConsultaService.listarPorEspecialidade(
        especialidadeId,
        skip,
        limit,
        StatusInterConsulta.PENDENTE
      );
      setInterConsultas(response.items);
      setTotalPaginas(response.pages);
      setTotalRegistros(response.total);
    } catch (error: any) {
      toast.error('Erro ao carregar inter-consultas pendentes');
    } finally {
      setLoading(false);
    }
  };

  const handlePaginaChange = (novaPagina: number) => {
    setPaginaAtual(novaPagina);
    carregarInterConsultas(novaPagina);
  };

  const handleParecerRegistrado = () => {
    setInterConsultaSelecionada(null);
    carregarInterConsultas(paginaAtual);
  };

  if (!isOpen) return null;

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={50}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          color="fg.primary"
          rounded="md"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          shadow="xl"
          w="full"
          maxW="3xl"
          maxH="90vh"
          overflow="hidden"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Header */}
          <Flex
            align="center"
            justify="space-between"
            gap={4}
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            flexShrink={0}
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
                PARECERES PENDENTES • MEDDOCS
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Inter-Consultas Pendentes
              </Heading>
              <Text mt={0.5} fontSize="xs" color="fg.muted">
                <Text as="span" fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color={{ base: 'amber.600', _dark: 'amber.400' }}>
                  {totalRegistros}
                </Text>{' '}
                solicitação(ões) aguardando parecer • {especialidadeNome}
              </Text>
            </Box>
            <IconButton
              type="button"
              variant="outline"
              size="sm"
              h="30px"
              w="30px"
              minW="30px"
              onClick={onClose}
              aria-label="Fechar modal"
              rounded="sm"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.muted"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* Content */}
          <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
            {loading ? (
              <Flex align="center" justify="center" py={12}>
                <Spinner size="lg" color={{ base: 'brand.600', _dark: 'brand.400' }} />
              </Flex>
            ) : interConsultas.length === 0 ? (
              <VStack justify="center" py={12} textAlign="center" gap={1.5}>
                <Flex
                  w={12}
                  h={12}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
                  rounded="sm"
                  align="center"
                  justify="center"
                  mb={2}
                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                >
                  <Icon icon="lucide:check-circle" width={24} height={24} />
                </Flex>
                <Heading
                  as="h3"
                  fontSize="md"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Nenhuma inter-consulta pendente
                </Heading>
                <Text fontSize="xs" color="fg.muted">
                  Não há solicitações aguardando parecer no momento.
                </Text>
              </VStack>
            ) : (
              <Stack gap={3}>
                {interConsultas.map((ic) => {
                  const paciente = ic.internacao?.paciente;
                  return (
                    <Box
                      key={ic.id}
                      onClick={() => setInterConsultaSelecionada(ic.id)}
                      p={4}
                      bg="bg.subtle"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      _hover={{
                        borderColor: { base: 'brand.600', _dark: 'brand.400' },
                        bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
                      }}
                      cursor="pointer"
                      transition="all 0.15s"
                    >
                      <Flex align="flex-start" justify="space-between" gap={3}>
                        <Box flex="1" minW={0}>
                          {/* Paciente */}
                          {paciente && (
                            <Flex wrap="wrap" align="center" gap={2} mb={2}>
                              <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                                <Icon icon="lucide:user" width={15} height={15} />
                              </Box>
                              <Text fontSize="sm" fontWeight="700" color="fg.primary">
                                {paciente.nome}
                              </Text>
                              {paciente.data_nascimento && (
                                <Text
                                  fontFamily="mono"
                                  fontVariantNumeric="tabular-nums"
                                  fontSize="11px"
                                  color="fg.muted"
                                >
                                  {calcularIdade(paciente.data_nascimento)} anos
                                </Text>
                              )}
                              {ic.internacao?.leito && (
                                <Text
                                  fontFamily="mono"
                                  fontVariantNumeric="tabular-nums"
                                  fontSize="11px"
                                  color="fg.muted"
                                >
                                  • Leito {ic.internacao.leito.numero}
                                </Text>
                              )}
                            </Flex>
                          )}

                          {/* Tags */}
                          <HStack gap={2} mb={2} wrap="wrap">
                            <Badge
                              colorPalette="amber"
                              variant="subtle"
                              px={2}
                              py={0.5}
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              rounded="sm"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                            >
                              {ic.tipo_interconsulta}
                            </Badge>
                            {ic.acompanhamento_especializado && (
                              <Badge
                                colorPalette="brand"
                                variant="subtle"
                                px={2}
                                py={0.5}
                                fontFamily="mono"
                                fontSize="10px"
                                fontWeight="700"
                                rounded="sm"
                                textTransform="uppercase"
                                letterSpacing="0.08em"
                              >
                                Acompanhamento
                              </Badge>
                            )}
                          </HStack>

                          {/* Justificativa */}
                          <Text fontSize="xs" color="fg.secondary" lineClamp={2}>
                            {ic.orientacao_original}
                          </Text>

                          {/* Info */}
                          <HStack
                            gap={4}
                            mt={2.5}
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="10px"
                            color="fg.muted"
                          >
                            <HStack gap={1}>
                              <Icon icon="lucide:stethoscope" width={12} height={12} />
                              <Text>{ic.profissional_solicitante?.nome || 'N/A'}</Text>
                            </HStack>
                            <HStack gap={1}>
                              <Icon icon="lucide:clock" width={12} height={12} />
                              <Text>{new Date(ic.criado_em).toLocaleDateString('pt-BR')}</Text>
                            </HStack>
                          </HStack>
                        </Box>
                        <Box color="fg.muted" flexShrink={0}>
                          <Icon icon="lucide:chevron-right" width={18} height={18} />
                        </Box>
                      </Flex>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>

          {/* Paginação */}
          {!loading && totalRegistros > 0 && (
            <Box
              px={6}
              py={3.5}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              flexShrink={0}
            >
              <Pagination
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                totalRegistros={totalRegistros}
                onPageChange={handlePaginaChange}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      {/* Modal de detalhe/parecer */}
      {interConsultaSelecionada && (
        <InterConsultaViewModal
          isOpen={true}
          onClose={() => setInterConsultaSelecionada(null)}
          interConsultaId={interConsultaSelecionada}
          onParecerRegistrado={handleParecerRegistrado}
          onStatusAtualizado={handleParecerRegistrado}
        />
      )}
    </>
  );
}
