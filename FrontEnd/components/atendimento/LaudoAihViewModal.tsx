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
import { useReactToPrint } from 'react-to-print';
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
        bg="rgba(15, 23, 42, 0.65)"
        backdropFilter="blur(4px)"
        p={4}
        color="fg.primary"
        overflow="hidden"
        _print={{ p: 0, bg: 'white' }}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          boxShadow="2xl"
          w="full"
          maxW="5xl"
          h="92vh"
          direction="column"
          overflow="hidden"
          _print={{
            boxShadow: 'none',
            borderWidth: 0,
            rounded: 'none',
            w: 'full',
            maxW: 'none',
            h: 'auto',
          }}
        >
          {/* Cabeçalho */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            justify="space-between"
            align="center"
            gap={3}
            flexWrap="wrap"
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <HStack gap={3}>
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                align="center"
                justify="center"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:file-text" width={22} height={22} />
              </Flex>
              <Box>
                <Flex align="center" gap={2} flexWrap="wrap">
                  <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    Laudo AIH {dados?.id ? `#${dados.id}` : ''}
                  </Heading>
                  {badge && (
                    <Badge colorPalette={badge.colorPalette} variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="11px">
                      {badge.label}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Visualização e reimpressão do Laudo para Solicitação de AIH
                </Text>
              </Box>
            </HStack>

            <HStack gap={2}>
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                gap={1.5}
                disabled={carregando || !dados || isDownloading}
                onClick={() => imprimir()}
              >
                <Icon icon="lucide:printer" width={15} height={15} />
                Imprimir
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                gap={1.5}
                disabled={carregando || !dados || isDownloading}
                onClick={baixarPDF}
              >
                <Icon icon="lucide:download" width={15} height={15} />
                {isDownloading ? 'Gerando...' : 'Baixar PDF'}
              </Button>
              <IconButton
                type="button"
                onClick={onClose}
                variant="ghost"
                size="sm"
                rounded="lg"
                color="fg.muted"
                aria-label="Fechar"
                title="Fechar"
              >
                <Icon icon="lucide:x" width={20} height={20} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Corpo com Documento A4 centralizado */}
          <Box
            flex={1}
            p={{ base: 4, sm: 8 }}
            overflowY="auto"
            bg={{ base: 'slate.200/50', _dark: 'slate.950' }}
            _print={{ w: 'full', p: 0, bg: 'white', overflow: 'visible' }}
          >
            {carregando ? (
              <Flex align="center" justify="center" h="full" gap={3}>
                <Spinner size="md" color="brand.500" />
                <Text fontSize="sm" color="fg.muted">
                  Carregando Laudo AIH...
                </Text>
              </Flex>
            ) : erro ? (
              <Flex align="center" justify="center" h="full">
                <Text fontSize="sm" color="red.500">
                  {erro}
                </Text>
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
                <Text fontSize="sm" color="fg.muted">
                  Laudo AIH não encontrado.
                </Text>
              </Flex>
            )}
          </Box>
        </Flex>
      </Flex>
    </>
  );
}
