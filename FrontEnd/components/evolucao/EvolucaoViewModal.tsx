'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useRef } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Evolucao } from '@/types/internacao/evolucao';
import { Internacao } from '@/types/internacao/internacao';
import { Icon } from '@iconify/react';

interface EvolucaoViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  evolucao?: Evolucao | null;
  evolucoes?: Evolucao[];
  internacao: Internacao | null;
}

export function EvolucaoViewModal({ isOpen, onClose, evolucao, evolucoes, internacao }: EvolucaoViewModalProps) {
  const componentRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  // Consolida as evoluções para visualização (array das selecionadas ou a única passada por prop)
  // Ordena por data (da mais antiga para a mais recente) para leitura fluida
  const evolucoesList = evolucoes && evolucoes.length > 0
    ? [...evolucoes].sort((a, b) => new Date(a.data_registro).getTime() - new Date(b.data_registro).getTime())
    : (evolucao ? [evolucao] : []);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Evolucoes_${internacao?.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`,
    onBeforePrint: () => {
      toast.success('A preparar documento...', { duration: 2000, id: 'print-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Documento pronto!');
    },
  });

  if (!isOpen || evolucoesList.length === 0 || !internacao) return null;

  const calcularIdade = (dataStr?: string) => {
    if (!dataStr) return '';
    const hoje = new Date();
    const nascimento = new Date(dataStr);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const m = hoje.getMonth() - nascimento.getMonth();

    if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) {
      idade--;
    }

    const meses = hoje.getMonth() - nascimento.getMonth() + (hoje.getDate() < nascimento.getDate() ? -1 : 0);
    const mFinal = meses < 0 ? 12 + meses : meses;

    return `${idade}A e ${mFinal}M`;
  };

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'Clinicsmart';

  const getEspecialidadeExibicao = (evo: Evolucao) => {
    if (evo.profissional?.especialidades && evo.profissional.especialidades.length > 0) {
      return evo.profissional.especialidades.map((e) => e.nome).join(', ');
    }
    return evo.profissional?.conselho?.nome || 'N/A';
  };

  return (
    <>
      <style>{`
        @media print {
          @page {
            margin: 15mm;
            size: A4;
          }
          body {
            background: white !important;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>

      <Flex
        position="fixed"
        inset={0}
        zIndex={80}
        align="center"
        justify="center"
        bg="rgba(15, 23, 42, 0.7)"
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
          bg={{ base: 'slate.50', _dark: 'slate.800' }}
          rounded="xl"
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
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'white', _dark: 'rgba(2, 6, 23, 0.8)' }}
            justify="space-between"
            align="center"
            flexShrink={0}
            css={{ '@media print': { display: 'none' } }}
          >
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="semibold"
              color="fg.primary"
              display="flex"
              alignItems="center"
              gap={2}
            >
              <Box color="blue.600">
                <Icon icon="lucide:file-text" width={20} height={20} />
              </Box>
              {evolucoesList.length > 1
                ? `Registro Contínuo de Evoluções (${evolucoesList.length})`
                : 'Ficha de Evolução Clínica'}
            </Heading>
            <IconButton
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Fechar visualização"
              color="slate.400"
              rounded="lg"
              _hover={{ color: 'red.600', bg: 'red.50' }}
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          {/* Área de Visualização / Impressão */}
          <Box
            p={{ base: 4, sm: 8 }}
            overflowY="auto"
            bg="slate.200"
            flex={1}
            css={{
              '@media print': {
                padding: 0,
                background: 'white',
                overflow: 'visible',
              },
            }}
          >
            <Flex justify="center" align="flex-start">
              <Flex
                direction="column"
                w="full"
                maxW="210mm"
                bg="white"
                p={{ base: 6, sm: 8 }}
                minH="250mm"
                shadow="sm"
                css={{
                  '@media print': {
                    width: '100%',
                    maxWidth: 'none',
                    boxShadow: 'none',
                  },
                }}
              >
                <Flex
                  ref={componentRef}
                  direction="column"
                  flex={1}
                  w="full"
                  color="black"
                  fontFamily="body"
                  lineHeight="tight"
                >
                  <CabecalhoInstituicao />

                  {/* Cabeçalho do Documento */}
                  <Flex
                    justify="space-between"
                    align="center"
                    borderBottomWidth="2px"
                    borderColor="black"
                    pb={2}
                    mb={4}
                  >

                  </Flex>

                  <Box textAlign="center" mb={6}>
                    <Heading
                      as="h2"
                      fontSize="xl"
                      fontWeight="bold"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      color="black"
                    >
                      {evolucoesList.length > 1 ? 'Evoluções Clínicas' : 'Evolução Clínica'}
                    </Heading>
                  </Box>

                  {/* Tabela de Dados do Paciente (ÚNICA) */}
                  <Box
                    mb={6}
                    p={4}
                    borderWidth="1px"
                    borderColor="slate.300"
                    rounded="lg"
                    fontSize="sm"
                    css={{ '@media print': { borderColor: 'black' } }}
                  >
                    <Grid templateColumns="repeat(12, 1fr)" columnGap={4} rowGap={2}>
                      <GridItem colSpan={8}>
                        <Text as="span" fontWeight="bold">Paciente: </Text>
                        <Text as="span" textTransform="uppercase">{internacao.paciente?.nome}</Text>
                      </GridItem>
                      <GridItem colSpan={4}>
                        <Text as="span" fontWeight="bold">Prontuário: </Text>
                        {internacao.paciente?.numero_prontuario}
                      </GridItem>

                      <GridItem colSpan={4}>
                        <Text as="span" fontWeight="bold">Dt. Nascimento: </Text>
                        {internacao.paciente?.data_nascimento
                          ? new Date(internacao.paciente.data_nascimento).toLocaleDateString('pt-BR')
                          : ''}
                      </GridItem>
                      <GridItem colSpan={4}>
                        <Text as="span" fontWeight="bold">Idade: </Text>
                        {calcularIdade(internacao.paciente?.data_nascimento)}
                      </GridItem>
                      <GridItem colSpan={4}>
                        <Text as="span" fontWeight="bold">Sexo: </Text>
                        <Text as="span" textTransform="uppercase">
                          {internacao.paciente?.sexo === 'M'
                            ? 'Masculino'
                            : internacao.paciente?.sexo === 'F'
                              ? 'Feminino'
                              : 'Outro'}
                        </Text>
                      </GridItem>

                      <GridItem colSpan={12}>
                        <Text as="span" fontWeight="bold">Mãe: </Text>
                        <Text as="span" textTransform="uppercase">{internacao.paciente?.nome_mae}</Text>
                      </GridItem>

                      <GridItem colSpan={6}>
                        <Text as="span" fontWeight="bold">Unidade/Leito: </Text>
                        <Text as="span" textTransform="uppercase">
                          {internacao.setor?.nome} - {internacao.leito?.numero}
                        </Text>
                      </GridItem>
                      <GridItem colSpan={6}>
                        <Text as="span" fontWeight="bold">Dt. Internação: </Text>
                        {new Date(internacao.data_internacao).toLocaleString('pt-BR')}
                      </GridItem>
                    </Grid>
                  </Box>

                  {/* Lista Contínua de Evoluções */}
                  <Stack flex={1} gap={8}>
                    {evolucoesList.map((evo, index) => (
                      <Box
                        key={evo.id}
                        borderTopWidth={index > 0 ? '2px' : undefined}
                        borderStyle={index > 0 ? 'dashed' : undefined}
                        borderColor={index > 0 ? 'slate.300' : undefined}
                        pt={index > 0 ? 8 : undefined}
                        css={
                          index > 0
                            ? { '@media print': { borderColor: '#9ca3af' } }
                            : undefined
                        }
                      >
                        {/* Informações da Evolução (Separador) */}
                        <Box
                          bg="slate.50"
                          p={3}
                          rounded="md"
                          mb={4}
                          css={{
                            '@media print': {
                              background: 'transparent',
                              borderBottom: '1px solid black',
                              padding: 0,
                              paddingBottom: '8px',
                              borderRadius: 0,
                            },
                          }}
                        >
                          <Flex justify="space-between" align="flex-start" flexWrap="wrap" gap={2}>
                            <Box>
                              <Text
                                fontWeight="bold"
                                fontSize="md"
                                color="slate.800"
                                css={{ '@media print': { color: 'black' } }}
                              >
                                {new Date(evo.data_registro).toLocaleString('pt-BR')} - Dr(a) {evo.profissional?.nome}
                              </Text>
                              <Text
                                fontSize="xs"
                                fontWeight="semibold"
                                color="slate.600"
                                mt={1}
                                textTransform="uppercase"
                                css={{ '@media print': { color: '#374151' } }}
                              >
                                {evo.profissional?.conselho?.sigla}: {evo.profissional?.registro_conselho} {' | '} Especialidade: {getEspecialidadeExibicao(evo)}
                              </Text>
                            </Box>
                            <Box
                              textAlign="right"
                              fontSize="xs"
                              color="slate.600"
                              css={{ '@media print': { color: '#374151' } }}
                            >
                              <Text>
                                Evolução: <Text as="span" fontWeight="bold">#{evo.id}</Text>
                              </Text>
                              <Text>
                                Tempo de Internação:{' '}
                                <Text as="span" fontWeight="bold">{internacao.quant_dias || 0}º dia(s)</Text>
                              </Text>
                            </Box>
                          </Flex>
                        </Box>

                        {/* Texto da Evolução */}
                        <Box
                          mb={6}
                          whiteSpace="pre-wrap"
                          textAlign="justify"
                          lineHeight="relaxed"
                          color="slate.800"
                          css={{ '@media print': { color: 'black' } }}
                        >
                          {evo.descricao}
                        </Box>

                        {/* Assinatura Individual (Evita quebra de página dentro deste bloco ao imprimir) */}
                        <Flex
                          direction="column"
                          align="flex-end"
                          textAlign="center"
                          mt={8}
                          css={{ '@media print': { breakInside: 'avoid' } }}
                        >
                          <Box w={64} borderTopWidth="1px" borderColor="black" mb={1} />
                          <Text fontWeight="bold" textTransform="uppercase" fontSize="sm">
                            Dr(a) {evo.profissional?.nome}
                          </Text>
                          <Text fontSize="10px">
                            {evo.profissional?.conselho?.sigla}: {evo.profissional?.registro_conselho}
                          </Text>
                        </Flex>
                      </Box>
                    ))}
                  </Stack>

                  {/* Rodapé do Documento */}
                  <Flex
                    mt={12}
                    pt={2}
                    borderTopWidth="1px"
                    borderColor="slate.300"
                    justify="space-between"
                    fontSize="9px"
                    color="slate.500"
                    fontStyle="italic"
                    css={{ '@media print': { breakInside: 'avoid' } }}
                  >
                    <Text as="span" fontWeight="bold">*** Documento Impresso ***</Text>
                    <Text as="span">
                      Data de Emissão: {new Date().toLocaleString('pt-BR')} por {user?.nome?.toUpperCase()}
                    </Text>
                  </Flex>
                </Flex>
              </Flex>
            </Flex>
          </Box>

          {/* Rodapé do Modal */}
          <HStack
            px={6}
            py={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'white', _dark: 'rgba(15, 23, 42, 0.5)' }}
            justify="flex-end"
            flexShrink={0}
            gap={3}
            css={{ '@media print': { display: 'none' } }}
          >
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              px={6}
              py={2.5}
              bg={{ base: 'white', _dark: 'slate.800' }}
              borderColor={{ base: 'slate.300', _dark: 'slate.600' }}
              color="fg.secondary"
              fontWeight="bold"
              rounded="xl"
              fontSize="sm"
              shadow="sm"
              _hover={{ bg: { base: 'slate.100', _dark: 'slate.700' } }}
            >
              Fechar
            </Button>
            <Button
              type="button"
              onClick={() => handlePrint()}
              px={6}
              py={2.5}
              bg="blue.600"
              color="white"
              fontWeight="bold"
              rounded="xl"
              fontSize="sm"
              shadow="md"
              _hover={{ bg: 'blue.700' }}
            >
              <Icon icon="lucide:printer" width={16} height={16} />
              Imprimir {evolucoesList.length > 1 ? 'Evoluções' : 'Evolução'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </>
  );
}
