'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Box, Button, Dialog, Flex, Grid, Heading, IconButton, Portal, Spinner, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { pacienteService } from '@/services/pacienteService';
import type { Paciente } from '@/types/assistencial/paciente';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCartaoSUS, maskCEP, maskCPF, maskTelefone } from '@/utils/masks';

interface PacienteCadastroPrintModalProps {
  pacienteId: number;
  onClose: () => void;
}

export function PacienteCadastroPrintModal({ pacienteId, onClose }: PacienteCadastroPrintModalProps) {
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [emitidoEm] = useState(() => new Date().toLocaleString('pt-BR'));
  const documentoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setCarregando(true);
    setPaciente(null);
    setErro('');
    pacienteService.obterPorId(pacienteId, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setPaciente(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setErro(getApiErrorMessage(error, 'Não foi possível carregar a ficha de cadastro do paciente.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCarregando(false);
      });
    return () => controller.abort();
  }, [pacienteId, tentativa]);

  const imprimir = useReactToPrint({
    contentRef: documentoRef,
    documentTitle: `Cadastro_Paciente_${paciente?.numero_prontuario || pacienteId}`,
    pageStyle: '@page { size: A4 portrait; margin: 10mm; } body { margin: 0; background: white !important; color: black !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    onPrintError: () => toast.error('Não foi possível preparar a impressão da ficha de cadastro.'),
  });

  const instituicao = process.env.NEXT_PUBLIC_CLINIC_NAME || process.env.NEXT_PUBLIC_APP_NAME || 'MedDocs';
  const nascimento = paciente?.data_nascimento?.split('T')[0].split('-').reverse().join('/') || '';
  const sexos: Record<string, string> = { M: 'Masculino', F: 'Feminino', O: 'Outro' };

  return (
    <Dialog.Root open onOpenChange={(details) => { if (!details.open) onClose(); }}>
      <Portal>
        <Dialog.Backdrop bg="blackAlpha.600" backdropFilter="blur(2px)" />
        <Dialog.Positioner p={4} alignItems="center">
          <Dialog.Content my={0} w="calc(100vw - 32px)" maxW="calc(210mm + 104px)" maxH="90dvh" minH={0}
            bg="bg.surface" color="fg.primary" borderWidth="1px" borderColor="border.subtle" borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }} rounded="md" shadow="xl" overflow="hidden" display="flex" flexDirection="column"
            style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
            <Flex px={{ base: 4, md: 6 }} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" align="center" gap={3} flexShrink={0}>
              <Box>
                <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.12em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>PACIENTES • IMPRESSÃO</Text>
                <Dialog.Title fontSize="xl" fontWeight="700" letterSpacing="-0.02em" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Ficha de cadastro</Dialog.Title>
                <Dialog.Description fontSize="xs" color="fg.muted" mt={1}>Confira os dados do paciente antes de imprimir.</Dialog.Description>
              </Box>
              <Dialog.CloseTrigger asChild position="static">
                <IconButton type="button" aria-label="Fechar ficha de cadastro" variant="ghost" size="xs" rounded="sm" color="fg.muted" flexShrink={0}>
                  <Icon icon="lucide:x" width={16} height={16} />
                </IconButton>
              </Dialog.CloseTrigger>
            </Flex>
            <Box flex={1} minH={0} overflow="auto" p={{ base: 4, md: 6 }} bg="bg.subtle">
              {carregando ? (
                <Flex role="status" justify="center" align="center" gap={3} py={10} color="fg.muted" fontSize="sm"><Spinner size="sm" /> Carregando ficha de cadastro…</Flex>
              ) : erro ? (
                <Box p={4} bg="bg.surface" borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.600', _dark: 'rose.400' }} rounded="sm">
                  <Text role="alert" fontSize="sm" color={{ base: 'rose.600', _dark: 'rose.400' }}>{erro}</Text>
                  <Button type="button" mt={3} size="xs" variant="outline" rounded="sm" onClick={() => setTentativa((value) => value + 1)}>Tentar novamente</Button>
                </Box>
              ) : paciente && (
                <Flex w="max-content" minW="100%" justify="center" align="flex-start">
                  <Box
                    ref={documentoRef}
                    bg="white"
                    color="black"
                    w="210mm"
                    minH="297mm"
                    p={6}
                    flexShrink={0}
                    shadow="sm"
                    borderWidth="1px"
                    borderColor="slate.300"
                    fontSize="11px"
                    fontFamily="body"
                    lineHeight={1.4}
                    css={{ '@media print': { width: '100%', minHeight: 0, padding: 0, margin: 0, boxShadow: 'none', border: 'none' } }}
                  >
                    <CabecalhoInstituicao />

                    <Box borderWidth="2px" borderColor="black" bg="white">
                      <Flex borderBottomWidth="2px" borderColor="black" css={{ breakInside: 'avoid' }}>
                        <Flex w="50%" p={2} borderRightWidth="2px" borderColor="black" direction="column" justify="center" minW={0}>

                          <Text fontSize="10px" color="black" mt={1}>FICHA DE CADASTRO DO PACIENTE</Text>
                        </Flex>
                        <Box w="50%" p={2} fontSize="11px" minW={0}>
                          <Text>Nº do Prontuário: <Text as="b" fontVariantNumeric="tabular-nums">{paciente.numero_prontuario}</Text></Text>
                          <Text mt={1}>Data / Hora de emissão: <Text as="b" fontVariantNumeric="tabular-nums">{emitidoEm}</Text></Text>
                        </Box>
                      </Flex>
                      <SecaoFicha titulo="Identificação do paciente">
                        <LinhaFicha>
                          <CampoFicha label="Nome completo" valor={paciente.nome} colunas={4} />
                          <CampoFicha label="Sexo biológico / identidade" valor={sexos[paciente.sexo] || paciente.sexo} />
                        </LinhaFicha>
                        <LinhaFicha>
                          <CampoFicha label="CPF" valor={maskCPF(paciente.cpf || '')} />
                          <CampoFicha label="Data de nascimento" valor={nascimento} />
                          <CampoFicha label="Cartão SUS (CNS)" valor={maskCartaoSUS(paciente.cartao_sus || '')} />
                        </LinhaFicha>
                        <LinhaFicha>
                          <CampoFicha label="Raça / Cor" valor={paciente.raca_cor} colunas={3} />
                          <CampoFicha label="Religião" valor={paciente.religiao} colunas={3} />
                        </LinhaFicha>
                      </SecaoFicha>
                      <SecaoFicha titulo="Filiação">
                        <LinhaFicha><CampoFicha label="Nome completo da mãe" valor={paciente.nome_mae} colunas={6} /></LinhaFicha>
                        <LinhaFicha><CampoFicha label="Nome completo do pai" valor={paciente.nome_pai} colunas={6} /></LinhaFicha>
                      </SecaoFicha>
                      <SecaoFicha titulo="Contato">
                        <LinhaFicha>
                          <CampoFicha label="Telefone" valor={maskTelefone(paciente.telefone || '')} />
                          <CampoFicha label="E-mail" valor={paciente.email} colunas={4} />
                        </LinhaFicha>
                      </SecaoFicha>
                      <SecaoFicha titulo="Endereço">
                        <LinhaFicha>
                          <CampoFicha label="CEP" valor={maskCEP(paciente.cep || '')} />
                          <CampoFicha label="Endereço" valor={paciente.endereco} colunas={4} />
                        </LinhaFicha>
                        <LinhaFicha>
                          <CampoFicha label="Número" valor={paciente.numero} colunas={1} />
                          <CampoFicha label="Bairro" valor={paciente.bairro} colunas={2} />
                          <CampoFicha label="Cidade" valor={paciente.cidade} colunas={2} />
                          <CampoFicha label="UF" valor={paciente.uf} colunas={1} />
                        </LinhaFicha>
                      </SecaoFicha>
                    </Box>
                    <Flex mt={2} fontSize="9px" color="gray.500" justify="space-between" gap={3}>
                      <Text>Ficha de cadastro do paciente</Text>
                      <Text fontVariantNumeric="tabular-nums">Emitido em: {emitidoEm}</Text>
                    </Flex>
                  </Box>
                </Flex>
              )}
            </Box>
            <Flex px={{ base: 4, md: 6 }} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end" gap={3} flexShrink={0}>
              <Button type="button" h="36px" rounded="sm" fontSize="xs" variant="outline" onClick={onClose}>Fechar</Button>
              <Button type="button" h="36px" px={5} rounded="sm" fontSize="xs" disabled={carregando || !paciente || !!erro} onClick={() => imprimir()}
                bg={{ base: 'brand.600', _dark: 'brand.500' }} _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }} color="white">
                <Icon icon="lucide:printer" width={15} height={15} /> Imprimir
              </Button>
            </Flex>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

function SecaoFicha({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box borderBottomWidth="2px" borderColor="black" css={{ '&:last-child': { borderBottomWidth: 0 } }}>
      <Heading as="h2" fontSize="10px" fontWeight="bold" textTransform="uppercase" textAlign="center" letterSpacing="0.08em"
        color="black" bg="gray.200" p={1} borderBottomWidth="1px" borderColor="black" css={{ breakAfter: 'avoid' }}>
        {titulo}
      </Heading>
      {children}
    </Box>
  );
}

function LinhaFicha({ children }: { children: ReactNode }) {
  return (
    <Grid templateColumns="repeat(6, minmax(0, 1fr))" borderBottomWidth="1px" borderColor="black"
      css={{ breakInside: 'avoid', '&:last-child': { borderBottomWidth: 0 } }}>
      {children}
    </Grid>
  );
}

function CampoFicha({ label, valor, colunas = 2 }: { label: string; valor?: string | null; colunas?: number }) {
  return (
    <Box gridColumn={'span ' + colunas} minW={0} p={1.5} borderRightWidth="1px" borderColor="black" color="black"
      overflowWrap="anywhere" whiteSpace="pre-wrap" css={{ '&:last-child': { borderRightWidth: 0 } }}>
      {label}: <Text as="b">{valor || ''}</Text>
    </Box>
  );
}
