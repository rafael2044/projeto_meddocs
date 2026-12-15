'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Text,
  Textarea,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { Atendimento } from '@/types/assistencial/atendimento';
import { exportToPDF } from '@/utils/pdfExport';
import { Icon } from '@iconify/react';

interface ReceituarioLivreModalProps {
  isOpen: boolean;
  onClose: () => void;
  atendimento: Atendimento | null;
}

interface ItemReceita {
  id: string;
  medicacao: string;
  quantidade: string;
  instrucoes: string;
}

export function ReceituarioLivreModal({ isOpen, onClose, atendimento }: ReceituarioLivreModalProps) {
  const [itens, setItens] = useState<ItemReceita[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);

  // Estados do formulário
  const [medicacao, setMedicacao] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [instrucoes, setInstrucoes] = useState('');

  const componentRef = useRef<HTMLDivElement>(null);

  // Limpa o formulário e a lista SEMPRE que o modal for fechado/aberto
  useEffect(() => {
    if (!isOpen) {
      setItens([]);
      setMedicacao('');
      setQuantidade('');
      setInstrucoes('');
    }
  }, [isOpen]);

  const handleAdicionar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicacao.trim()) {
      toast.error('Informe o nome da medicação.');
      return;
    }

    const novoItem: ItemReceita = {
      id: Math.random().toString(36).substring(2, 9),
      medicacao: medicacao.trim(),
      quantidade: quantidade.trim(),
      instrucoes: instrucoes.trim(),
    };

    setItens([...itens, novoItem]);
    setMedicacao('');
    setQuantidade('');
    setInstrucoes('');
  };

  const handleRemover = (id: string) => {
    setItens(itens.filter((item) => item.id !== id));
  };

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Receita_${atendimento?.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`,
    onBeforePrint: () => {
      toast.success('Preparando documento...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Receituário pronto para impressão!', { id: 'pdf-toast' });
    },
  });

  const handleDownloadPDF = async () => {
    if (!componentRef.current) return;
    setIsDownloading(true);
    const toastId = toast.loading('Gerando arquivo PDF...');

    try {
      const fileName = `Receita_${atendimento?.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`;
      await exportToPDF(componentRef.current, fileName);
      toast.success('Download concluído!', { id: toastId });
    } catch (error) {
      toast.error('Erro ao gerar PDF.', { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  if (!isOpen || !atendimento) return null;

  const dataAtualExtenso = new Date().toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const labelStyles = {
    display: 'block',
    fontFamily: 'mono',
    fontSize: '10px',
    fontWeight: '700',
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
    color: 'fg.muted',
    mb: 1.5,
  };

  const inputStyles = {
    w: 'full',
    pl: 9,
    pr: 3,
    h: '38px',
    fontSize: '13px',
    rounded: 'sm',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.surface',
    color: 'fg.primary',
    _placeholder: { color: 'fg.muted' },
    _focus: { borderColor: 'brand.600', outline: 'none' },
  };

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
          maxW="6xl"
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
                PRESCRIÇÃO AVULSA • MEDDOCS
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
                Emissão de Receituário Livre
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Adição manual de medicamentos para impressão imediata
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

          <Flex
            direction={{ base: 'column', md: 'row' }}
            flex={1}
            minH={0}
            overflow="hidden"
            _print={{ overflow: 'visible' }}
          >
            {/* PAINEL DE CONTROLE (ESQUERDA) */}
            <Box
              w={{ base: 'full', md: '390px' }}
              p={5}
              borderBottomWidth={{ base: '1px', md: 0 }}
              borderRightWidth={{ base: 0, md: '1px' }}
              borderColor="border.subtle"
              bg="bg.surface"
              overflowY="auto"
              flexShrink={0}
              _print={{ display: 'none' }}
            >
              <Flex direction="column" minH="full">
                <chakra.form
                  onSubmit={handleAdicionar}
                  p={4}
                  rounded="sm"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  display="flex"
                  flexDirection="column"
                  gap={3.5}
                >
                  <Box pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                    <Text
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      letterSpacing="0.14em"
                      textTransform="uppercase"
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                    >
                      01 / ADICIONAR PRESCRIÇÃO
                    </Text>
                    <Text fontSize="11px" color="fg.muted" mt={0.5}>
                      Informe medicação, quantidade e posologia
                    </Text>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>
                      Medicação <chakra.span color={{ base: 'brand.600', _dark: 'brand.400' }}>*</chakra.span>
                    </chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:pill" width={15} height={15} />
                      </Box>
                      <Input
                        type="text"
                        value={medicacao}
                        onChange={(e) => setMedicacao(e.target.value)}
                        placeholder="Ex: DIPIRONA SÓDICA 1G"
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Quantidade</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:package" width={15} height={15} />
                      </Box>
                      <Input
                        type="text"
                        value={quantidade}
                        onChange={(e) => setQuantidade(e.target.value)}
                        placeholder="Ex: 1 CAIXA"
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Instruções de Uso</chakra.label>
                    <Textarea
                      rows={3}
                      value={instrucoes}
                      onChange={(e) => setInstrucoes(e.target.value)}
                      placeholder="Ex: Tomar 1 comprimido de 8 em 8 horas..."
                      w="full"
                      px={3}
                      py={2}
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      color="fg.primary"
                      rounded="sm"
                      fontSize="13px"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'brand.600', outline: 'none' }}
                      resize="none"
                    />
                  </Box>

                  <Button
                    type="submit"
                    w="full"
                    h="36px"
                    px={4}
                    bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                    _hover={{ bg: { base: 'brand.100', _dark: 'brand.900/60' } }}
                    color={{ base: 'brand.700', _dark: 'brand.300' }}
                    fontSize="12px"
                    fontWeight="600"
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    cursor="pointer"
                    gap={1.5}
                  >
                    <Icon icon="lucide:plus" width={15} height={15} />
                    Incluir na Receita
                  </Button>
                </chakra.form>

                <VStack mt="auto" pt={5} gap={2} align="stretch">
                  <Button
                    type="button"
                    onClick={() => gerarPDF()}
                    disabled={itens.length === 0}
                    w="full"
                    h="36px"
                    colorPalette="brand"
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                    color="white"
                    fontWeight="600"
                    fontSize="12px"
                    rounded="sm"
                    px={5}
                    cursor="pointer"
                    gap={1.5}
                  >
                    <Icon icon="lucide:printer" width={15} height={15} />
                    Imprimir Receita
                  </Button>
                  <Button
                    type="button"
                    onClick={handleDownloadPDF}
                    disabled={isDownloading || itens.length === 0}
                    w="full"
                    h="36px"
                    variant="outline"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    color="fg.primary"
                    _hover={{ borderColor: 'border.strong', bg: 'bg.subtle' }}
                    fontWeight="600"
                    fontSize="12px"
                    rounded="sm"
                    px={5}
                    cursor="pointer"
                    gap={1.5}
                  >
                    <Icon icon="lucide:download" width={15} height={15} />
                    {isDownloading ? 'Gerando PDF...' : 'Baixar PDF'}
                  </Button>
                </VStack>
              </Flex>
            </Box>

            {/* VISUALIZAÇÃO DA RECEITA (DIREITA) */}
            <Box
              flex={1}
              minH={0}
              p={{ base: 4, sm: 8 }}
              overflowY="auto"
              bg="bg.subtle"
              _print={{ w: 'full', p: 0, bg: 'white', overflow: 'visible' }}
            >
              <Flex justify="center" align="start">
                <Flex
                  ref={componentRef}
                  bg="white"
                  color="black"
                  p={{ base: 10, sm: 14 }}
                  boxShadow="2xl"
                  rounded="sm"
                  w="210mm"
                  minH="297mm"
                  direction="column"
                  fontFamily="body"
                  position="relative"
                  borderWidth="1px"
                  borderColor="slate.200"
                  _print={{ boxShadow: 'none', p: 0, borderWidth: 0, w: 'full' }}
                >
                  {/* Cabeçalho Receituário */}
                  <Box textAlign="center" borderBottom="3px solid black" pb={6} mb={8}>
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
                      px={6}
                      py={1.5}
                      rounded="full"
                      color="black"
                    >
                      RECEITUÁRIO MÉDICO
                    </Heading>
                  </Box>

                  {/* Info Paciente */}
                  <Box mb={10} bg="slate.50" p={4} rounded="lg" borderWidth="1px" borderColor="slate.200">
                    <Text fontSize="lg" color="black">
                      Paciente:{' '}
                      <chakra.strong textTransform="uppercase" fontSize="xl" ml={2}>
                        {atendimento.paciente?.nome}
                      </chakra.strong>
                    </Text>
                  </Box>

                  {/* Corpo do Receituário */}
                  <VStack flex={1} fontSize="md" lineHeight="relaxed" gap={10} pl={4} align="stretch">
                    {itens.length === 0 ? (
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
                        Prescrição Vazia
                      </Box>
                    ) : (
                      itens.map((item, index) => (
                        <Box
                          key={item.id}
                          position="relative"
                          css={{
                            '& [data-remove-btn]': { opacity: 0 },
                            '&:hover [data-remove-btn]': { opacity: 1 },
                          }}
                        >
                          <Flex align="end" w="full" mb={2}>
                            <chakra.span fontWeight="black" fontSize="xl" mr={3}>
                              {index + 1}.
                            </chakra.span>
                            <chakra.span fontWeight="bold" textTransform="uppercase" fontSize="xl">
                              {item.medicacao}
                            </chakra.span>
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
                              {item.quantidade}
                            </chakra.span>
                          </Flex>
                          {item.instrucoes && (
                            <Box
                              textTransform="uppercase"
                              pl={10}
                              fontSize="lg"
                              fontWeight="medium"
                              lineHeight="relaxed"
                            >
                              {item.instrucoes}
                            </Box>
                          )}
                          <IconButton
                            data-remove-btn=""
                            type="button"
                            onClick={() => handleRemover(item.id)}
                            position="absolute"
                            left="-48px"
                            top={1}
                            variant="ghost"
                            colorPalette="red"
                            size="sm"
                            rounded="lg"
                            transition="all 0.2s"
                            aria-label="Remover medicação"
                            _print={{ display: 'none' }}
                          >
                            <Icon icon="lucide:trash-2" width={20} height={20} />
                          </IconButton>
                        </Box>
                      ))
                    )}
                  </VStack>

                  {/* Assinatura */}
                  <Flex
                    mt="auto"
                    pt={16}
                    direction="column"
                    align="center"
                    justify="end"
                    textAlign="center"
                  >
                    <Text mb={12} fontSize="sm" fontWeight="medium" letterSpacing="widest" color="slate.500">
                      {process.env.NEXT_PUBLIC_CIDADE_UF || 'São Luís - MA'}, {dataAtualExtenso}
                    </Text>
                    <Box w={80} borderTop="2px solid black" mb={3} />
                    <Text fontWeight="black" letterSpacing="widest" fontSize="lg" color="black">
                      Dr(a). {atendimento.profissional?.nome}
                    </Text>
                    <Text fontSize="sm" fontWeight="bold" letterSpacing="widest" mt={1} color="black">
                      {atendimento.profissional?.conselho?.sigla}{' '}
                      {atendimento.profissional?.registro_conselho}
                    </Text>
                  </Flex>
                </Flex>
              </Flex>
            </Box>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
