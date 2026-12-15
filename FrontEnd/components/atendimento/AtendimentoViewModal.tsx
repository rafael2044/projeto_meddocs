'use client';

import { useState, useRef } from 'react';
import {
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Text,
  chakra,
} from '@chakra-ui/react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { exportToPDF } from '@/utils/pdfExport';
import { ReceituarioModal } from '@/components/atendimento/ReceituarioModal';
import { ExamesModal } from '@/components/atendimento/ExamesModal';
import { Atendimento } from '@/types/assistencial/atendimento';
import { maskCartaoSUS, maskCPF, maskTelefone } from '@/utils/masks';
import { Icon } from '@iconify/react';

interface AtendimentoViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  atendimento: Atendimento | null;
}

export function AtendimentoViewModal({ isOpen, onClose, atendimento }: AtendimentoViewModalProps) {
  const [isReceitaOpen, setIsReceitaOpen] = useState(false);
  const [isExamesOpen, setIsExamesOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const componentRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const handleDownloadPDF = async () => {
    if (!componentRef.current) return;
    setIsDownloading(true);
    const toastId = toast.loading('Gerando arquivo PDF...');

    try {
      const fileName = `Ficha_Atendimento_${atendimento?.paciente?.nome?.replace(/\s+/g, '_') || 'Doc'}_Ficha${atendimento?.num_ficha || atendimento?.id || ''}`;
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
    documentTitle: `Ficha_Atendimento_${atendimento?.paciente?.nome?.replace(/\s+/g, '_') || 'Doc'}_Ficha${atendimento?.num_ficha || atendimento?.id || ''}`,
    onBeforePrint: () => {
      toast.success('Preparando documento...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Documento pronto para impressão/PDF!', { id: 'pdf-toast' });
    },
  });

  if (!isOpen || !atendimento) return null;

  const formatarDataHora = (dataStr?: string) => {
    if (!dataStr) return '';
    return new Date(dataStr).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };

  const calcularIdade = (dataStr?: string) => {
    if (!dataStr) return '';
    const hoje = new Date();
    const nascimento = new Date(dataStr);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const m = hoje.getMonth() - nascimento.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) {
      idade--;
    }
    return `${idade} Anos`;
  };

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'CLINICSMART';
  const clinicname = process.env.NEXT_PUBLIC_CLINIC_NAME;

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
        inset={0}
        zIndex={70}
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
                ATENDIMENTO CLÍNICO • MEDDOCS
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
                  Ficha de Atendimento
                </Heading>
                <Box
                  as="span"
                  px={2}
                  py={0.5}
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissAccent}
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  rounded="sm"
                  fontFamily="mono"
                >
                  FICHA #{atendimento.num_ficha || atendimento.id}
                </Box>
              </Flex>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Visualização completa da ficha clínica para impressão ou PDF
              </Text>
            </Box>
            <IconButton
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              title="Fechar"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              rounded="sm"
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ bg: swissSubtle, color: swissFgPrimary }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          <Box
            p={{ base: 4, sm: 8 }}
            overflowY="auto"
            bg={swissSubtle}
            flex={1}
            _print={{ p: 0, bg: 'white', overflow: 'visible' }}
          >
            <Flex justify="center" align="start">
              {/* CONTAINER PARA DOWNLOAD */}
              <Box
                w="fit-content"
                borderWidth="1px"
                borderColor="slate.200"
                boxShadow="2xl"
                _print={{ w: 'full', boxShadow: 'none', borderWidth: 0 }}
              >
                {/* O DOCUMENTO MANTIDO INTACTO */}
                <Box
                  ref={componentRef}
                  bg="white"
                  color="black"
                  p={{ base: 4, sm: 6 }}
                  boxShadow="sm"
                  borderWidth="1px"
                  borderColor="slate.300"
                  w="210mm"
                  minH="297mm"
                  h="fit-content"
                  fontSize="xs"
                  fontFamily="body"
                  lineHeight="tight"
                  _print={{ fontSize: '11px', boxShadow: 'none', borderWidth: 0, p: 0, m: 0 }}
                >
                  {/* CONTAINER PRINCIPAL */}
                  <Flex border="2px solid black" w="full" direction="column" h="full" minH="275mm" bg="white">
                    <Flex borderBottom="2px solid black" flexShrink={0}>
                      <Flex
                        w="50%"
                        p={2}
                        borderRight="2px solid black"
                        direction="column"
                        justify="center"
                      >
                        <Heading as="h1" fontWeight="bold" fontSize="lg" textTransform="uppercase" color="black">
                          {clinicname || appName}
                        </Heading>
                        <Text fontSize="10px" color="black">
                          FICHA DE ATENDIMENTO AMBULATORIAL / URGÊNCIA
                        </Text>
                      </Flex>
                      <SimpleGrid w="50%" p={2} columns={2} gap={1} fontSize="11px">
                        <Box>
                          Nº do Prontuário:{' '}
                          <chakra.b>{atendimento.paciente?.numero_prontuario || atendimento.paciente?.id || 'N/A'}</chakra.b>
                        </Box>
                        <Box>
                          Nº da Ficha: <chakra.b>{atendimento.num_ficha || atendimento.id}</chakra.b>
                        </Box>
                        <Box>
                          Data: <chakra.b>{new Date(atendimento.criado_em).toLocaleDateString('pt-BR')}</chakra.b>
                        </Box>
                        <Box>
                          Especialidade: <chakra.b>{atendimento.especialidade?.nome || 'N/A'}</chakra.b>
                        </Box>
                      </SimpleGrid>
                    </Flex>

                    <Flex direction="column" borderBottom="2px solid black" flexShrink={0}>
                      <Flex borderBottom="1px solid black" bg="gray.100" _print={{ bg: 'gray.100' }}>
                        <Box w="50%" p={1} borderRight="1px solid black">
                          Nome: <chakra.b textTransform="uppercase">{atendimento.paciente?.nome}</chakra.b>
                        </Box>
                        <Box w="16.666%" p={1} borderRight="1px solid black">
                          Idade: <chakra.b>{calcularIdade(atendimento.paciente?.data_nascimento)}</chakra.b>
                        </Box>
                        <Box w="16.666%" borderRight="1px solid black" p={1}>
                          Nasc.:{' '}
                          <chakra.b>
                            {formatarDataHora(atendimento.paciente?.data_nascimento)?.split(',')[0]}
                          </chakra.b>
                        </Box>
                        <Box w="33.333%" p={1}>
                          Telefone:{' '}
                          <chakra.b>{maskTelefone(atendimento.paciente?.telefone || '') || 'N/A'}</chakra.b>
                        </Box>
                      </Flex>
                      <Flex borderBottom="1px solid black">
                        <Box w="20%" p={1} borderRight="1px solid black">
                          CPF: <chakra.b>{maskCPF(atendimento.paciente?.cpf || '') || 'Não informado'}</chakra.b>
                        </Box>
                        <Box w="25%" p={1} borderRight="1px solid black">
                          Cartão SUS:{' '}
                          <chakra.b>{maskCartaoSUS(atendimento.paciente?.cartao_sus || '') || 'N/A'}</chakra.b>
                        </Box>
                        <Box w="20%" p={1} borderRight="1px solid black">
                          Religião: <chakra.b>{atendimento.paciente?.religiao || 'N/A'}</chakra.b>
                        </Box>
                        <Box w="20%" p={1} borderRight="1px solid black">
                          Raça/Cor: <chakra.b>{atendimento.paciente?.raca_cor || 'N/A'}</chakra.b>
                        </Box>
                        <Box w="20%" p={1}>
                          Sexo: <chakra.b>{atendimento.paciente?.sexo || 'N/A'}</chakra.b>
                        </Box>
                      </Flex>
                      <Flex borderBottom="1px solid black">
                        <Box w="50%" p={1} borderRight="1px solid black">
                          Nome da Mãe:{' '}
                          <chakra.b textTransform="uppercase">
                            {atendimento.paciente?.nome_mae || 'N/A'}
                          </chakra.b>
                        </Box>
                        <Box w="50%" p={1}>
                          Nome do Pai:{' '}
                          <chakra.b textTransform="uppercase">
                            {atendimento.paciente?.nome_pai || 'N/A'}
                          </chakra.b>
                        </Box>
                      </Flex>
                      <Flex borderBottom="1px solid black">
                        <Box w="full" p={1}>
                          Endereço:{' '}
                          <chakra.b textTransform="uppercase">
                            {atendimento.paciente?.endereco || 'N/A'}
                          </chakra.b>
                        </Box>
                      </Flex>
                    </Flex>

                    <Flex
                      direction="column"
                      borderBottom="2px solid black"
                      bg="gray.50"
                      _print={{ bg: 'gray.50' }}
                      fontSize="10px"
                      flexShrink={0}
                    >
                      <Flex textAlign="center">
                        <Box flex={1} p={1}>
                          Dt. Triagem: <chakra.b>{formatarDataHora(atendimento.data_inicio_triagem) || '--'}</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          Fim Triagem: <chakra.b>{formatarDataHora(atendimento.data_termino_triagem) || '--'}</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          Dt. Atendimento: <chakra.b>{formatarDataHora(atendimento.data_inicio) || '--'}</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          Fim Atend.: <chakra.b>{formatarDataHora(atendimento.data_termino) || '--'}</chakra.b>
                        </Box>
                      </Flex>
                    </Flex>

                    <Flex direction="column" borderBottom="2px solid black" flexShrink={0}>
                      <Box
                        fontWeight="bold"
                        p={1}
                        borderBottom="1px solid black"
                        bg="gray.200"
                        _print={{ bg: 'gray.200' }}
                        textTransform="uppercase"
                        textAlign="center"
                        fontSize="10px"
                        letterSpacing="widest"
                      >
                        Triagem / Classificação de Risco
                      </Box>
                      <Flex borderBottom="1px solid black" textAlign="center">
                        <Box flex={1} p={1}>
                          P.A.: <chakra.b>{atendimento.pressao_arterial || '___x___'}</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          F.C.: <chakra.b>{atendimento.frequencia_card || '___'} bpm</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          F.R.: <chakra.b>{atendimento.frequencia_respiratoria || '___'} irpm</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          SpO2: <chakra.b>{atendimento.saturacao_oxigenio || '___'} %</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          Temp.: <chakra.b>{atendimento.temperatura || '___'} °C</chakra.b>
                        </Box>
                        <Box flex={1} p={1} borderLeft="1px solid black">
                          Dor: <chakra.b>{atendimento.escala_de_dor ?? '___'}</chakra.b>
                        </Box>
                      </Flex>
                    </Flex>

                    <Flex direction="column" borderBottom="2px solid black" flex={1} maxH="60px">
                      <Box
                        fontWeight="bold"
                        p={1}
                        borderBottom="1px solid black"
                        bg="gray.200"
                        _print={{ bg: 'gray.200' }}
                        textTransform="uppercase"
                        fontSize="10px"
                        letterSpacing="widest"
                        flexShrink={0}
                      >
                        Queixa Principal
                      </Box>
                      <Box p={2} textAlign="justify" whiteSpace="pre-wrap" flex={1}>
                        {atendimento.queixa_principal || (
                          <chakra.span color="gray.400" fontStyle="italic">
                            Nenhum registro preenchido...
                          </chakra.span>
                        )}
                      </Box>
                    </Flex>

                    {/* ANAMNESE com flex-1 */}
                    <Flex direction="column" borderBottom="2px solid black" flex={1} minH="120px">
                      <Box
                        fontWeight="bold"
                        p={1}
                        borderBottom="1px solid black"
                        bg="gray.200"
                        _print={{ bg: 'gray.200' }}
                        textTransform="uppercase"
                        fontSize="10px"
                        letterSpacing="widest"
                        flexShrink={0}
                      >
                        Anamnese / Exame Físico
                      </Box>
                      <Box p={2} textAlign="justify" whiteSpace="pre-wrap" flex={1}>
                        {atendimento.anamnese || (
                          <chakra.span color="gray.400" fontStyle="italic">
                            Nenhum registro clínico preenchido...
                          </chakra.span>
                        )}
                      </Box>
                    </Flex>

                    <Flex direction="column" borderBottom="2px solid black" flexShrink={0}>
                      <Box
                        fontWeight="bold"
                        p={1}
                        borderBottom="1px solid black"
                        bg="gray.200"
                        _print={{ bg: 'gray.200' }}
                        textTransform="uppercase"
                        fontSize="10px"
                        letterSpacing="widest"
                      >
                        Pedidos / Realizações (Exames, Medicamentos, Procedimentos)
                      </Box>
                      <SimpleGrid p={2} columns={{ base: 1, sm: 2 }} gap={4}>
                        <Box>
                          <Text fontWeight="bold" textDecoration="underline" mb={1} fontSize="10px">
                            EXAMES SOLICITADOS:
                          </Text>
                          {atendimento.exames && atendimento.exames.length > 0 ? (
                            <chakra.ul listStyleType="disc" pl={4} display="flex" flexDirection="column" gap={1} fontSize="11px">
                              {atendimento.exames.map((exame: any) => (
                                <chakra.li key={exame.id}>
                                  {exame.nome}{' '}
                                  {exame.observacoes && (
                                    <chakra.span fontStyle="italic" color="gray.600">
                                      - Obs: {exame.observacoes}
                                    </chakra.span>
                                  )}
                                </chakra.li>
                              ))}
                            </chakra.ul>
                          ) : (
                            <Text color="gray.500" fontStyle="italic" fontSize="10px">
                              Nenhum exame solicitado.
                            </Text>
                          )}
                        </Box>
                        <Box>
                          <Text fontWeight="bold" textDecoration="underline" mb={1} fontSize="10px">
                            PROCEDIMENTOS:
                          </Text>
                          {atendimento.procedimentos && atendimento.procedimentos.length > 0 ? (
                            <chakra.ul listStyleType="disc" pl={4} display="flex" flexDirection="column" gap={1} fontSize="11px">
                              {atendimento.procedimentos.map((proc: any) => (
                                <chakra.li key={proc.id}>
                                  {proc.nome}{' '}
                                  {proc.observacoes && (
                                    <chakra.span fontStyle="italic" color="gray.600">
                                      - Obs: {proc.observacoes}
                                    </chakra.span>
                                  )}
                                </chakra.li>
                              ))}
                            </chakra.ul>
                          ) : (
                            <Text color="gray.500" fontStyle="italic" fontSize="10px">
                              Nenhum procedimento realizado.
                            </Text>
                          )}
                        </Box>
                        <GridItem colSpan={{ base: 1, sm: 2 }} mt={2}>
                          <Text fontWeight="bold" textDecoration="underline" mb={1} fontSize="10px">
                            MEDICAMENTOS PRESCRITOS:
                          </Text>
                          {atendimento.produtos && atendimento.produtos.length > 0 ? (
                            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2} fontSize="11px">
                              {atendimento.produtos.map((med: any, idx: number) => (
                                <Box key={idx} borderWidth="1px" borderColor="gray.300" p={1}>
                                  <chakra.b>{med.nome}</chakra.b> | {med.dosagem} {med.tipo_dosagem} - Via: {med.via}
                                  {med.observacoes && (
                                    <Box fontStyle="italic" color="gray.600" mt={0.5}>
                                      {med.observacoes}
                                    </Box>
                                  )}
                                </Box>
                              ))}
                            </SimpleGrid>
                          ) : (
                            <Text color="gray.500" fontStyle="italic" fontSize="10px">
                              Nenhum medicamento prescrito.
                            </Text>
                          )}
                        </GridItem>
                      </SimpleGrid>
                    </Flex>

                    {/* CONDUTA com flex-1 */}
                    <Flex direction="column" borderBottom="2px solid black" flex={1} minH="120px">
                      <Flex
                        fontWeight="bold"
                        p={1}
                        borderBottom="1px solid black"
                        bg="gray.200"
                        _print={{ bg: 'gray.200' }}
                        textTransform="uppercase"
                        fontSize="10px"
                        letterSpacing="widest"
                        justify="space-between"
                        flexShrink={0}
                      >
                        <chakra.span>Conduta / Tratamento</chakra.span>
                        {atendimento.cid && (
                          <chakra.span bg="black" color="white" px={2} py={0.5} rounded="sm">
                            CID: {atendimento.cid.codigo} - {atendimento.cid.descricao}
                          </chakra.span>
                        )}
                      </Flex>
                      <Box p={2} textAlign="justify" whiteSpace="pre-wrap" flex={1}>
                        {atendimento.conduta || (
                          <chakra.span color="gray.400" fontStyle="italic">
                            Sem registro de conduta...
                          </chakra.span>
                        )}
                      </Box>
                    </Flex>

                    {/* ASSINATURAS com mt-auto */}
                    <Flex direction={{ base: 'column', sm: 'row' }} mt="auto" flexShrink={0}>
                      <Flex
                        w={{ base: 'full', sm: '50%' }}
                        p={4}
                        pt={12}
                        direction="column"
                        align="center"
                        justify="end"
                        textAlign="center"
                      >
                        <Box w="75%" borderTop="1px solid black" mb={1} />
                        <Text fontWeight="bold" fontSize="11px">
                          ASSINATURA DO PACIENTE / RESPONSÁVEL
                        </Text>
                      </Flex>
                      <Flex
                        w={{ base: 'full', sm: '50%' }}
                        p={4}
                        pt={12}
                        direction="column"
                        align="center"
                        justify="end"
                        textAlign="center"
                        bg="gray.50"
                        _print={{ bg: 'gray.50' }}
                        borderTop={{ base: '1px solid black', sm: 'none' }}
                        borderLeft={{ base: 'none', sm: '1px solid black' }}
                      >
                        <Box w="75%" borderTop="1px solid black" mb={1} />
                        <Text fontWeight="bold" fontSize="11px" textTransform="uppercase">
                          Dr(a). {atendimento.profissional?.nome}
                        </Text>
                        <Text fontSize="10px">
                          {atendimento.profissional?.conselho?.sigla}{' '}
                          {atendimento.profissional?.registro_conselho}
                        </Text>
                      </Flex>
                    </Flex>
                  </Flex>

                  <Flex mt={2} fontSize="9px" color="gray.500" justify="space-between">
                    <chakra.span>Impresso por: {user?.nome}</chakra.span>
                    <chakra.span>Data Hora impressão: {new Date().toLocaleString('pt-BR')}</chakra.span>
                  </Flex>
                </Box>
              </Box>
            </Flex>
          </Box>

          {/* Rodapé Editorial */}
          <Flex
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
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
            <HStack gap={2} flexWrap="wrap">
              <Button
                type="button"
                onClick={() => setIsExamesOpen(true)}
                variant="outline"
                h="36px"
                px={3.5}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontSize="xs"
                fontWeight="600"
                gap={1.5}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                <Icon icon="lucide:printer" width={14} height={14} />
                Pedido de Exames
              </Button>
              <Button
                type="button"
                onClick={() => setIsReceitaOpen(true)}
                variant="outline"
                h="36px"
                px={3.5}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontSize="xs"
                fontWeight="600"
                gap={1.5}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                <Icon icon="lucide:printer" width={14} height={14} />
                Receituário
              </Button>
              <Button
                type="button"
                onClick={handleDownloadPDF}
                disabled={isDownloading}
                variant="outline"
                h="36px"
                px={3.5}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                fontWeight="600"
                gap={1.5}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
              >
                <Icon icon="lucide:download" width={14} height={14} />
                {isDownloading ? 'Gerando...' : 'Baixar em PDF'}
              </Button>
              <Button
                type="button"
                onClick={() => gerarPDF()}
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
              >
                <Icon icon="lucide:printer" width={14} height={14} />
                Imprimir Prontuário
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>

      <ReceituarioModal
        isOpen={isReceitaOpen}
        onClose={() => setIsReceitaOpen(false)}
        dados={{
          pacienteNome: atendimento.paciente?.nome || '',
          medicoNome: atendimento.profissional?.nome || '',
          medicamentos: atendimento.produtos || [],
          data: new Date(atendimento.criado_em).toLocaleDateString('pt-BR'),
        }}
      />
      <ExamesModal
        isOpen={isExamesOpen}
        onClose={() => setIsExamesOpen(false)}
        dados={{
          pacienteNome: atendimento.paciente?.nome || '',
          medicoNome: atendimento.profissional?.nome || '',
          exames: atendimento.exames || [],
          data: new Date(atendimento.criado_em).toLocaleDateString('pt-BR'),
        }}
      />
    </>
  );
}
