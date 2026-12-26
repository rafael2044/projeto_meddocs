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
} from '@chakra-ui/react';
import { Prescricao } from '@/types/internacao/prescricao';
import { Internacao } from '@/types/internacao/internacao';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { exportToPDF } from '@/utils/pdfExport';
import { ReceituarioPsicotropico } from '../documentos/ReceituarioPsicotropico';
import { Icon } from '@iconify/react';

interface ReceituarioPsicotropicoViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  prescricao: Prescricao;
  internacao: Internacao;
}

export function ReceituarioPsicotropicoViewModal({ isOpen, onClose, prescricao, internacao }: ReceituarioPsicotropicoViewModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const componentRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const handleDownloadPDF = async () => {
    if (!componentRef.current) return;
    setIsDownloading(true);
    const toastId = toast.loading('Gerando arquivo PDF...');

    try {
      const fileName = `Receituario_Controlado_${internacao.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}_ID${prescricao.id}`;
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
    documentTitle: `Receituario_Controlado_${internacao.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}_ID${prescricao.id}`,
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
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
      color="slate.900"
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
        rounded="3xl"
        shadow="2xl"
        w="full"
        maxW="5xl"
        h="95vh"
        overflow="hidden"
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
        {/* Cabeçalho do Modal */}
        <Flex
          px={8}
          py={5}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
          css={{ '@media print': { display: 'none' } }}
        >
          <HStack gap={3}>
            <Box color="amber.600">
              <Icon icon="lucide:file-text" width={24} height={24} />
            </Box>
            <Heading as="h2" fontSize="xl" fontWeight="black" color="fg.primary" textTransform="uppercase" letterSpacing="tight">
              Receituário de Medicamentos Controlados
            </Heading>
            <Badge
              colorPalette="amber"
              variant="subtle"
              px={3}
              py={1}
              fontSize="xs"
              rounded="xl"
              letterSpacing="widest"
            >
              #{prescricao.id}
            </Badge>
          </HStack>
          <IconButton
            type="button"
            variant="outline"
            onClick={onClose}
            aria-label="Fechar modal"
            rounded="xl"
            bg={{ base: 'white', _dark: 'slate.800' }}
            borderColor="border.subtle"
            color="fg.muted"
            _hover={{ color: 'red.600', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
            shadow="sm"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <Box
          p={{ base: 4, sm: 10 }}
          overflowY="auto"
          bg={{ base: 'rgba(226, 232, 240, 0.5)', _dark: 'slate.950' }}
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
              borderColor="slate.200"
              shadow="2xl"
              bg="white"
              css={{
                '@media print': {
                  width: '100%',
                  boxShadow: 'none',
                  border: 'none',
                },
              }}
            >
              <Box ref={componentRef} className="print-area">
                <ReceituarioPsicotropico prescricao={prescricao} internacao={internacao} user={user} />
              </Box>
            </Box>
          </Flex>
        </Box>

        {/* Botões do Footer */}
        <Flex
          px={8}
          py={5}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="flex-end"
          flexShrink={0}
          gap={3}
          css={{ '@media print': { display: 'none' } }}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px={6}
            py={3}
            color="fg.secondary"
            fontWeight="black"
            fontSize="0.625rem"
            textTransform="uppercase"
            letterSpacing="widest"
            rounded="xl"
          >
            Fechar
          </Button>
          <Button
            type="button"
            variant="subtle"
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            px={6}
            py={3}
            bg={{ base: 'slate.100', _dark: 'slate.800' }}
            _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
            color="fg.secondary"
            fontWeight="black"
            fontSize="0.625rem"
            textTransform="uppercase"
            letterSpacing="0.3em"
            rounded="xl"
          >
            <Icon icon="lucide:download" width={16} height={16} />
            {isDownloading ? 'Gerando...' : 'Baixar PDF'}
          </Button>
          <Button
            type="button"
            onClick={() => gerarPDF()}
            px={8}
            py={3}
            bg="amber.600"
            _hover={{ bg: 'amber.700' }}
            color="white"
            fontWeight="black"
            fontSize="0.625rem"
            textTransform="uppercase"
            letterSpacing="0.3em"
            rounded="xl"
            shadow="lg"
          >
            <Icon icon="lucide:printer" width={16} height={16} />
            Imprimir Receituário
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
