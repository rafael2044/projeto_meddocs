'use client';

import { useState, useRef } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Text,
} from '@chakra-ui/react';
import { CartaAntimicrobianoDados } from '@/types/internacao/prescricao';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { exportToPDF } from '@/utils/pdfExport';
import { CartaAntimicrobiano } from '../documentos/CartaAntimicrobiano';
import { Icon } from '@iconify/react';

interface CartaAntimicrobianoViewModalProps extends CartaAntimicrobianoDados {
  isOpen: boolean;
  onClose: () => void;
}

export function CartaAntimicrobianoViewModal({ isOpen, onClose, prescricao, internacao }: CartaAntimicrobianoViewModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const componentRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const handleDownloadPDF = async () => {
    if (!componentRef.current) return;
    setIsDownloading(true);
    const toastId = toast.loading('Gerando arquivo PDF...');

    try {
      const fileName = `Solicitacao_Antimicrobiano_${internacao.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}_ID${prescricao.id}`;
      await exportToPDF(componentRef.current, fileName);
      toast.success('Download concluído!', { id: toastId });
    } catch (error) {
      toast.error('Erro ao gerar PDF para download.', { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Solicitacao_Antimicrobiano_${internacao.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}_ID${prescricao.id}`,
    onBeforePrint: () => {
      toast.success('Preparando documento...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Documento pronto para impressão!', { id: 'pdf-toast' });
    }
  });

  if (!isOpen) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={130}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      overflow="hidden"
      css={{
        '@media print': {
          padding: 0,
          background: 'white',
        },
      }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="5xl"
        h="95vh"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        css={{
          '@media print': {
            boxShadow: 'none',
            border: 'none',
            borderRadius: 0,
            width: '100%',
            maxWidth: 'none',
            height: 'auto',
            overflow: 'visible',
          },
        }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
          css={{ '@media print': { display: 'none' } }}
        >
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={1}
            >
              CONTROLE DE ANTIMICROBIANOS • CCIH
            </Text>
            <HStack gap={2.5} wrap="wrap" align="center">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Solicitação de Antimicrobiano
              </Heading>
              <Badge
                px={2}
                py={0.5}
                rounded="sm"
                fontSize="10px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontWeight="700"
                letterSpacing="0.06em"
                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
              >
                #{prescricao.id}
              </Badge>
            </HStack>
            {internacao.paciente?.nome && (
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Paciente: {internacao.paciente.nome}
              </Text>
            )}
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            onClick={onClose}
            aria-label="Fechar modal"
            rounded="sm"
            color="fg.muted"
            cursor="pointer"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        <Box
          p={{ base: 4, sm: 8 }}
          overflowY="auto"
          bg="bg.subtle"
          flex="1"
          css={{
            '@media print': {
              padding: 0,
              background: 'white',
              overflow: 'visible',
            },
          }}
        >
          <Flex justify="center" align="flex-start">
            <Box
              w="fit-content"
              borderWidth="1px"
              borderColor="border.subtle"
              shadow="lg"
              bg="white"
              color="slate.900"
              css={{
                '@media print': {
                  width: '100%',
                  boxShadow: 'none',
                  border: 'none',
                },
              }}
            >
              <Box ref={componentRef} className="print-area">
                <CartaAntimicrobiano prescricao={prescricao} internacao={internacao} user={user} />
              </Box>
            </Box>
          </Flex>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
          gap={3}
          css={{ '@media print': { display: 'none' } }}
        >
          <Text
            fontSize="11px"
            fontFamily="mono"
            fontVariantNumeric="tabular-nums"
            color="fg.muted"
          >
            Prescrição #{prescricao.id} • Documento CCIH
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              h="36px"
              px={4}
              rounded="sm"
              bg="bg.surface"
              borderColor="border.subtle"
              fontSize="xs"
              fontWeight="600"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
            >
              Fechar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadPDF}
              disabled={isDownloading}
              h="36px"
              px={4}
              rounded="sm"
              bg="bg.surface"
              borderColor="border.subtle"
              fontSize="xs"
              fontWeight="600"
              color="fg.primary"
              gap={1.5}
              cursor="pointer"
              _hover={{ borderColor: 'border.strong' }}
            >
              <Icon icon="lucide:download" width={15} height={15} />
              {isDownloading ? 'Gerando...' : 'Baixar PDF'}
            </Button>
            <Button
              type="button"
              onClick={() => gerarPDF()}
              h="36px"
              px={5}
              bg={{ base: 'brand.600', _dark: 'brand.500' }}
              _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
              color="white"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              rounded="sm"
              gap={1.5}
              cursor="pointer"
            >
              <Icon icon="lucide:printer" width={15} height={15} />
              Imprimir Carta
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
