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
        bg="rgba(0, 0, 0, 0.5)"
        backdropFilter="blur(4px)"
        p={4}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="3xl"
          maxH="85vh"
          overflow="hidden"
        >
          {/* Header */}
          <Flex
            align="center"
            justify="space-between"
            p={6}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.2)' }}
            flexShrink={0}
          >
            <HStack gap={3}>
              <Flex
                p={2}
                bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.3)' }}
                rounded="xl"
                color="amber.600"
              >
                <Icon icon="lucide:bell-ring" width={24} height={24} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
                  Inter-Consultas Pendentes
                </Heading>
                <Text fontSize="xs" color="fg.muted">
                  {totalRegistros} solicitação(ões) aguardando parecer • {especialidadeNome}
                </Text>
              </Box>
            </HStack>
            <IconButton
              type="button"
              variant="ghost"
              onClick={onClose}
              aria-label="Fechar modal"
              rounded="lg"
              color="fg.muted"
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          {/* Content */}
          <Box flex="1" overflowY="auto" p={6}>
            {loading ? (
              <Flex align="center" justify="center" py={12}>
                <Spinner size="lg" color="amber.600" />
              </Flex>
            ) : interConsultas.length === 0 ? (
              <VStack justify="center" py={12} textAlign="center" gap={1}>
                <Flex
                  w={16}
                  h={16}
                  bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.2)' }}
                  rounded="2xl"
                  align="center"
                  justify="center"
                  mb={3}
                  color="emerald.500"
                >
                  <Icon icon="lucide:check-circle" width={32} height={32} />
                </Flex>
                <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.secondary">
                  Nenhuma inter-consulta pendente
                </Heading>
                <Text fontSize="sm" color="fg.muted">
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
                      bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ borderColor: { base: 'amber.300', _dark: 'amber.700' }, shadow: 'md' }}
                      cursor="pointer"
                      transition="all 0.15s"
                    >
                      <Flex align="flex-start" justify="space-between" gap={3}>
                        <Box flex="1">
                          {/* Paciente */}
                          {paciente && (
                            <Flex wrap="wrap" align="center" gap={2} mb={2}>
                              <Box color="blue.500">
                                <Icon icon="lucide:user" width={16} height={16} />
                              </Box>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                                {paciente.nome}
                              </Text>
                              {paciente.data_nascimento && (
                                <Text fontSize="xs" color="fg.muted">
                                  {calcularIdade(paciente.data_nascimento)} anos
                                </Text>
                              )}
                              {ic.internacao?.leito && (
                                <Text fontSize="xs" color="fg.muted">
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
                              fontSize="0.625rem"
                              fontWeight="bold"
                              rounded="sm"
                              textTransform="uppercase"
                              letterSpacing="widest"
                            >
                              {ic.tipo_interconsulta}
                            </Badge>
                            {ic.acompanhamento_especializado && (
                              <Badge
                                colorPalette="blue"
                                variant="subtle"
                                px={2}
                                py={0.5}
                                fontSize="0.625rem"
                                fontWeight="bold"
                                rounded="sm"
                                textTransform="uppercase"
                                letterSpacing="widest"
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
                          <HStack gap={4} mt={2} fontSize="0.625rem" color="fg.muted">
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
                        <Box color="slate.300">
                          <Icon icon="lucide:chevron-right" width={20} height={20} />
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
              py={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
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
