'use client';

import { useState, useRef } from 'react';
import { Box, Button, Flex, Heading, HStack, IconButton, Text, VStack, chakra } from '@chakra-ui/react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { exportToPDF } from '@/utils/pdfExport';
import { Icon } from '@iconify/react';

export interface DadosReceita {
  pacienteNome: string;
  medicoNome: string;
  medicoCRM?: string;
  medicamentos: any[];
  data?: string;
}

interface ReceituarioModalProps {
  isOpen: boolean;
  onClose: () => void;
  dados: DadosReceita | null;
}

export function ReceituarioModal({ isOpen, onClose, dados }: ReceituarioModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const componentRef = useRef<HTMLDivElement>(null);

  const handleDownloadPDF = async () => {
    if (!componentRef.current) return;
    setIsDownloading(true);
    const toastId = toast.loading('Gerando arquivo PDF...');

    try {
      const fileName = `Receita_${dados?.pacienteNome?.replace(/\s+/g, '_') || 'Paciente'}`;
      await exportToPDF(componentRef.current, fileName);
      toast.success('Download concluído!', { id: toastId });
    } catch (error) {
      toast.error('Erro ao gerar PDF.', { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  const imprimirReceita = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Receita_${dados?.pacienteNome?.replace(/\s+/g, '_') || 'Paciente'}`,
    onBeforePrint: () => {
      toast.success('Preparando receituário...', { duration: 2000, id: 'print-receita' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Receituário pronto para impressão!', { id: 'print-receita' });
    },
  });

  if (!isOpen || !dados) return null;

  // Formata data adequadamente se vier do BD ou se for a atual
  const dataAtualExtenso = dados.data
    ? dados.data.includes('/')
      ? new Date(dados.data.split('/').reverse().join('-')).toLocaleDateString('pt-BR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : new Date(dados.data).toLocaleDateString('pt-BR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
    : new Date().toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 15mm; size: A4; }
          body { background: white !important; -webkit-print-color-adjust: exact; }
        }
      `}</style>

      <Flex
        position="fixed"
        inset={0}
        zIndex={100}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
        color="fg.primary"
        overflow="hidden"
        _print={{ p: 0, bg: 'white', backdropFilter: 'none' }}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="4xl"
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
            borderColor="border.subtle"
            bg="bg.surface"
            justify="space-between"
            align="flex-start"
            gap={4}
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <Box>
              <Text
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={1}
              >
                PRESCRIÇÃO CLÍNICA • MEDDOCS
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Receituário Médico
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Visualização da prescrição médica para impressão ou PDF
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
              color="fg.muted"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              aria-label="Fechar"
              title="Fechar"
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* Corpo com a "Folha de Papel" */}
          <Box
            flex={1}
            minH={0}
            p={{ base: 4, sm: 8 }}
            overflowY="auto"
            bg="bg.subtle"
            _print={{ w: 'full', p: 0, bg: 'white', overflow: 'visible' }}
          >
            <Flex justify="center" align="start">
              {/* A FOLHA */}
              <Box
                ref={componentRef}
                w="fit-content"
                bg="white"
                borderWidth="1px"
                borderColor="slate.200"
                boxShadow="2xl"
                _print={{ w: 'full', boxShadow: 'none', borderWidth: 0 }}
              >
                <Flex
                  bg="white"
                  color="black"
                  p={{ base: 10, sm: 14 }}
                  w="210mm"
                  minH="297mm"
                  direction="column"
                  fontFamily="body"
                  position="relative"
                >
                  {/* Timbre / Cabeçalho da Clínica */}
                  <Box textAlign="center" borderBottom="3px solid black" pb={6} mb={10}>
                    <Heading
                      as="h1"
                      fontSize="3xl"
                      fontWeight="black"
                      textTransform="uppercase"
                      letterSpacing="widest"
                      lineHeight="none"
                      color="black"
                    >
                      {process.env.NEXT_PUBLIC_APP_NAME?.split(' ')[0] || 'CLINIC'}
                      <br />
                      <chakra.span fontSize="xl" letterSpacing="0.4em" fontWeight="light">
                        {process.env.NEXT_PUBLIC_APP_NAME?.split(' ')[1] || 'SMART'}
                      </chakra.span>
                    </Heading>
                    <Heading
                      as="h2"
                      fontSize="xl"
                      fontWeight="bold"
                      mt={4}
                      letterSpacing="widest"
                      border="1px solid black"
                      display="inline-block"
                      px={8}
                      py={2}
                      rounded="full"
                      color="black"
                    >
                      RECEITUÁRIO MÉDICO
                    </Heading>
                  </Box>

                  {/* Identificação do Paciente */}
                  <Box mb={10} bg="slate.50" p={4} rounded="lg" borderWidth="1px" borderColor="slate.200">
                    <Text fontSize="lg" color="black">
                      Paciente:{' '}
                      <chakra.strong fontSize="xl" ml={2}>
                        {dados.pacienteNome}
                      </chakra.strong>
                    </Text>
                  </Box>

                  {/* Prescrição (Lista de Medicamentos) */}
                  <Box flex={1} fontSize="md" lineHeight="relaxed" pl={4}>
                    {dados.medicamentos.length === 0 ? (
                      <Box
                        color="gray.300"
                        fontStyle="italic"
                        fontWeight="medium"
                        textAlign="center"
                        mt={20}
                        fontSize="2xl"
                        textTransform="uppercase"
                        letterSpacing="widest"
                        opacity={0.5}
                        _print={{ display: 'none' }}
                      >
                        Nenhum medicamento prescrito
                      </Box>
                    ) : (
                      <VStack align="stretch" gap={10}>
                        {dados.medicamentos.map((med, idx) => (
                          <Box key={idx} position="relative">
                            {/* Linha: Número + Medicação ----- Dosagem */}
                            <Flex align="end" w="full" mb={2}>
                              <chakra.span fontWeight="black" fontSize="xl" mr={3}>
                                {idx + 1}.
                              </chakra.span>
                              <chakra.span fontWeight="bold" textTransform="uppercase" fontSize="xl">
                                {med.nome}
                              </chakra.span>

                              {/* Linha pontilhada conectora */}
                              <Box
                                flexGrow={1}
                                borderBottom="2px dotted rgba(0, 0, 0, 0.3)"
                                mx={4}
                                position="relative"
                                top="-8px"
                              />

                              <chakra.span
                                fontWeight="black"
                                textTransform="uppercase"
                                fontSize="xl"
                                whiteSpace="nowrap"
                                bg="black"
                                color="white"
                                px={3}
                                py={0.5}
                                rounded="sm"
                              >
                                {med.dosagem}
                                {med.tipo_dosagem}
                              </chakra.span>
                            </Flex>

                            {/* Detalhes (Via e Posologia) */}
                            <Box
                              textTransform="uppercase"
                              pl={10}
                              fontSize="lg"
                              fontWeight="medium"
                              lineHeight="relaxed"
                            >
                              <chakra.span
                                fontWeight="black"
                                fontSize="12px"
                                color="slate.500"
                                textTransform="uppercase"
                                letterSpacing="widest"
                                mr={2}
                              >
                                VIA:
                              </chakra.span>
                              {med.via}

                              {med.observacoes && (
                                <Box mt={1}>
                                  <chakra.span
                                    fontWeight="black"
                                    fontSize="12px"
                                    color="slate.500"
                                    textTransform="uppercase"
                                    letterSpacing="widest"
                                    mr={2}
                                  >
                                    USO:
                                  </chakra.span>
                                  {med.observacoes}
                                </Box>
                              )}
                            </Box>
                          </Box>
                        ))}
                      </VStack>
                    )}
                  </Box>

                  {/* Rodapé / Assinatura (Gruda no final da folha) */}
                  <Flex
                    mt="auto"
                    pt={16}
                    direction="column"
                    align="center"
                    justify="end"
                    textAlign="center"
                    flexShrink={0}
                  >
                    <Text mb={12} fontSize="sm" fontWeight="medium" letterSpacing="widest" color="slate.500">
                      {process.env.NEXT_PUBLIC_CIDADE_UF || 'São Luís - MA'}, {dataAtualExtenso}
                    </Text>
                    <Box w={80} borderTop="2px solid black" mb={3} />
                    <Text fontWeight="black" letterSpacing="widest" fontSize="lg" color="black">
                      Dr(a). {dados.medicoNome}
                    </Text>
                    {dados.medicoCRM && (
                      <Text fontSize="sm" fontWeight="bold" letterSpacing="widest" mt={1} color="black">
                        {dados.medicoCRM}
                      </Text>
                    )}
                  </Flex>

                  {/* Rodapé da clínica impresso no final da folha */}
                  <Box
                    mt={8}
                    textAlign="center"
                    fontSize="10px"
                    color="slate.400"
                    textTransform="uppercase"
                    letterSpacing="widest"
                    borderTopWidth="1px"
                    borderColor="slate.200"
                    pt={2}
                    display="none"
                    _print={{ display: 'block' }}
                  >
                    Este documento é válido em todo o território nacional.
                  </Box>
                </Flex>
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
            flexWrap="wrap"
            align="center"
            justify="space-between"
            flexShrink={0}
            gap={3}
            _print={{ display: 'none' }}
          >
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              h="36px"
              px={4}
              bg="bg.surface"
              borderColor="border.subtle"
              color="fg.secondary"
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              cursor="pointer"
              _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
            >
              Fechar
            </Button>
            <HStack gap={2} flexWrap="wrap">
              <Button
                type="button"
                onClick={handleDownloadPDF}
                disabled={isDownloading || (dados.medicamentos && dados.medicamentos.length === 0)}
                variant="outline"
                h="36px"
                px={3.5}
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.primary"
                rounded="sm"
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: 'border.strong', bg: 'bg.subtle' }}
                gap={1.5}
              >
                <Icon icon="lucide:download" width={14} height={14} />
                {isDownloading ? 'Gerando...' : 'Baixar PDF'}
              </Button>
              <Button
                type="button"
                onClick={() => imprimirReceita()}
                disabled={dados.medicamentos.length === 0}
                h="36px"
                px={5}
                colorPalette="brand"
                bg={{ base: 'brand.600', _dark: 'brand.500' }}
                _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                color="white"
                rounded="sm"
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                cursor="pointer"
                gap={1.5}
              >
                <Icon icon="lucide:printer" width={14} height={14} />
                Imprimir Receita
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
