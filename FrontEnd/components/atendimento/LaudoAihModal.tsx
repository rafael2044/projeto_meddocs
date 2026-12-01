'use client';

import { useState, useEffect, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Atendimento } from '@/types/assistencial/atendimento';
import type { Paciente } from '@/types/assistencial/paciente';
import type { Internacao } from '@/types/internacao/internacao';
import type { LaudoAih } from '@/types/internacao/laudoAih';
import type { Setor } from '@/types/estoque/estoque';
import { setorService } from '@/services/setorService';
import {
  admissaoService,
  type OpcaoInternacao,
  type ReferenciaInternacao,
} from '@/services/admissaoService';
import { laudoAihService } from '@/services/laudoAihService';
import { getApiErrorMessage } from '@/utils/apiError';
import { Icon } from '@iconify/react';
import { LaudoAihViewModal } from './LaudoAihViewModal';
import { PacienteCabecalhoResumo } from './historico-saude/PacienteCabecalhoResumo';

interface LaudoAihModalProps {
  isOpen: boolean;
  onClose: () => void;
  atendimento?: Atendimento | null;
  internacao?: Internacao | null;
  paciente?: Paciente | null;
  onSaved?: (laudo: LaudoAih) => void;
}

interface CidRef {
  id: number;
  codigo: string;
  descricao: string;
}

interface ProcedimentoRef {
  id: number;
  codigo?: string;
  nome: string;
}

export function LaudoAihModal({
  isOpen,
  onClose,
  atendimento,
  internacao,
  paciente,
  onSaved,
}: LaudoAihModalProps) {
  const [laudoSalvo, setLaudoSalvo] = useState<LaudoAih | null>(null);
  const [sinaisSintomas, setSinaisSintomas] = useState('');
  const [condicoesJustificam, setCondicoesJustificam] = useState('');
  const [resultadosProvas, setResultadosProvas] = useState('');

  const [procedimentoSel, setProcedimentoSel] = useState<ProcedimentoRef | null>(null);
  const [buscaProc, setBuscaProc] = useState('');
  const [opcoesProc, setOpcoesProc] = useState<ProcedimentoRef[]>([]);
  const [mostrarOpcoesProc, setMostrarOpcoesProc] = useState(false);

  const [cidPrincipalSel, setCidPrincipalSel] = useState<CidRef | null>(null);
  const [buscaCidPrincipal, setBuscaCidPrincipal] = useState('');
  const [opcoesCidPrincipal, setOpcoesCidPrincipal] = useState<CidRef[]>([]);
  const [mostrarCidPrincipal, setMostrarCidPrincipal] = useState(false);

  const [cidSecundarioSel, setCidSecundarioSel] = useState<CidRef | null>(null);
  const [buscaCidSecundario, setBuscaCidSecundario] = useState('');
  const [opcoesCidSecundario, setOpcoesCidSecundario] = useState<CidRef[]>([]);
  const [mostrarCidSecundario, setMostrarCidSecundario] = useState(false);

  const [cidCausasSel, setCidCausasSel] = useState<CidRef | null>(null);
  const [buscaCidCausas, setBuscaCidCausas] = useState('');
  const [opcoesCidCausas, setOpcoesCidCausas] = useState<CidRef[]>([]);
  const [mostrarCidCausas, setMostrarCidCausas] = useState(false);

  const [mesmoEstabelecimentoExecutante, setMesmoEstabelecimentoExecutante] = useState(true);

  const [clinicaId, setClinicaId] = useState<string>('');
  const [caraterId, setCaraterId] = useState<string>('');
  const [setorSugeridoId, setSetorSugeridoId] = useState<string>('');

  const [clinicas, setClinicas] = useState<OpcaoInternacao[]>([]);
  const [carateres, setCarateres] = useState<OpcaoInternacao[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);

  const [isSaving, setIsSaving] = useState(false);

  const isModoInternacao = Boolean(internacao && !atendimento);

  useEffect(() => {
    if (!isOpen) return;
    setLaudoSalvo(null);
    carregarListas();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    if (atendimento) {
      setSinaisSintomas(atendimento.queixa_principal || atendimento.anamnese || '');
      setCondicoesJustificam(
        atendimento.conduta || 'Necessidade de monitoramento e intervenção hospitalar contínua.',
      );
      const examesPreenchidos = atendimento.exames?.map((e: any) => e.nome).join(', ');
      setResultadosProvas(
        examesPreenchidos
          ? `Solicitados: ${examesPreenchidos}`
          : 'Aguardando exames laboratoriais / imagem.',
      );
      setProcedimentoSel(null);
      setBuscaProc('');
      if (atendimento.cid && atendimento.cid_id) {
        setCidPrincipalSel({
          id: atendimento.cid_id,
          codigo: atendimento.cid.codigo,
          descricao: atendimento.cid.descricao,
        });
        setBuscaCidPrincipal(`${atendimento.cid.codigo} - ${atendimento.cid.descricao}`);
      } else {
        setCidPrincipalSel(null);
        setBuscaCidPrincipal('');
      }
      setCidSecundarioSel(null);
      setBuscaCidSecundario('');
      setCidCausasSel(null);
      setBuscaCidCausas('');
      setMesmoEstabelecimentoExecutante(true);
      setClinicaId('');
      setCaraterId('');
      setSetorSugeridoId('');
    } else if (internacao) {
      setSinaisSintomas(internacao.motivo_internacao || '');
      setCondicoesJustificam(
        internacao.motivo_internacao ||
          'Necessidade de acompanhamento e tratamento em regime hospitalar.',
      );
      setResultadosProvas('');
      if (internacao.procedimento && internacao.procedimento_id) {
        setProcedimentoSel({
          id: internacao.procedimento_id,
          nome: internacao.procedimento.nome,
        });
        setBuscaProc(internacao.procedimento.nome);
      } else {
        setProcedimentoSel(null);
        setBuscaProc('');
      }
      if (internacao.cid_principal && internacao.cid_principal_id) {
        setCidPrincipalSel({
          id: internacao.cid_principal_id,
          codigo: internacao.cid_principal.codigo,
          descricao: internacao.cid_principal.descricao,
        });
        setBuscaCidPrincipal(
          `${internacao.cid_principal.codigo} - ${internacao.cid_principal.descricao}`,
        );
      } else {
        setCidPrincipalSel(null);
        setBuscaCidPrincipal('');
      }
      setCidSecundarioSel(null);
      setBuscaCidSecundario('');
      setCidCausasSel(null);
      setBuscaCidCausas('');
      setMesmoEstabelecimentoExecutante(true);
      setClinicaId(internacao.clinica_id ? String(internacao.clinica_id) : '');
      setCaraterId(internacao.carater_id ? String(internacao.carater_id) : '');
      setSetorSugeridoId(internacao.setor_id ? String(internacao.setor_id) : '');
    } else if (paciente) {
      setSinaisSintomas('');
      setCondicoesJustificam('');
      setResultadosProvas('');
      setProcedimentoSel(null);
      setBuscaProc('');
      setCidPrincipalSel(null);
      setBuscaCidPrincipal('');
      setCidSecundarioSel(null);
      setBuscaCidSecundario('');
      setCidCausasSel(null);
      setBuscaCidCausas('');
      setMesmoEstabelecimentoExecutante(true);
      setClinicaId('');
      setCaraterId('');
      setSetorSugeridoId('');
    }
  }, [isOpen, atendimento, internacao, paciente]);

  useEffect(() => {
    if (!isOpen || laudoSalvo || buscaProc.trim().length < 2) {
      setOpcoesProc([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await admissaoService.buscar('procedimento', buscaProc.trim(), ctrl.signal);
        setOpcoesProc(
          res.map((r: ReferenciaInternacao) => ({ id: r.id, codigo: r.codigo, nome: r.nome })),
        );
      } catch {
        // abortado
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [buscaProc, isOpen, laudoSalvo]);

  useEffect(() => {
    if (!isOpen || laudoSalvo || buscaCidPrincipal.trim().length < 2) {
      setOpcoesCidPrincipal([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await admissaoService.buscar('cid', buscaCidPrincipal.trim(), ctrl.signal);
        setOpcoesCidPrincipal(
          res.map((r: ReferenciaInternacao) => ({
            id: r.id,
            codigo: r.codigo || '',
            descricao: r.descricao || r.nome || '',
          })),
        );
      } catch {
        // abortado
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [buscaCidPrincipal, isOpen, laudoSalvo]);

  useEffect(() => {
    if (!isOpen || laudoSalvo || buscaCidSecundario.trim().length < 2) {
      setOpcoesCidSecundario([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await admissaoService.buscar('cid', buscaCidSecundario.trim(), ctrl.signal);
        setOpcoesCidSecundario(
          res.map((r: ReferenciaInternacao) => ({
            id: r.id,
            codigo: r.codigo || '',
            descricao: r.descricao || r.nome || '',
          })),
        );
      } catch {
        // abortado
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [buscaCidSecundario, isOpen, laudoSalvo]);

  useEffect(() => {
    if (!isOpen || laudoSalvo || buscaCidCausas.trim().length < 2) {
      setOpcoesCidCausas([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await admissaoService.buscar('cid', buscaCidCausas.trim(), ctrl.signal);
        setOpcoesCidCausas(
          res.map((r: ReferenciaInternacao) => ({
            id: r.id,
            codigo: r.codigo || '',
            descricao: r.descricao || r.nome || '',
          })),
        );
      } catch {
        // abortado
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [buscaCidCausas, isOpen, laudoSalvo]);

  const carregarListas = async () => {
    try {
      const [resSetores, resClinicas, resCarateres] = await Promise.all([
        setorService.lists(0, 100, undefined, true, { possui_leitos: true }),
        admissaoService.listar('clinica'),
        admissaoService.listar('carater'),
      ]);
      setSetores(resSetores.dados || []);
      setClinicas(resClinicas || []);
      setCarateres(resCarateres || []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!sinaisSintomas.trim()) {
      toast.error('Informe os principais sinais e sintomas clínicos.');
      return;
    }
    if (!condicoesJustificam.trim()) {
      toast.error('Informe as condições que justificam a internação.');
      return;
    }

    setIsSaving(true);
    try {
      const salvo = await laudoAihService.criar({
        atendimento_id: atendimento?.id ?? null,
        internacao_id: internacao?.id ?? null,
        paciente_id: atendimento?.paciente_id ?? internacao?.paciente_id ?? paciente?.id ?? null,
        medico_solicitante_id: atendimento?.profissional_id ?? internacao?.medico_id ?? null,
        especialidade_id: atendimento?.especialidade_id ?? internacao?.especialidade_id ?? null,
        cid_principal_id: cidPrincipalSel?.id ?? null,
        cid_secundario_id: cidSecundarioSel?.id ?? null,
        cid_causas_associadas_id: cidCausasSel?.id ?? null,
        procedimento_id: procedimentoSel?.id ?? null,
        carater_id: caraterId ? Number(caraterId) : null,
        clinica_id: clinicaId ? Number(clinicaId) : null,
        setor_sugerido_id: setorSugeridoId ? Number(setorSugeridoId) : null,
        sinais_sintomas: sinaisSintomas.trim(),
        condicoes_justificam: condicoesJustificam.trim(),
        resultados_provas: resultadosProvas.trim() || null,
        mesmo_estabelecimento_executante: mesmoEstabelecimentoExecutante,
      });

      toast.success(
        isModoInternacao
          ? 'Laudo AIH vinculado à internação com sucesso!'
          : 'Solicitação de internação registrada com sucesso!',
      );
      onSaved?.(salvo);
      setLaudoSalvo(salvo);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao salvar Laudo AIH.'));
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  // Após finalizar o preenchimento, abre automaticamente o modal de visualização/impressão
  if (laudoSalvo) {
    return (
      <LaudoAihViewModal
        isOpen
        laudo={laudoSalvo}
        onClose={() => {
          setLaudoSalvo(null);
          onClose();
        }}
      />
    );
  }

  if (!atendimento && !internacao && !paciente) return null;

  const pacienteAtual = atendimento?.paciente || internacao?.paciente || paciente || null;
  const pacienteNome = pacienteAtual?.nome || '';

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'semibold',
    color: 'fg.secondary',
    mb: 1.5,
  };

  const textareaStyles = {
    w: 'full',
    px: 3.5,
    py: 2.5,
    bg: 'bg.surface',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    color: 'fg.primary',
    rounded: 'xl',
    fontSize: 'sm',
    resize: 'none' as const,
    _placeholder: { color: 'fg.muted' },
    _focus: {
      borderColor: 'brand.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    },
  };

  const inputWithIconStyles = {
    w: 'full',
    pl: 10,
    pr: 3.5,
    py: 2.5,
    h: 'auto',
    bg: 'bg.surface',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    color: 'fg.primary',
    rounded: 'xl',
    fontSize: 'sm',
    _placeholder: { color: 'fg.muted' },
    _focus: {
      borderColor: 'brand.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    },
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={100}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
      color="fg.primary"
      overflow="hidden"
    >
      <Flex
        as="form"
        onSubmit={handleSubmit}
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="2xl"
        maxH="92vh"
        direction="column"
        overflow="hidden"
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
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:activity" width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {isModoInternacao
                  ? 'Preencher Laudo AIH da Internação'
                  : 'Solicitação de Internação (Laudo AIH)'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {pacienteNome ? `Paciente: ${pacienteNome}` : 'Solicitação de Autorização de Internação Hospitalar'}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            onClick={onClose}
            disabled={isSaving}
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            aria-label="Fechar"
            title="Fechar"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Formulário com scroll seguro */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={5}>
            {/* Cabeçalho de Identificação do Paciente */}
            {pacienteAtual && <PacienteCabecalhoResumo paciente={pacienteAtual} />}

            {/* Seção 1: Revisão Clínica */}
            <VStack
              p={5}
              rounded="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              gap={4}
              align="stretch"
            >
              <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                <Flex
                  w={7}
                  h={7}
                  rounded="lg"
                  bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  align="center"
                  justify="center"
                >
                  <Icon icon="lucide:clipboard-list" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    Revisão Clínica
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Justificativa médica para a internação
                  </Text>
                </Box>
              </HStack>

              <Box>
                <chakra.label {...labelStyles}>Principais Sinais e Sintomas *</chakra.label>
                <Textarea
                  rows={3}
                  value={sinaisSintomas}
                  onChange={(e) => setSinaisSintomas(e.target.value)}
                  placeholder="Descreva os principais sinais e sintomas clínicos..."
                  {...textareaStyles}
                />
              </Box>

              <Box>
                <chakra.label {...labelStyles}>Condições que Justificam a Internação *</chakra.label>
                <Textarea
                  rows={3}
                  value={condicoesJustificam}
                  onChange={(e) => setCondicoesJustificam(e.target.value)}
                  placeholder="Descreva as condições clínicas que justificam a internação..."
                  {...textareaStyles}
                />
              </Box>

              <Box>
                <chakra.label {...labelStyles}>Resultados de Provas Diagnósticas</chakra.label>
                <Textarea
                  rows={2}
                  value={resultadosProvas}
                  onChange={(e) => setResultadosProvas(e.target.value)}
                  placeholder="Exames laboratoriais, imagem ou provas realizadas..."
                  {...textareaStyles}
                />
              </Box>
            </VStack>

            {/* Seção 2: Parâmetros da Internação */}
            <VStack
              p={5}
              rounded="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              gap={4}
              align="stretch"
            >
              <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                <Flex
                  w={7}
                  h={7}
                  rounded="lg"
                  bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  align="center"
                  justify="center"
                >
                  <Icon icon="lucide:settings" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    Parâmetros da Internação
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    CID, procedimento, clínica, caráter e setor sugerido
                  </Text>
                </Box>
              </HStack>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                {/* CID Principal */}
                <Box position="relative">
                  <chakra.label {...labelStyles}>CID Principal</chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:stethoscope" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={buscaCidPrincipal}
                      onFocus={() => setMostrarCidPrincipal(true)}
                      onBlur={() => setTimeout(() => setMostrarCidPrincipal(false), 180)}
                      onChange={(e) => {
                        setBuscaCidPrincipal(e.target.value);
                        setCidPrincipalSel(null);
                        setMostrarCidPrincipal(true);
                      }}
                      placeholder="Código ou descrição do CID..."
                      {...inputWithIconStyles}
                    />
                  </Box>
                  {mostrarCidPrincipal && opcoesCidPrincipal.length > 0 && (
                    <Box
                      position="absolute"
                      zIndex={20}
                      w="full"
                      mt={1}
                      maxH="44"
                      overflowY="auto"
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="xl"
                      boxShadow="lg"
                    >
                      {opcoesCidPrincipal.map((cid) => (
                        <chakra.button
                          key={cid.id}
                          type="button"
                          w="full"
                          textAlign="left"
                          px={3}
                          py={2}
                          fontSize="xs"
                          color="fg.primary"
                          _hover={{ bg: 'bg.subtle' }}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setCidPrincipalSel(cid);
                            setBuscaCidPrincipal(`${cid.codigo} - ${cid.descricao}`);
                            setMostrarCidPrincipal(false);
                          }}
                        >
                          <chakra.span fontWeight="bold">{cid.codigo}</chakra.span> — {cid.descricao}
                        </chakra.button>
                      ))}
                    </Box>
                  )}
                </Box>

                {/* CID Secundário */}
                <Box position="relative">
                  <chakra.label {...labelStyles}>CID Secundário (opcional)</chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:stethoscope" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={buscaCidSecundario}
                      onFocus={() => setMostrarCidSecundario(true)}
                      onBlur={() => setTimeout(() => setMostrarCidSecundario(false), 180)}
                      onChange={(e) => {
                        setBuscaCidSecundario(e.target.value);
                        setCidSecundarioSel(null);
                        setMostrarCidSecundario(true);
                      }}
                      placeholder="Opcional..."
                      {...inputWithIconStyles}
                    />
                  </Box>
                  {mostrarCidSecundario && opcoesCidSecundario.length > 0 && (
                    <Box
                      position="absolute"
                      zIndex={20}
                      w="full"
                      mt={1}
                      maxH="44"
                      overflowY="auto"
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="xl"
                      boxShadow="lg"
                    >
                      {opcoesCidSecundario.map((cid) => (
                        <chakra.button
                          key={cid.id}
                          type="button"
                          w="full"
                          textAlign="left"
                          px={3}
                          py={2}
                          fontSize="xs"
                          color="fg.primary"
                          _hover={{ bg: 'bg.subtle' }}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setCidSecundarioSel(cid);
                            setBuscaCidSecundario(`${cid.codigo} - ${cid.descricao}`);
                            setMostrarCidSecundario(false);
                          }}
                        >
                          <chakra.span fontWeight="bold">{cid.codigo}</chakra.span> — {cid.descricao}
                        </chakra.button>
                      ))}
                    </Box>
                  )}
                </Box>
              </SimpleGrid>

              {/* CID Causas Associadas */}
              <Box position="relative">
                <chakra.label {...labelStyles}>CID Causas Associadas (opcional)</chakra.label>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:stethoscope" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    value={buscaCidCausas}
                    onFocus={() => setMostrarCidCausas(true)}
                    onBlur={() => setTimeout(() => setMostrarCidCausas(false), 180)}
                    onChange={(e) => {
                      setBuscaCidCausas(e.target.value);
                      setCidCausasSel(null);
                      setMostrarCidCausas(true);
                    }}
                    placeholder="Código ou descrição de causas associadas (opcional)..."
                    {...inputWithIconStyles}
                  />
                </Box>
                {mostrarCidCausas && opcoesCidCausas.length > 0 && (
                  <Box
                    position="absolute"
                    zIndex={20}
                    w="full"
                    mt={1}
                    maxH="44"
                    overflowY="auto"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="xl"
                    boxShadow="lg"
                  >
                    {opcoesCidCausas.map((cid) => (
                      <chakra.button
                        key={cid.id}
                        type="button"
                        w="full"
                        textAlign="left"
                        px={3}
                        py={2}
                        fontSize="xs"
                        color="fg.primary"
                        _hover={{ bg: 'bg.subtle' }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setCidCausasSel(cid);
                          setBuscaCidCausas(`${cid.codigo} - ${cid.descricao}`);
                          setMostrarCidCausas(false);
                        }}
                      >
                        <chakra.span fontWeight="bold">{cid.codigo}</chakra.span> — {cid.descricao}
                      </chakra.button>
                    ))}
                  </Box>
                )}
              </Box>

              {/* Procedimento Solicitado */}
              <Box position="relative">
                <chakra.label {...labelStyles}>Procedimento Solicitado</chakra.label>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:file-check" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    value={buscaProc}
                    onFocus={() => setMostrarOpcoesProc(true)}
                    onBlur={() => setTimeout(() => setMostrarOpcoesProc(false), 180)}
                    onChange={(e) => {
                      setBuscaProc(e.target.value);
                      setProcedimentoSel(null);
                      setMostrarOpcoesProc(true);
                    }}
                    placeholder="Buscar procedimento SIGTAP (nome ou código)..."
                    {...inputWithIconStyles}
                  />
                </Box>
                {mostrarOpcoesProc && opcoesProc.length > 0 && (
                  <Box
                    position="absolute"
                    zIndex={20}
                    w="full"
                    mt={1}
                    maxH="44"
                    overflowY="auto"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="xl"
                    boxShadow="lg"
                  >
                    {opcoesProc.map((proc) => (
                      <chakra.button
                        key={proc.id}
                        type="button"
                        w="full"
                        textAlign="left"
                        px={3}
                        py={2}
                        fontSize="xs"
                        color="fg.primary"
                        _hover={{ bg: 'bg.subtle' }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setProcedimentoSel(proc);
                          setBuscaProc(`${proc.codigo ? `${proc.codigo} - ` : ''}${proc.nome}`);
                          setMostrarOpcoesProc(false);
                        }}
                      >
                        {proc.codigo && <chakra.span fontWeight="bold">{proc.codigo} — </chakra.span>}
                        {proc.nome}
                      </chakra.button>
                    ))}
                  </Box>
                )}
              </Box>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Box>
                  <chakra.label {...labelStyles}>Clínica</chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:hospital" width={16} height={16} />
                    </Box>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "-- Selecione --" }, ...clinicas.map((c) => ({ value: String(c.id), label: String(c.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={[String((clinicaId) ?? '')]} onValueChange={(details) => setClinicaId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger pl={10} pr={8} py={2.5} h="auto" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" color="fg.primary" rounded="xl" fontSize="sm">
                              <Select.ValueText placeholder="-- Selecione --" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}
                  </Box>
                </Box>

                <Box>
                  <chakra.label {...labelStyles}>Caráter</chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    {(() => {
                      const _col2 = createListCollection({ items: [{ value: '', label: "-- Selecione --" }, ...carateres.map((c) => ({ value: String(c.id), label: String(c.nome) }))] });
                      return (
                        <Select.Root collection={_col2} value={[String((caraterId) ?? '')]} onValueChange={(details) => setCaraterId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger pl={10} pr={8} py={2.5} h="auto" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" color="fg.primary" rounded="xl" fontSize="sm">
                              <Select.ValueText placeholder="-- Selecione --" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col2.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}
                  </Box>
                </Box>
              </SimpleGrid>

              <Box>
                <chakra.label {...labelStyles}>Setor Sugerido (opcional)</chakra.label>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:building-2" width={16} height={16} />
                  </Box>
                  {(() => {
                    const _col3 = createListCollection({ items: [{ value: '', label: "-- Selecione --" }, ...setores.map((setor) => ({ value: String(setor.id), label: String(setor.nome) }))] });
                    return (
                      <Select.Root collection={_col3} value={[String((setorSugeridoId) ?? '')]} onValueChange={(details) => setSetorSugeridoId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger pl={10} pr={8} py={2.5} h="auto" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" color="fg.primary" rounded="xl" fontSize="sm">
                            <Select.ValueText placeholder="-- Selecione --" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col3.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                  <Select.ItemText>{item.label}</Select.ItemText>
                                  <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                </Select.Item>
                              ))}
                            </Select.Content>
                          </Select.Positioner>
                        </Portal>
                      </Select.Root>
                    );
                  })()}
                </Box>
              </Box>

              {/* Checkbox Estabelecimento Executante */}
              <Box
                pt={2}
                borderTopWidth="1px"
                borderColor="border.subtle"
              >
                <chakra.label
                  display="flex"
                  alignItems="center"
                  gap={2.5}
                  cursor="pointer"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.primary"
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(mesmoEstabelecimentoExecutante)} onCheckedChange={(details) => setMesmoEstabelecimentoExecutante(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  O mesmo estabelecimento solicitante é o estabelecimento executante
                </chakra.label>
                <Text fontSize="11px" color="fg.muted" mt={1} pl={6}>
                  Quando marcado, o nome e CNES deste estabelecimento serão preenchidos automaticamente nos campos do Estabelecimento Executante no Laudo AIH.
                </Text>
              </Box>
            </VStack>
          </Stack>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            disabled={isSaving}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            colorPalette="brand"
            size="sm"
            rounded="xl"
            px={5}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            boxShadow="xs"
            gap={2}
            disabled={isSaving}
          >
            <Icon icon="lucide:check-circle-2" width={16} height={16} />
            {isSaving
              ? 'Salvando...'
              : isModoInternacao
                ? 'Finalizar e Gerar Laudo AIH'
                : 'Finalizar Solicitação de Internação'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
