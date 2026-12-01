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
import { FichaExame, LaudoExame } from '@/types/assistencial/fichaExame';
import { maskCPF } from '@/utils/masks';

interface LaudoViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  laudoId: number | null;
}

export function LaudoViewModal({ isOpen, onClose, laudoId }: LaudoViewModalProps) {
  const [laudo, setLaudo] = useState<LaudoExame | null>(null);
  const [ficha, setFicha] = useState<FichaExame | null>(null);
  const [loading, setLoading] = useState(true);
  const componentRef = useRef<HTMLDivElement>(null);

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Laudo_${ficha?.paciente?.nome?.replace(/\s+/g, '_') || 'Doc'}_Ficha${ficha?.num_ficha || ''}`,
    onBeforePrint: () => {
      toast.success('Preparando laudo...', { duration: 2000, id: 'pdf-toast' });
      return Promise.resolve();
    },
    onAfterPrint: () => {
      toast.success('Laudo pronto para impressão/PDF!', { id: 'pdf-toast' });
    }
  });

  useEffect(() => {
    if (isOpen && laudoId) {
      setLoading(true);
      fichaExameService.get_laudo_by_id(laudoId)
        .then(async (laudoData) => {
          setLaudo(laudoData);
          if (laudoData.ficha_exame_id) {
            const fichaData = await fichaExameService.get_by_id(laudoData.ficha_exame_id);
            setFicha(fichaData);
          }
        })
        .catch(() => toast.error('Erro ao carregar laudo.'))
        .finally(() => setLoading(false));
    }
  }, [isOpen, laudoId]);

  const formatarData = (data?: string) => {
    if (!data) return '--/--/----';
    return new Date(data).toLocaleDateString('pt-BR');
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

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'CLINICSMART';
  const clinicName = process.env.NEXT_PUBLIC_CLINIC_NAME;

  if (!isOpen) return null;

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
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p="4"
        color="fg.primary"
        overflow="hidden"
        _print={{ p: 0, bg: 'white' }}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="5xl"
          h="92vh"
          direction="column"
          overflow="hidden"
          _print={{
            shadow: 'none',
            borderWidth: '0',
            rounded: 'none',
            w: 'full',
            maxW: 'none',
            h: 'auto',
            overflow: 'visible',
          }}
        >
          {/* CABEÇALHO DO MODAL */}
          <Flex
            px="6"
            py="4"
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            justify="space-between"
            align="center"
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <Flex align="center" gap="3.5">
              <Flex
                w="11"
                h="11"
                rounded="xl"
                bg="brand.100"
                _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
                align="center"
                justify="center"
                color="brand.600"
                flexShrink={0}
              >
                <Icon icon="mdi:file-text-outline" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap="2.5" wrap="wrap">
                  <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    Laudo de Exame
                  </Heading>
                  {ficha && (
                    <Badge
                      colorPalette="brand"
                      variant="subtle"
                      rounded="full"
                      px="2.5"
                      py="0.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      fontFamily="mono"
                      display="inline-flex"
                      alignItems="center"
                      gap="1.5"
                    >
                      <Box w="1.5" h="1.5" rounded="full" bg="brand.600" _dark={{ bg: 'brand.400' }} />
                      Ficha #{ficha.num_ficha}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Visualização do laudo técnico para impressão
                </Text>
              </Box>
            </Flex>
            <IconButton
              type="button"
              aria-label="Fechar"
              title="Fechar"
              size="sm"
              variant="ghost"
              color="fg.muted"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
              rounded="lg"
              onClick={onClose}
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          {/* ÁREA DO DOCUMENTO */}
          <Box
            p={{ base: 4, sm: 8 }}
            overflowY="auto"
            bg="bg.muted"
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
            ) : !laudo || !ficha ? (
              <Box textAlign="center" py="12" color="fg.muted">
                Laudo não encontrado.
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
                    {/* 1. CABECALHO INSTITUCIONAL */}
                    <Flex borderBottomWidth="2px" borderColor="black" flexShrink={0}>
                      <Flex w="50%" p="2" borderRightWidth="2px" borderColor="black" direction="column" justify="center">
                        <Text as="h1" fontWeight="bold" fontSize="lg" textTransform="uppercase">
                          {clinicName || appName}
                        </Text>
                        <Text fontSize="10px" fontWeight="bold">
                          LAUDO DE EXAME
                        </Text>
                      </Flex>
                      <SimpleGrid w="50%" p="2" columns={2} gap="1" fontSize="11px">
                        <Box>Nº Laudo: <b>{laudo.id}</b></Box>
                        <Box>Nº Ficha: <b>{ficha.num_ficha}</b></Box>
                        <Box>Data Emissao: <b>{formatarData(laudo.criado_em)}</b></Box>
                      </SimpleGrid>
                    </Flex>

                    {/* 2. IDENTIFICACAO DO PACIENTE */}
                    <Flex direction="column" borderBottomWidth="2px" borderColor="black" flexShrink={0}>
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
                        Identificacao do Paciente
                      </Box>
                      <Flex borderBottomWidth="1px" borderColor="black">
                        <Box w="60%" p="1" borderRightWidth="1px" borderColor="black">
                          Nome: <Box as="b" textTransform="uppercase">{ficha.paciente?.nome || '___'}</Box>
                        </Box>
                        <Box w="20%" p="1" borderRightWidth="1px" borderColor="black">
                          Idade: <b>{calcularIdade(ficha.paciente?.data_nascimento)}</b>
                        </Box>
                        <Box w="20%" p="1">
                          Sexo: <b>{ficha.paciente?.sexo || '___'}</b>
                        </Box>
                      </Flex>
                      <Flex borderBottomWidth="1px" borderColor="black">
                        <Box w="33.333%" p="1" borderRightWidth="1px" borderColor="black">
                          CPF: <b>{maskCPF(ficha.paciente?.cpf || '') || 'Nao informado'}</b>
                        </Box>
                        <Box w="33.333%" p="1" borderRightWidth="1px" borderColor="black">
                          Nasc.: <b>{formatarData(ficha.paciente?.data_nascimento)}</b>
                        </Box>
                        <Box w="33.333%" p="1">
                          Prontuario: <b>{ficha.paciente?.numero_prontuario || 'N/A'}</b>
                        </Box>
                      </Flex>
                      <Flex>
                        <Box w="50%" p="1" borderRightWidth="1px" borderColor="black">
                          Tipo de Exame: <Box as="b" textTransform="uppercase">{ficha.tipo_exame?.nome || '___'}</Box>
                        </Box>
                        <Box w="50%" p="1">
                          Exame: <Box as="b" textTransform="uppercase">{ficha.exame?.nome || '___'}</Box>
                        </Box>
                      </Flex>
                    </Flex>

                    {/* 3. IDENTIFICACAO DO PROFISSIONAL */}
                    <Flex borderBottomWidth="2px" borderColor="black" bg="gray.50" _print={{ bg: 'gray.50' }} flexShrink={0}>
                      <Box w="50%" p="1" borderRightWidth="1px" borderColor="black">
                        Profissional: <Box as="b" textTransform="uppercase">Dr(a). {laudo.profissional?.nome || ficha.profissional?.nome || '___'}</Box>
                      </Box>
                      <Box w="50%" p="1">
                        Conselho/Registro: <b>{laudo.profissional?.registro_conselho || ficha.profissional?.registro_conselho || '___'}</b>
                      </Box>
                    </Flex>

                    {/* 4. INDICACAO CLINICA */}
                    {ficha.indicacao_clinica && (
                      <Flex direction="column" borderBottomWidth="2px" borderColor="black" flexShrink={0}>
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
                          Indicação Clínica
                        </Box>
                        <Box p="2" whiteSpace="pre-wrap">
                          {ficha.indicacao_clinica}
                        </Box>
                      </Flex>
                    )}

                    {/* 5. CONTEUDO DO LAUDO */}
                    <Flex direction="column" borderBottomWidth="2px" borderColor="black" flex="1" minH="80px">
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
                        Laudo
                      </Box>
                      <Box p="2" whiteSpace="pre-wrap" flex="1">
                        {laudo.conteudo || (
                          <Box as="span" color="gray.400" fontStyle="italic">
                            Nenhum conteudo registrado...
                          </Box>
                        )}
                      </Box>
                    </Flex>

                    {/* 6. ASSINATURAS */}
                    <Flex mt="auto" flexShrink={0}>
                      <Flex
                        w={{ base: 'full', sm: '50%' }}
                        p="4"
                        pt="10"
                        direction="column"
                        align="center"
                        justify="flex-end"
                        textAlign="center"
                        borderRightWidth="1px"
                        borderColor="black"
                      >
                        <Box w="75%" borderTopWidth="1px" borderColor="black" mb="1" />
                        <Text fontWeight="bold" fontSize="11px">
                          ASSINATURA DO PACIENTE / RESPONSÁVEL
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
                          Dr(a). {laudo.profissional?.nome || ficha.profissional?.nome || '____________________________'}
                        </Text>
                        <Text fontSize="10px">
                          {laudo.profissional?.registro_conselho || ficha.profissional?.registro_conselho || 'CR: ________'}
                        </Text>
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

          {/* BOTÕES DO FOOTER */}
          <Flex
            px="6"
            py="4"
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            wrap="wrap"
            justify="flex-end"
            flexShrink={0}
            gap="2.5"
            _print={{ display: 'none' }}
          >
            <Button
              type="button"
              variant="outline"
              bg="bg.surface"
              borderColor="border.subtle"
              color="fg.secondary"
              rounded="xl"
              px="4"
              py="2.5"
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              _hover={{ bg: 'bg.muted' }}
              onClick={onClose}
            >
              Fechar
            </Button>
            <Button
              type="button"
              colorPalette="brand"
              rounded="xl"
              px="5"
              py="2.5"
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              shadow="xs"
              onClick={() => gerarPDF()}
            >
              <Icon icon="lucide:printer" width={16} height={16} />
              Imprimir Laudo
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
