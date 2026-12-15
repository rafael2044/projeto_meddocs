'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  SimpleGrid,
  Spinner,
  Text,
} from '@chakra-ui/react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import { fichaExameService } from '@/services/fichaExameService';
import { FichaExame, StatusFichaExame, ModalidadeExame } from '@/types/assistencial/fichaExame';
import { maskCPF, maskCartaoSUS, maskTelefone } from '@/utils/masks';
import { formatarEndereco } from '@/utils/endereco';

interface FichaExameViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fichaId: number | null;
}

export function FichaExameViewModal({ isOpen, onClose, fichaId }: FichaExameViewModalProps) {
  const [ficha, setFicha] = useState<FichaExame | null>(null);
  const [loading, setLoading] = useState(true);
  const componentRef = useRef<HTMLDivElement>(null);

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Ficha_Exame_${ficha?.paciente?.nome?.replace(/\s+/g, '_') || 'Doc'}_Ficha${ficha?.num_ficha || ''}`,
    onBeforePrint: () => {
      toast.success('Preparando documento...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Documento pronto para impressão/PDF!', { id: 'pdf-toast' });
    }
  });

  useEffect(() => {
    if (isOpen && fichaId) {
      setLoading(true);
      fichaExameService.get_by_id(fichaId)
        .then(data => setFicha(data))
        .catch(() => toast.error('Erro ao carregar ficha.'))
        .finally(() => setLoading(false));
    }
  }, [isOpen, fichaId]);

  const formatarData = (data?: string) => {
    if (!data) return '--/--/----';
    return new Date(data).toLocaleDateString('pt-BR');
  };

  const formatarDataHora = (data?: string) => {
    if (!data) return '--/--/---- --:--';
    return new Date(data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };

  const calcularIdade = (dataStr?: string) => {
    if (!dataStr) return '___';
    const hoje = new Date();
    const nascimento = new Date(dataStr);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const m = hoje.getMonth() - nascimento.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) idade--;
    return `${idade} anos`;
  };

  const statusLabels: Record<StatusFichaExame, string> = {
    ABERTA: 'Aberta',
    EM_ANDAMENTO: 'Em Andamento',
    LAUDO_EMITIDO: 'Laudo Emitido',
    FINALIZADA: 'Finalizada',
    CANCELADA: 'Cancelada',
  };

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'CLINICSMART';
  const clinicName = process.env.NEXT_PUBLIC_CLINIC_NAME;

  if (!isOpen) return null;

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
      <style>{`
        @media print {
          @page { margin: 5mm; size: A4; }
          body { background: white !important; -webkit-print-color-adjust: exact; }
        }
      `}</style>

      <Flex
        position="fixed"
        inset="0"
        zIndex={70}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p="4"
        color={swissFgPrimary}
        overflow="hidden"
        _print={{ p: 0, bg: 'white' }}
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
          maxW="5xl"
          h="92vh"
          direction="column"
          overflow="hidden"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
          _print={{
            shadow: 'none',
            borderWidth: '0',
            borderTopWidth: '0',
            rounded: 'none',
            w: 'full',
            maxW: 'none',
            h: 'auto',
            overflow: 'visible',
          }}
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
            _print={{ display: 'none' }}
          >
            <Box>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
                mb={1}
              >
                CENTRAL DE EXAMES • MEDDOCS
              </Text>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading
                  as="h2"
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  color={swissFgPrimary}
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Ficha de Exame
                </Heading>
                {ficha && (
                  <Badge
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    color={swissAccent}
                    rounded="sm"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    fontFamily="mono"
                  >
                    FICHA #{ficha.num_ficha}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Visualização do documento para impressão
              </Text>
            </Box>
            <IconButton
              type="button"
              aria-label="Fechar"
              title="Fechar"
              size="xs"
              h="30px"
              w="30px"
              variant="ghost"
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ color: swissFgPrimary, bg: swissSubtle }}
              rounded="sm"
              onClick={onClose}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* ÁREA DO DOCUMENTO */}
          <Box
            p={{ base: 4, sm: 8 }}
            overflowY="auto"
            bg={swissSubtle}
            flex="1"
            display="flex"
            justifyContent="center"
            alignItems="flex-start"
            _print={{ p: 0, bg: 'white', overflow: 'visible' }}
          >
            {loading ? (
              <Flex align="center" justify="center" h="64">
                <Spinner size="lg" color="brand.600" borderWidth="3px" />
              </Flex>
            ) : !ficha ? (
              <Box textAlign="center" py="12" color="fg.muted">
                Ficha não encontrada.
              </Box>
            ) : (
              <Box
                w="fit-content"
                shadow="2xl"
                borderWidth="1px"
                borderColor="slate.200"
                _print={{ w: 'full', shadow: 'none', borderWidth: '0' }}
              >
                {/* DOCUMENTO MANTIDO INTACTO */}
                <Box
                  ref={componentRef}
                  bg="white"
                  color="black"
                  p={{ base: 4, sm: 6 }}
                  shadow="sm"
                  borderWidth="1px"
                  borderColor="slate.300"
                  w="210mm"
                  minH="297mm"
                  h="fit-content"
                  fontSize="xs"
                  fontFamily="body"
                  lineHeight="tight"
                  _print={{
                    fontSize: '11px',
                    shadow: 'none',
                    borderWidth: '0',
                    p: 0,
                    m: 0,
                  }}
                >
                  <Flex
                    borderWidth="2px"
                    borderColor="black"
                    w="full"
                    direction="column"
                    h="full"
                    minH="275mm"
                    bg="white"
                  >
                    {/* 1. CABECALHO E IDENTIFICACAO INSTITUCIONAL */}
                    <Flex borderBottomWidth="2px" borderColor="black" flexShrink={0}>
                      <Flex w="50%" p="2" borderRightWidth="2px" borderColor="black" direction="column" justify="center">
                        <Text as="h1" fontWeight="bold" fontSize="lg" textTransform="uppercase">
                          {clinicName || appName}
                        </Text>
                        <Text fontSize="10px" fontWeight="bold">
                          FICHA DE EXAME
                        </Text>
                      </Flex>
                      <SimpleGrid w="50%" p="2" columns={2} gap="1" fontSize="11px">
                        <Box>Nº Prontuario: <b>{ficha.paciente?.numero_prontuario || ficha.paciente?.id || 'N/A'}</b></Box>
                        <Box>Nº da Ficha: <b>{ficha.num_ficha}</b></Box>
                        <Box>Data Abertura: <b>{formatarData(ficha.data_abertura)}</b></Box>
                        <Box>Status: <b>{statusLabels[ficha.status]}</b></Box>
                      </SimpleGrid>
                    </Flex>

                    {/* 2. IDENTIFICACAO DO CLIENTE (PACIENTE) */}
                    <Flex direction="column" borderBottomWidth="2px" borderColor="black" flexShrink={0}>
                      <Flex borderBottomWidth="1px" borderColor="black" bg="gray.100" _print={{ bg: 'gray.100' }}>
                        <Box w="50%" p="1" borderRightWidth="1px" borderColor="black">
                          Nome: <Box as="b" textTransform="uppercase">{ficha.paciente?.nome || '___'}</Box>
                        </Box>
                        <Box w="16.666%" p="1" borderRightWidth="1px" borderColor="black">
                          Idade: <b>{calcularIdade(ficha.paciente?.data_nascimento)}</b>
                        </Box>
                        <Box w="16.666%" p="1" borderRightWidth="1px" borderColor="black">
                          Nasc.: <b>{formatarData(ficha.paciente?.data_nascimento)}</b>
                        </Box>
                        <Box w="16.666%" p="1">
                          Sexo: <b>{ficha.paciente?.sexo || '___'}</b>
                        </Box>
                      </Flex>
                      <Flex borderBottomWidth="1px" borderColor="black">
                        <Box w="33.333%" p="1" borderRightWidth="1px" borderColor="black">
                          CPF: <b>{maskCPF(ficha.paciente?.cpf || '') || 'Nao informado'}</b>
                        </Box>
                        <Box w="33.333%" p="1" borderRightWidth="1px" borderColor="black">
                          Cartao SUS: <b>{maskCartaoSUS(ficha.paciente?.cartao_sus || '') || 'N/A'}</b>
                        </Box>
                        <Box w="33.333%" p="1">
                          Prontuario: <b>{ficha.paciente?.numero_prontuario || 'N/A'}</b>
                        </Box>
                      </Flex>
                      <Flex borderBottomWidth="1px" borderColor="black">
                        <Box w="full" p="1">
                          Endereço: <Box as="b" textTransform="uppercase">{formatarEndereco(ficha.paciente) || 'N/A'}</Box>
                        </Box>
                      </Flex>
                      <Flex>
                        <Box w="50%" p="1" borderRightWidth="1px" borderColor="black">
                          Telefone: <b>{maskTelefone(ficha.paciente?.telefone || '') || 'N/A'}</b>
                        </Box>
                        <Box w="50%" p="1">
                          Responsavel: <b>____________________________</b>
                        </Box>
                      </Flex>
                    </Flex>

                    {/* 3. IDENTIFICACAO DO ATENDIMENTO / EXAME */}
                    <Flex direction="column" borderBottomWidth="2px" borderColor="black" bg="gray.50" _print={{ bg: 'gray.50' }} flexShrink={0}>
                      <Box
                        fontWeight="bold"
                        p="1"
                        borderBottomWidth="1px"
                        borderColor="black"
                        bg="gray.200"
                        _print={{ bg: 'gray.200' }}
                        textTransform="uppercase"
                        textAlign="center"
                        fontSize="10px"
                        letterSpacing="widest"
                      >
                        Identificacao do Exame
                      </Box>
                      <Flex borderBottomWidth="1px" borderColor="black" textAlign="center">
                        <Box flex="1" p="1" borderRightWidth="1px" borderColor="black">
                          Dt. Solicitacao: <b>{formatarDataHora(ficha.data_abertura)}</b>
                        </Box>
                        <Box flex="1" p="1" borderRightWidth="1px" borderColor="black">
                          Dt. Execucao: <b>{formatarDataHora(ficha.data_inicio_exame)}</b>
                        </Box>
                        <Box flex="1" p="1">
                          Dt. Finalizacao: <b>{formatarDataHora(ficha.data_finalizacao)}</b>
                        </Box>
                      </Flex>
                      <Flex borderBottomWidth="1px" borderColor="black">
                        <Box w="33.333%" p="1" borderRightWidth="1px" borderColor="black">
                          Tipo de Exame: <Box as="b" textTransform="uppercase">{ficha.tipo_exame?.nome || '___'}</Box>
                        </Box>
                        <Box w="33.333%" p="1" borderRightWidth="1px" borderColor="black">
                          Exame: <Box as="b" textTransform="uppercase">{ficha.exame?.nome || '___'}</Box>
                        </Box>
                        <Box w="33.333%" p="1">
                          Especialidade: <Box as="b" textTransform="uppercase">{ficha.especialidade?.nome || 'N/A'}</Box>
                        </Box>
                      </Flex>
                      <Flex>
                        <Box w="50%" p="1" borderRightWidth="1px" borderColor="black">
                          Profissional: <Box as="b" textTransform="uppercase">Dr(a). {ficha.profissional?.nome || '___'}</Box>
                        </Box>
                        <Box w="25%" p="1" borderRightWidth="1px" borderColor="black">
                          Modalidade: <Box as="b" textTransform="uppercase">{ficha.modalidade || 'PARTICULAR'}</Box>
                        </Box>
                        <Box w="25%" p="1">
                          Valor: <b>{ficha.modalidade === ModalidadeExame.SUS ? 'Gratuito' : `R$ ${Number(ficha.valor || 0).toFixed(2).replace('.', ',')}`}</b>
                        </Box>
                      </Flex>
                    </Flex>

                    {/* 4. PROCEDIMENTOS E EXAMES SOLICITADOS */}
                    <Flex direction="column" borderBottomWidth="2px" borderColor="black" flex="1" minH="100px">
                      <Box
                        fontWeight="bold"
                        p="1"
                        borderBottomWidth="1px"
                        borderColor="black"
                        bg="gray.200"
                        _print={{ bg: 'gray.200' }}
                        textTransform="uppercase"
                        textAlign="center"
                        fontSize="10px"
                        letterSpacing="widest"
                      >
                        Procedimentos e Exames Solicitados
                      </Box>
                      <Box p="2" flex="1">
                        <Box mb="2">
                          <Text as="span" fontWeight="bold" fontSize="10px" textTransform="uppercase">
                            Indicacao Clinica:
                          </Text>
                          <Text mt="1" whiteSpace="pre-wrap">
                            {ficha.indicacao_clinica || (
                              <Box as="span" color="gray.400" fontStyle="italic">
                                Nenhuma indicacao registrada...
                              </Box>
                            )}
                          </Text>
                        </Box>
                        <Box mb="2">
                          <Text as="span" fontWeight="bold" fontSize="10px" textTransform="uppercase">
                            Observacoes:
                          </Text>
                          <Text mt="1" whiteSpace="pre-wrap">
                            {ficha.observacoes || (
                              <Box as="span" color="gray.400" fontStyle="italic">
                                Nenhuma observacao...
                              </Box>
                            )}
                          </Text>
                        </Box>
                      </Box>
                    </Flex>

                    {/* 6. ENCERRAMENTO, VALIDACAO E ASSINATURAS */}
                    <Flex direction="column" flexShrink={0} mt="auto">
                      <Flex borderBottomWidth="1px" borderColor="black" fontSize="10px">
                        <Box w="50%" p="1" borderRightWidth="1px" borderColor="black">
                          Encaminhamento: <b>____________________________</b>
                        </Box>
                        <Box w="50%" p="1">
                          Operador: <b>____________________________</b>
                        </Box>
                      </Flex>
                      <Flex direction={{ base: 'column', sm: 'row' }}>
                        <Flex
                          w={{ base: 'full', sm: '50%' }}
                          p="4"
                          pt="10"
                          direction="column"
                          align="center"
                          justify="flex-end"
                          textAlign="center"
                          borderBottomWidth={{ base: '1px', sm: '0' }}
                          borderRightWidth={{ base: '0', sm: '1px' }}
                          borderColor="black"
                        >
                          <Box w="75%" borderTopWidth="1px" borderColor="black" mb="1" />
                          <Text fontWeight="bold" fontSize="11px">
                            ASSINATURA DO CLIENTE / RESPONSÁVEL
                          </Text>
                        </Flex>
                        <Flex
                          w={{ base: 'full', sm: '50%' }}
                          p="4"
                          pt="10"
                          direction="column"
                          align="center"
                          justify="flex-end"
                          textAlign="center"
                          bg="gray.50"
                          _print={{ bg: 'gray.50' }}
                        >
                          <Box w="75%" borderTopWidth="1px" borderColor="black" mb="1" />
                          <Text fontWeight="bold" fontSize="11px" textTransform="uppercase">
                            Dr(a). {ficha.profissional?.nome || '____________________________'}
                          </Text>
                          <Text fontSize="10px">
                            {ficha.profissional?.registro_conselho || 'CR: ________'}
                          </Text>
                        </Flex>
                      </Flex>
                    </Flex>
                  </Flex>

                  <Flex mt="2" fontSize="9px" color="gray.500" justify="space-between">
                    <Text as="span">Documento gerado por: Sistema {appName}</Text>
                    <Text as="span">Data/Hora impressao: {new Date().toLocaleString('pt-BR')}</Text>
                  </Flex>
                </Box>
              </Box>
            )}
          </Box>

          {/* RODAPÉ EDITORIAL */}
          <Flex
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            wrap="wrap"
            align="center"
            justify="space-between"
            flexShrink={0}
            gap={3}
            _print={{ display: 'none' }}
          >
            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
              {ficha ? `FORMATO A4 • FICHA #${ficha.num_ficha}` : 'FORMATO A4 • IMPRESSÃO'}
            </Text>
            <Flex gap={2}>
              <Button
                type="button"
                variant="outline"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgSecondary}
                rounded="sm"
                h="36px"
                px={4}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={onClose}
              >
                Fechar
              </Button>
              <Button
                type="button"
                bg={swissInk}
                _hover={{ bg: swissInkHover }}
                color="white"
                rounded="sm"
                h="36px"
                px={5}
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                gap={1.5}
                cursor="pointer"
                onClick={() => gerarPDF()}
              >
                <Icon icon="lucide:printer" width={14} height={14} />
                Imprimir Ficha
              </Button>
            </Flex>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
