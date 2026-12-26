'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Text,
} from '@chakra-ui/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import type { LaudoAih, StatusLaudoAih } from '@/types/internacao/laudoAih';
import { laudoAihService } from '@/services/laudoAihService';
import { exportToPDF } from '@/utils/pdfExport';
import { getApiErrorMessage } from '@/utils/apiError';
import { LaudoAihDocumentoA4 } from './LaudoAihDocumentoA4';

interface LaudoAihViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  laudo?: LaudoAih | null;
  laudoId?: number | null;
}

const STATUS_BADGE: Record<StatusLaudoAih, { label: string; colorPalette: string }> = {
  SOLICITADA: { label: 'Solicitada', colorPalette: 'amber' },
  INTERNADA: { label: 'Internada', colorPalette: 'green' },
  CANCELADA: { label: 'Cancelada', colorPalette: 'red' },
};

export function LaudoAihViewModal({
  isOpen,
  onClose,
  laudo,
  laudoId,
}: LaudoAihViewModalProps) {
  const [dados, setDados] = useState<LaudoAih | null>(laudo ?? null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const componentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const idAlvo = laudoId ?? laudo?.id ?? null;
    const completo = Boolean(laudo && laudo.paciente && laudo.medico_solicitante);

    if (completo && laudo) {
      setDados(laudo);
      setErro('');
      setCarregando(false);
      return;
    }

    if (!idAlvo) {
      setDados(laudo ?? null);
      setCarregando(false);
      return;
    }

    let ativo = true;
    setCarregando(true);
    setErro('');
    laudoAihService
      .obterPorId(idAlvo)
      .then((res) => {
        if (ativo) setDados(res);
      })
      .catch((error) => {
        if (ativo) setErro(getApiErrorMessage(error, 'Erro ao carregar Laudo AIH.'));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [isOpen, laudo, laudoId]);

  const imprimir = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Laudo_AIH_${dados?.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`,
  });

  const baixarPDF = async () => {
    if (!componentRef.current || !dados) return;
    setIsDownloading(true);
    const toastId = toast.loading('Gerando arquivo PDF...');
    try {
      const fileName = `Laudo_AIH_${dados.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`;
      await exportToPDF(componentRef.current, fileName);
      toast.success('Download concluído!', { id: toastId });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao gerar PDF.'), { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  if (!isOpen) return null;

  const badge = dados?.status ? STATUS_BADGE[dados.status] : null;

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
          @page { margin: 10mm; size: A4; }
          body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <Flex
        position="fixed"
        inset={0}
        zIndex={110}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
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
            borderWidth: 0,
            borderTopWidth: 0,
            rounded: 'none',
            w: 'full',
            maxW: 'none',
            h: 'auto',
            overflow: 'visible',
          }}
        >
          {/* Cabeçalho Editorial */}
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
                INTERNAÇÃO HOSPITALAR • LAUDO AIH
              </Text>
              <Flex align="center" gap={2.5} flexWrap="wrap">
                <Heading
                  as="h2"
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  color={swissFgPrimary}
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Laudo AIH {dados?.id ? `#${dados.id}` : ''}
                </Heading>
                {badge && (
                  <Badge
                    colorPalette={badge.colorPalette}
                    variant="subtle"
                    rounded="sm"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                  >
                    {badge.label}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Visualização e reimpressão do Laudo para Solicitação de AIH
              </Text>
            </Box>

            <IconButton
              type="button"
              onClick={onClose}
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              rounded="sm"
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ bg: swissSubtle, color: swissFgPrimary }}
              aria-label="Fechar"
              title="Fechar"
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* Corpo com Documento A4 centralizado */}
          <Box
            flex={1}
            p={{ base: 4, sm: 8 }}
            overflowY="auto"
            bg={swissSubtle}
            _print={{ w: 'full', p: 0, bg: 'white', overflow: 'visible' }}
          >
            {carregando ? (
              <Flex align="center" justify="center" h="full" gap={3}>
                <Spinner size="md" color="brand.500" />
                <Text fontSize="sm" color={swissFgMuted}>
                  Carregando Laudo AIH...
                </Text>
              </Flex>
            ) : erro ? (
              <Flex align="center" justify="center" h="full">
                <HStack
                  px={3.5}
                  py={2.5}
                  bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                  fontSize="xs"
                  gap={2.5}
                >
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              </Flex>
            ) : dados ? (
              <Flex justify="center" align="start">
                <Box
                  ref={componentRef}
                  w="fit-content"
                  borderWidth="1px"
                  borderColor="slate.200"
                  boxShadow="2xl"
                  bg="white"
                  _print={{ w: 'full', boxShadow: 'none', borderWidth: 0 }}
                >
                  <LaudoAihDocumentoA4
                    paciente={dados.paciente}
                    medico={dados.medico_solicitante}
                    sinaisSintomas={dados.sinais_sintomas || ''}
                    condicoesJustificam={dados.condicoes_justificam || ''}
                    resultadosProvas={dados.resultados_provas || ''}
                    cidPrincipal={dados.cid_principal}
                    cidSecundario={dados.cid_secundario}
                    cidCausasAssociadas={dados.cid_causas_associadas}
                    procedimento={dados.procedimento}
                    clinicaNome={dados.clinica?.nome || ''}
                    caraterNome={dados.carater?.nome || ''}
                    dataSolicitacao={dados.criado_em}
                    mesmoEstabelecimentoExecutante={dados.mesmo_estabelecimento_executante ?? true}
                    estabelecimento={dados.estabelecimento}
                  />
                </Box>
              </Flex>
            ) : (
              <Flex align="center" justify="center" h="full">
                <Text fontSize="sm" color={swissFgMuted}>
                  Laudo AIH não encontrado.
                </Text>
              </Flex>
            )}
          </Box>

          {/* Rodapé Editorial */}
          <Flex
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            align="center"
            justify="space-between"
            flexWrap="wrap"
            gap={3}
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              Fechar
            </Button>
            <HStack gap={2}>
              <Button
                type="button"
                variant="outline"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                fontWeight="600"
                gap={1.5}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                disabled={carregando || !dados || isDownloading}
                onClick={baixarPDF}
              >
                <Icon icon="lucide:download" width={14} height={14} />
                {isDownloading ? 'Gerando...' : 'Baixar PDF'}
              </Button>
              <Button
                type="button"
                h="36px"
                px={5}
                bg={swissInk}
                _hover={{ bg: swissInkHover }}
                color="white"
                rounded="sm"
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                gap={1.5}
                cursor="pointer"
                disabled={carregando || !dados || isDownloading}
                onClick={() => imprimir()}
              >
                <Icon icon="lucide:printer" width={14} height={14} />
                Imprimir
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
