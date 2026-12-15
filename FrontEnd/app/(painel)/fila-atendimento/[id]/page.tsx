'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
  RadioGroup,
  Checkbox,
} from '@chakra-ui/react';
import { HistoricoClinicoDetalhe } from '@/components/atendimento/HistoricoClinicoDetalhe';
import { InfoPacienteAtendimento } from '@/components/atendimento/InfoPacienteAtendimento';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { Can } from '@/components/Can';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DesfechoAtendimento, useSalaConsulta } from './useSalaConsulta';

const ExamesModal = dynamic(() => import('@/components/atendimento/ExamesModal').then(m => m.ExamesModal));
const AtestadoModal = dynamic(() => import('@/components/atendimento/AtestadoModal').then(m => m.AtestadoModal));
const ReceituarioLivreModal = dynamic(() => import('@/components/atendimento/ReceituarioLivreModal').then(m => m.ReceituarioLivreModal));
const LaudoAihModal = dynamic(() => import('@/components/atendimento/LaudoAihModal').then(m => m.LaudoAihModal));
const AtendimentoViewModal = dynamic(() => import('@/components/atendimento/AtendimentoViewModal').then(m => m.AtendimentoViewModal));
const ReceituarioModal = dynamic(() => import('@/components/atendimento/ReceituarioModal').then(m => m.ReceituarioModal));

export default function SalaConsultaPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = use(params);
  const atendimentoId = Number(resolvedParams.id);
  const [expandedHistId, setExpandedHistId] = useState<number | null>(null);

  const {
    atendimento,
    loadingDados,
    historico,
    loadingHistorico, erroHistorico,
    salvando,
    erro,
    isHistoricoOpen, setIsHistoricoOpen,
    isReceitaLivreOpen, setIsReceitaLivreOpen,
    isExamesOpen, setIsExamesOpen,
    dadosExames, setDadosExames,
    isReceitaOpen, setIsReceitaOpen,
    dadosReceita, setDadosReceita,
    isFichaModalOpen, setIsFichaModalOpen,
    isPerguntaReceitaOpen, setIsPerguntaReceitaOpen,
    isPerguntaAtestadoOpen, setIsPerguntaAtestadoOpen,
    isAtestadoModalOpen, setIsAtestadoModalOpen,
    isAihModalOpen, setIsAihModalOpen,
    isDesfechoModalOpen, setIsDesfechoModalOpen,
    listaCids, listaProcedimentos, listaExames, listaMedicamentos,
    listaTiposDosagem, listaViasAdministracao,
    cidSelecionado, setCidSelecionado,
    procedimentosSelecionados, setProcedimentosSelecionados,
    examesSelecionados, setExamesSelecionados,
    medicamentosSelecionados, setMedicamentosSelecionados,
    procedimentoTemp, setProcedimentoTemp,
    exameTemp, setExameTemp,
    medicamentoTemp, setMedicamentoTemp,
    anamnese, setAnamnese,
    conduta, setConduta,
    desfecho, setDesfecho,
    isFinalizado,
    iniciarAdicaoProcedimento, iniciarAdicaoExame, iniciarAdicaoMedicamento,
    editarMedicamento, removerMedicamento,
    confirmarProcedimento, confirmarExame, confirmarMedicamento,
    abrirHistorico, adicionarCid, handlePreSubmit, finalizarAtendimento
  } = useSalaConsulta(atendimentoId);

  if (loadingDados) return (
    <Flex
      minH="60vh"
      direction="column"
      align="center"
      justify="center"
      color="fg.muted"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <Spinner size="lg" color="brand.600" borderWidth="2.5px" mb={3} />
      <Text fontFamily="mono" fontSize="11px" fontWeight="600" letterSpacing="0.12em" textTransform="uppercase" color="fg.muted">
        Preparando consultório...
      </Text>
    </Flex>
  );

  return (
    <ProtectedRoute permissions={['atendimento:fila:pagina', 'atendimento:atualizar']} matchAll={true}>
      <Flex
        direction="column"
        gap={4}
        pb={8}
        color="fg.primary"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >

        {/* CABEÇALHO EDITORIAL SWISS PRECISION */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'flex-start', sm: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
          pb={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
        >
          <Flex align="center" gap={3}>
            <IconButton
              type="button"
              aria-label="Voltar para a fila"
              title="Voltar para a fila"
              onClick={() => router.push('/fila-atendimento')}
              size="sm"
              w="36px"
              h="36px"
              variant="outline"
              bg="bg.surface"
              color="fg.secondary"
              borderColor="border.subtle"
              rounded="sm"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              flexShrink={0}
            >
              <Icon icon="lucide:arrow-left" width={16} height={16} />
            </IconButton>
            <Box>
              <Text
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={0.5}
              >
                ATENDIMENTO CLÍNICO • PRONTUÁRIO
              </Text>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading
                  as="h1"
                  fontSize={{ base: 'xl', sm: '2xl' }}
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  lineHeight="1.15"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Sala de Atendimento
                </Heading>
                <Badge
                  px={2.5}
                  py={0.5}
                  rounded="sm"
                  fontSize="11px"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                  color={{ base: 'brand.700', _dark: 'brand.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                >
                  FICHA #{atendimento?.num_ficha || atendimento?.id}
                </Badge>
              </Flex>
              <Text fontSize="12px" color="fg.muted" mt={0.5}>
                Prontuário eletrônico da consulta, prescrições e conduta clínica
              </Text>
            </Box>
          </Flex>
        </Flex>

        <Grid templateColumns={{ base: '1fr', lg: 'repeat(3, 1fr)' }} gap={4} alignItems="start">
          {/* COLUNA ESQUERDA */}
          <GridItem colSpan={{ base: 1, lg: 1 }}>
            <InfoPacienteAtendimento atendimento={atendimento} onAbrirHistorico={abrirHistorico} />
          </GridItem>

          {/* COLUNA DIREITA (Prontuário) */}
          <GridItem colSpan={{ base: 1, lg: 2 }}>
            <Flex
              bg="bg.surface"
              rounded="md"
              shadow="2xs"
              borderWidth="1px"
              borderColor="border.subtle"
              borderTopWidth="2.5px"
              borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
              overflow="hidden"
              direction="column"
            >
              <Flex
                px={6}
                py={4}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                bg="bg.surface"
                align="center"
                justify="space-between"
              >
                <Box>
                  <Text
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.18em"
                    textTransform="uppercase"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    mb={0.5}
                  >
                    PRONTUÁRIO ELETRÔNICO
                  </Text>
                  <Heading
                    as="h2"
                    fontSize="18px"
                    fontWeight="700"
                    letterSpacing="-0.02em"
                    lineHeight="1.2"
                    color="fg.primary"
                    style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                  >
                    Ficha Médica
                  </Heading>
                  <Text fontSize="12px" color="fg.muted" mt={0.5}>
                    Registre a evolução clínica, diagnóstico e prescrições da consulta
                  </Text>
                </Box>
              </Flex>

              <Box p={{ base: 4, sm: 6 }}>
                {erro && (
                  <Flex
                    mb={5}
                    p={3.5}
                    bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                    rounded="sm"
                    fontWeight="600"
                    fontSize="12px"
                    align="center"
                    gap={2.5}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    {erro}
                  </Flex>
                )}

                <chakra.form id="prontuario-form" onSubmit={handlePreSubmit}>
                  <Stack gap={4}>

                    {/* 1. ANAMNESE */}
                    <Stack
                      p={4}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={3.5}
                    >
                      <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                          <Icon icon="lucide:clipboard-list" width={15} height={15} />
                        </Box>
                        <Box>
                          <Heading
                            as="h3"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color="fg.primary"
                          >
                            01 / Anamnese e Exame Físico{' '}
                            <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                          </Heading>
                          <Text fontSize="11px" color="fg.muted" mt={0.5}>
                            Evolução clínica, relato do paciente e achados do exame físico
                          </Text>
                        </Box>
                      </Flex>
                      <Textarea
                        required
                        rows={5}
                        value={anamnese}
                        onChange={(e) => setAnamnese(e.target.value)}
                        placeholder="Evolução clínica, relato do paciente..."
                        w="full"
                        px={3.5}
                        py={2.5}
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        color="fg.primary"
                        _placeholder={{ color: 'fg.muted' }}
                        rounded="sm"
                        resize="none"
                        fontSize="13px"
                        _focus={{
                          borderColor: 'brand.600',
                          outline: 'none',
                        }}
                      />
                    </Stack>

                    {/* 2. DIAGNÓSTICO CID */}
                    <Stack
                      p={4}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={3.5}
                    >
                      <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                          <Icon icon="material-symbols:view-list-sharp" width={15} height={15} />
                        </Box>
                        <Box>
                          <Heading
                            as="h3"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color="fg.primary"
                          >
                            02 / Hipótese Diagnóstica (CID){' '}
                            <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                          </Heading>
                          <Text fontSize="11px" color="fg.muted" mt={0.5}>
                            Classificação Internacional de Doenças associada ao atendimento
                          </Text>
                        </Box>
                      </Flex>
                      <BuscadorAutocomplete
                        items={listaCids}
                        placeholder="Digite código ou nome do diagnóstico..."
                        renderItem={(cid) => `${cid.codigo} - ${cid.descricao}`}
                        onSelect={adicionarCid}
                      />
                      {cidSelecionado && (
                        <Flex wrap="wrap" gap={2} pt={1}>
                          <Flex
                            display="inline-flex"
                            align="center"
                            gap={2.5}
                            bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                            color={{ base: 'brand.700', _dark: 'brand.300' }}
                            borderWidth="1px"
                            borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                            px={3}
                            py={1.5}
                            rounded="sm"
                            fontSize="12px"
                            fontWeight="600"
                          >
                            <Text as="span">
                              <Text as="span" fontFamily="mono" fontWeight="700">
                                {cidSelecionado.codigo}
                              </Text>{' '}
                              — {cidSelecionado.descricao}
                            </Text>
                            <chakra.button
                              type="button"
                              onClick={() => setCidSelecionado(null)}
                              p={0.5}
                              color={{ base: 'brand.600', _dark: 'brand.400' }}
                              rounded="sm"
                              cursor="pointer"
                              _hover={{ bg: { base: 'brand.100', _dark: 'brand.900/60' } }}
                            >
                              <Icon icon="lucide:x" width={14} height={14} />
                            </chakra.button>
                          </Flex>
                        </Flex>
                      )}
                    </Stack>

                    {/* 3. PROCEDIMENTOS */}
                    <Stack
                      p={4}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={3.5}
                    >
                      <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                          <Icon icon="lucide:activity" width={15} height={15} />
                        </Box>
                        <Box>
                          <Heading
                            as="h3"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color="fg.primary"
                          >
                            03 / Procedimentos da Sessão
                          </Heading>
                          <Text fontSize="11px" color="fg.muted" mt={0.5}>
                            Procedimentos ambulatoriais realizados durante o atendimento
                          </Text>
                        </Box>
                      </Flex>
                      <BuscadorAutocomplete
                        items={listaProcedimentos}
                        placeholder="Pesquisar procedimento (ex: Drenagem, Eletroterapia)..."
                        renderItem={(proc) => proc.codigo ? `${proc.codigo} - ${proc.nome}` : proc.nome}
                        onSelect={iniciarAdicaoProcedimento}
                      />
                      {procedimentosSelecionados.length > 0 && (
                        <Stack gap={2} pt={1}>
                          {procedimentosSelecionados.map((proc, idx) => (
                            <Flex
                              key={idx}
                              direction="column"
                              bg="bg.surface"
                              color="fg.primary"
                              px={3.5}
                              py={2.5}
                              rounded="sm"
                              fontSize="13px"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              <Flex justify="space-between" align="flex-start" fontWeight="600" fontSize="12px">
                                <Text as="span">{proc.nome}</Text>
                                <chakra.button
                                  type="button"
                                  onClick={() => setProcedimentosSelecionados(procedimentosSelecionados.filter(p => p.procedimento_id !== proc.procedimento_id))}
                                  color="fg.muted"
                                  _hover={{ color: 'rose.600' }}
                                  p={1}
                                  mt={-1}
                                  mr={-1}
                                  rounded="sm"
                                  cursor="pointer"
                                >
                                  <Icon icon="lucide:x" width={15} height={15} />
                                </chakra.button>
                              </Flex>
                              {proc.observacoes && (
                                <Text as="span" color="fg.muted" mt={1} fontSize="12px">
                                  Obs: {proc.observacoes}
                                </Text>
                              )}
                            </Flex>
                          ))}
                        </Stack>
                      )}
                    </Stack>

                    {/* 4. RECEITUÁRIO (MEDICAMENTOS) */}
                    <Stack
                      p={4}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={3.5}
                    >
                      <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                          <Icon icon="material-symbols-light:medication" width={16} height={16} />
                        </Box>
                        <Box>
                          <Heading
                            as="h3"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color="fg.primary"
                          >
                            04 / Prescrição de Medicamentos (Unidade)
                          </Heading>
                          <Text fontSize="11px" color="fg.muted" mt={0.5}>
                            Medicamentos enviados à farmácia ao pausar para reavaliação ou finalizar o atendimento
                          </Text>
                        </Box>
                      </Flex>
                      {atendimento?.paciente?.alergias_ativas && atendimento.paciente.alergias_ativas.length > 0 && (
                        <Flex
                          align="flex-start"
                          gap={2.5}
                          px={3.5}
                          py={2.5}
                          rounded="sm"
                          bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                          borderWidth="1px"
                          borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                          borderLeftWidth="3px"
                          borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                          color={{ base: 'rose.700', _dark: 'rose.300' }}
                          fontSize="12px"
                        >
                          <Box flexShrink={0} mt={0.5}>
                            <Icon icon="lucide:shield-alert" width={16} height={16} />
                          </Box>
                          <Box>
                            <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase">
                              Alerta de Alergia Ativa ({atendimento.paciente.alergias_ativas.length})
                            </Text>
                            <Text fontSize="12px" mt={0.5}>
                              {atendimento.paciente.alergias_ativas
                                .map((al) => `${al.principio_ativo_nome || al.descricao} (${al.gravidade})`)
                                .join(' • ')}
                            </Text>
                          </Box>
                        </Flex>
                      )}
                      <BuscadorAutocomplete
                        items={listaMedicamentos}
                        placeholder="Pesquisar medicamento..."
                        renderItem={(med) => `${med.nome} ${med.principio_ativo ? `(${med.principio_ativo})` : ''}`}
                        onSelect={iniciarAdicaoMedicamento}
                      />
                      {medicamentosSelecionados.length > 0 && (
                        <Stack gap={2.5} pt={1}>
                          {medicamentosSelecionados.map((med, idx) => {
                            const isBloqueado = Boolean(med.prescricao_id);
                            return (
                              <Flex
                                key={med._uid || idx}
                                direction="column"
                                bg="bg.surface"
                                color="fg.primary"
                                px={3.5}
                                py={3}
                                rounded="sm"
                                fontSize="13px"
                                borderWidth="1px"
                                borderColor={isBloqueado ? { base: 'emerald.200', _dark: 'emerald.800' } : 'border.subtle'}
                                borderLeftWidth={isBloqueado ? '3px' : '1px'}
                                borderLeftColor={isBloqueado ? { base: 'emerald.600', _dark: 'emerald.400' } : 'border.subtle'}
                              >
                                <Flex justify="space-between" align="flex-start" gap={2} fontWeight="600" fontSize="12px" mb={2}>
                                  <Flex align="center" wrap="wrap" gap={2}>
                                    <Text as="span" fontWeight="700" color="fg.primary">
                                      {med.nome} {med.concentracaoBase ? `(${med.concentracaoBase})` : ''}
                                    </Text>
                                    {isBloqueado ? (
                                      <>
                                        <Badge
                                          display="inline-flex"
                                          alignItems="center"
                                          gap={1}
                                          px={2}
                                          py={0.5}
                                          rounded="sm"
                                          fontFamily="mono"
                                          fontVariantNumeric="tabular-nums"
                                          fontSize="10px"
                                          fontWeight="700"
                                          letterSpacing="0.04em"
                                          bg={{ base: 'emerald.50', _dark: 'emerald.950/50' }}
                                          color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                          borderWidth="1px"
                                          borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                        >
                                          <Icon icon="lucide:lock" width={11} height={11} />
                                          PRESCRIÇÃO #{med.prescricao_id}
                                        </Badge>
                                        {med.prescricao_status && (
                                          <Badge
                                            px={2}
                                            py={0.5}
                                            rounded="sm"
                                            fontFamily="mono"
                                            fontSize="10px"
                                            fontWeight="700"
                                            letterSpacing="0.04em"
                                            textTransform="uppercase"
                                            bg={med.prescricao_status === 'DISPENSADA' ? { base: 'brand.50', _dark: 'brand.950/50' } : { base: 'amber.50', _dark: 'amber.950/50' }}
                                            color={med.prescricao_status === 'DISPENSADA' ? { base: 'brand.700', _dark: 'brand.300' } : { base: 'amber.700', _dark: 'amber.300' }}
                                            borderWidth="1px"
                                            borderColor={med.prescricao_status === 'DISPENSADA' ? { base: 'brand.200', _dark: 'brand.800' } : { base: 'amber.200', _dark: 'amber.800' }}
                                          >
                                            {med.prescricao_status === 'DISPENSADA' ? 'Triada / Dispensada' : 'Aguardando farmácia'}
                                          </Badge>
                                        )}
                                      </>
                                    ) : (
                                      <Badge
                                        px={2}
                                        py={0.5}
                                        rounded="sm"
                                        fontFamily="mono"
                                        fontSize="10px"
                                        fontWeight="700"
                                        letterSpacing="0.04em"
                                        textTransform="uppercase"
                                        bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                                        borderWidth="1px"
                                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                      >
                                        Nova prescrição
                                      </Badge>
                                    )}
                                    {med.se_necessario && (
                                      <Badge
                                        px={2}
                                        py={0.5}
                                        rounded="sm"
                                        fontFamily="mono"
                                        fontSize="10px"
                                        fontWeight="700"
                                        letterSpacing="0.04em"
                                        textTransform="uppercase"
                                        bg={{ base: 'amber.50', _dark: 'amber.950/50' }}
                                        color={{ base: 'amber.700', _dark: 'amber.300' }}
                                        borderWidth="1px"
                                        borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                                      >
                                        Se necessário
                                      </Badge>
                                    )}
                                  </Flex>
                                  {!isBloqueado && !isFinalizado && (
                                    <Flex align="center" gap={0.5} mt={-1} mr={-1} flexShrink={0}>
                                      <chakra.button
                                        type="button"
                                        title="Editar medicação"
                                        onClick={() => editarMedicamento(med._uid)}
                                        color="fg.muted"
                                        _hover={{ color: 'brand.600' }}
                                        p={1}
                                        rounded="sm"
                                        cursor="pointer"
                                      >
                                        <Icon icon="lucide:pencil" width={14} height={14} />
                                      </chakra.button>
                                      <chakra.button
                                        type="button"
                                        title="Remover medicação"
                                        onClick={() => removerMedicamento(med._uid)}
                                        color="fg.muted"
                                        _hover={{ color: 'rose.600' }}
                                        p={1}
                                        rounded="sm"
                                        cursor="pointer"
                                      >
                                        <Icon icon="lucide:x" width={15} height={15} />
                                      </chakra.button>
                                    </Flex>
                                  )}
                                </Flex>
                                <SimpleGrid
                                  columns={{ base: 1, sm: 3 }}
                                  gap={2}
                                  fontSize="12px"
                                  color="fg.secondary"
                                  bg="bg.subtle"
                                  p={2.5}
                                  rounded="sm"
                                  borderWidth="1px"
                                  borderColor="border.subtle"
                                >
                                  <Box>
                                    <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                                      Dose
                                    </Text>
                                    <Text fontWeight="600" color="fg.primary" fontVariantNumeric="tabular-nums">
                                      {med.dosagem} {med.tipo_dosagem}
                                    </Text>
                                  </Box>
                                  <Box>
                                    <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                                      Via
                                    </Text>
                                    <Text fontWeight="600" color="fg.primary">
                                      {med.via}
                                    </Text>
                                  </Box>
                                  <Box>
                                    <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                                      Frequência
                                    </Text>
                                    <Text fontWeight="600" color="fg.primary">
                                      {med.frequencia || 'Dose única'}
                                    </Text>
                                  </Box>
                                </SimpleGrid>
                                {med.observacoes && (
                                  <Text as="span" color="fg.muted" mt={2} fontSize="12px">
                                    Obs: {med.observacoes}
                                  </Text>
                                )}
                              </Flex>
                            );
                          })}
                        </Stack>
                      )}
                    </Stack>

                    {/* 5. SOLICITAÇÃO DE EXAMES */}
                    <Stack
                      p={4}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={3.5}
                    >
                      <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                          <Icon icon="healthicons:clinical-a" width={15} height={15} />
                        </Box>
                        <Box>
                          <Heading
                            as="h3"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color="fg.primary"
                          >
                            05 / Solicitação de Exames
                          </Heading>
                          <Text fontSize="11px" color="fg.muted" mt={0.5}>
                            Exames laboratoriais ou de imagem solicitados ao paciente
                          </Text>
                        </Box>
                      </Flex>
                      <BuscadorAutocomplete
                        items={listaExames}
                        placeholder="Pesquisar exame laboratorial ou de imagem..."
                        renderItem={(exame) => exame.nome}
                        onSelect={iniciarAdicaoExame}
                      />
                      {examesSelecionados.length > 0 && (
                        <Stack gap={2} pt={1}>
                          {examesSelecionados.map((exame, idx) => (
                            <Flex
                              key={idx}
                              direction="column"
                              bg="bg.surface"
                              color="fg.primary"
                              px={3.5}
                              py={2.5}
                              rounded="sm"
                              fontSize="13px"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              <Flex justify="space-between" align="flex-start" fontWeight="600" fontSize="12px">
                                <Text as="span">{exame.nome}</Text>
                                <chakra.button
                                  type="button"
                                  onClick={() => setExamesSelecionados(examesSelecionados.filter(e => e.exame_id !== exame.exame_id))}
                                  color="fg.muted"
                                  _hover={{ color: 'rose.600' }}
                                  p={1}
                                  mt={-1}
                                  mr={-1}
                                  rounded="sm"
                                  cursor="pointer"
                                >
                                  <Icon icon="lucide:x" width={15} height={15} />
                                </chakra.button>
                              </Flex>
                              {exame.observacoes && (
                                <Text as="span" color="fg.muted" mt={1} fontSize="12px">
                                  Obs: {exame.observacoes}
                                </Text>
                              )}
                            </Flex>
                          ))}
                        </Stack>
                      )}
                    </Stack>

                    {/* 6. CONDUTA */}
                    <Stack
                      p={4}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={3.5}
                    >
                      <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
                        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                          <Icon icon="lucide:file-text" width={15} height={15} />
                        </Box>
                        <Box>
                          <Heading
                            as="h3"
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color="fg.primary"
                          >
                            06 / Conduta e Orientações{' '}
                            <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                          </Heading>
                          <Text fontSize="11px" color="fg.muted" mt={0.5}>
                            Plano terapêutico e recomendações gerais ao paciente
                          </Text>
                        </Box>
                      </Flex>
                      <Textarea
                        rows={5}
                        value={conduta}
                        onChange={(e) => setConduta(e.target.value)}
                        placeholder="Como tomar os medicamentos, orientações gerais..."
                        required
                        w="full"
                        px={3.5}
                        py={2.5}
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        color="fg.primary"
                        _placeholder={{ color: 'fg.muted' }}
                        rounded="sm"
                        resize="none"
                        fontSize="13px"
                        _focus={{
                          borderColor: 'brand.600',
                          outline: 'none',
                        }}
                      />
                    </Stack>

                  </Stack>
                </chakra.form>
              </Box>

              {/* BOTÕES INFERIORES */}
              <Flex
                px={6}
                py={4}
                borderTopWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                wrap="wrap"
                justify="flex-end"
                gap={2.5}
                flexShrink={0}
              >
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  h="36px"
                  px={3.5}
                  rounded="sm"
                  fontSize="12px"
                  fontWeight="600"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.secondary"
                  cursor="pointer"
                  _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                  onClick={() => {
                    setDadosExames({
                      pacienteNome: atendimento?.paciente?.nome || '',
                      medicoNome: atendimento?.profissional?.nome || '',
                      medicoCRM: atendimento?.profissional?.registro_conselho || '',
                      exames: examesSelecionados
                    });
                    setIsExamesOpen(true);
                  }}
                >
                  <Icon icon="lucide:printer" width={15} height={15} />
                  Imprimir Exames
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  h="36px"
                  px={3.5}
                  rounded="sm"
                  fontSize="12px"
                  fontWeight="600"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.secondary"
                  cursor="pointer"
                  _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                  onClick={() => {
                    setDadosReceita({
                      pacienteNome: atendimento?.paciente?.nome || '',
                      medicoNome: atendimento?.profissional?.nome || '',
                      medicoCRM: atendimento?.profissional?.registro_conselho || '',
                      medicamentos: medicamentosSelecionados
                    });
                    setIsReceitaOpen(true);
                  }}
                >
                  <Icon icon="lucide:printer" width={15} height={15} />
                  Imprimir Receituário
                </Button>
                <Can permissions={['atendimento:fila:pagina', 'atendimento:atualizar']} matchAll={true}>
                  <Button
                    type="submit"
                    form="prontuario-form"
                    size="sm"
                    h="36px"
                    px={4}
                    rounded="sm"
                    fontSize="12px"
                    fontWeight="600"
                    disabled={isFinalizado || salvando}
                    cursor={isFinalizado ? 'not-allowed' : 'pointer'}
                    colorPalette={isFinalizado ? 'gray' : 'brand'}
                    bg={isFinalizado ? 'bg.muted' : 'brand.600'}
                    _hover={isFinalizado ? undefined : { bg: 'brand.700' }}
                    color={isFinalizado ? 'fg.muted' : 'white'}
                  >
                    <Icon icon="lucide:save" width={15} height={15} />
                    {isFinalizado ? 'Consulta Finalizada' : 'Avançar para Finalização'}
                  </Button>
                </Can>
              </Flex>

            </Flex>
          </GridItem>
        </Grid>

      </Flex>

      {/* ========================================================================= */}
      {/* FLUXO CASCATA DE FINALIZAÇÃO (ALTA MELHORADA) */}
      {/* ========================================================================= */}

      {/* 1. PERGUNTA RECEITA */}
      {isPerguntaReceitaOpen && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={100}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          p={4}
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="sm"
            overflow="hidden"
            textAlign="center"
            p={6}
          >
            <Flex
              w={11}
              h={11}
              bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              rounded="sm"
              align="center"
              justify="center"
              mx="auto"
              mb={3.5}
            >
              <Icon icon="lucide:pill" width={22} height={22} />
            </Flex>
            <Text
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.16em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={1}
            >
              FINALIZAÇÃO • ETAPA 01
            </Text>
            <Heading
              as="h3"
              fontSize="19px"
              fontWeight="700"
              letterSpacing="-0.02em"
              color="fg.primary"
              mb={1.5}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Emitir Receituário?
            </Heading>
            <Text fontSize="12px" color="fg.muted" mb={5} lineHeight="relaxed">
              Deseja emitir um receituário avulso para o paciente levar para casa?
            </Text>
            <Stack gap={2}>
              <Button
                type="button"
                onClick={() => { setIsPerguntaReceitaOpen(false); setIsReceitaLivreOpen(true); }}
                w="full"
                h="38px"
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                fontSize="12px"
                fontWeight="600"
                rounded="sm"
              >
                Sim, preencher receita
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => { setIsPerguntaReceitaOpen(false); setIsPerguntaAtestadoOpen(true); }}
                w="full"
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                color="fg.secondary"
                fontSize="12px"
                fontWeight="600"
                rounded="sm"
              >
                Não, avançar
              </Button>
            </Stack>
          </Box>
        </Flex>
      )}

      {/* 2. PREENCHER E IMPRIMIR RECEITA LIVRE */}
      {isReceitaLivreOpen && <ReceituarioLivreModal isOpen onClose={() => { setIsReceitaLivreOpen(false); setIsPerguntaAtestadoOpen(true); }} atendimento={atendimento} />}

      {/* 3. PERGUNTA ATESTADO */}
      {isPerguntaAtestadoOpen && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={100}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          p={4}
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="sm"
            overflow="hidden"
            textAlign="center"
            p={6}
          >
            <Flex
              w={11}
              h={11}
              bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              rounded="sm"
              align="center"
              justify="center"
              mx="auto"
              mb={3.5}
            >
              <Icon icon="lucide:file-text" width={22} height={22} />
            </Flex>
            <Text
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.16em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={1}
            >
              FINALIZAÇÃO • ETAPA 02
            </Text>
            <Heading
              as="h3"
              fontSize="19px"
              fontWeight="700"
              letterSpacing="-0.02em"
              color="fg.primary"
              mb={1.5}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Emitir Atestado?
            </Heading>
            <Text fontSize="12px" color="fg.muted" mb={5} lineHeight="relaxed">
              Deseja emitir um atestado médico de afastamento para este paciente?
            </Text>
            <Stack gap={2}>
              <Button
                type="button"
                onClick={() => { setIsPerguntaAtestadoOpen(false); setIsAtestadoModalOpen(true); }}
                w="full"
                h="38px"
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                fontSize="12px"
                fontWeight="600"
                rounded="sm"
              >
                Sim, emitir atestado
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => { setIsPerguntaAtestadoOpen(false); setIsFichaModalOpen(true); }}
                w="full"
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                color="fg.secondary"
                fontSize="12px"
                fontWeight="600"
                rounded="sm"
              >
                Não, finalizar e abrir Ficha
              </Button>
            </Stack>
          </Box>
        </Flex>
      )}

      {/* 4. PREENCHER E IMPRIMIR ATESTADO */}
      {isAtestadoModalOpen && <AtestadoModal isOpen atendimento={atendimento} onClose={() => { setIsAtestadoModalOpen(false); setIsFichaModalOpen(true); }} />}

      {/* 5. IMPRESSÃO DA FICHA DE ATENDIMENTO */}
      {isFichaModalOpen && <AtendimentoViewModal isOpen onClose={() => { setIsFichaModalOpen(false); router.push('/fila-atendimento'); }} atendimento={atendimento} />}

      {/* ========================================================================= */}
      {/* OUTROS MODAIS DA TELA */}
      {/* ========================================================================= */}

      {/* DESFECHO CLÍNICO */}
      {isDesfechoModalOpen && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={100}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          p={4}
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="lg"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              justify="space-between"
              align="flex-start"
            >
              <Box>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.16em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb={0.5}
                >
                  ENCERRAMENTO CLÍNICO
                </Text>
                <Heading
                  as="h3"
                  fontSize="19px"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  lineHeight="1.2"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Finalizar Atendimento
                </Heading>
                <Text fontSize="12px" color="fg.muted" mt={0.5}>
                  Selecione o desfecho clínico do paciente
                </Text>
              </Box>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                w="32px"
                h="32px"
                minW="32px"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                onClick={() => setIsDesfechoModalOpen(false)}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </Flex>

            <Stack p={6} gap={2.5}>
              <chakra.label
                display="flex"
                alignItems="center"
                p={3.5}
                borderWidth="1px"
                borderLeftWidth={desfecho === 'ALTA_MELHORADA' ? '3px' : '1px'}
                rounded="sm"
                cursor="pointer"
                transition="all 0.15s"
                bg={desfecho === 'ALTA_MELHORADA' ? { base: 'brand.50', _dark: 'brand.950/35' } : 'bg.surface'}
                borderColor={desfecho === 'ALTA_MELHORADA' ? { base: 'brand.300', _dark: 'brand.700' } : 'border.subtle'}
                borderLeftColor={desfecho === 'ALTA_MELHORADA' ? { base: 'brand.600', _dark: 'brand.400' } : 'border.subtle'}
                _hover={{ borderColor: desfecho === 'ALTA_MELHORADA' ? 'brand.500' : 'border.strong' }}
              >
                <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={desfecho === 'ALTA_MELHORADA' ? String("ALTA_MELHORADA") : ''} onValueChange={() => setDesfecho("ALTA_MELHORADA" as DesfechoAtendimento)}><RadioGroup.Item value={String("ALTA_MELHORADA")} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                <Flex ml={3.5} align="center">
                  <Flex
                    w={9}
                    h={9}
                    rounded="sm"
                    mr={3}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={desfecho === 'ALTA_MELHORADA' ? { base: 'brand.100', _dark: 'brand.900/50' } : 'bg.subtle'}
                    color={desfecho === 'ALTA_MELHORADA' ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.muted'}
                    borderWidth="1px"
                    borderColor={desfecho === 'ALTA_MELHORADA' ? { base: 'brand.200', _dark: 'brand.800' } : 'border.subtle'}
                  >
                    <Icon icon="lucide:check" width={18} height={18} />
                  </Flex>
                  <Box>
                    <Text display="block" fontWeight="700" fontSize="13px" color="fg.primary">
                      Alta Melhorada
                    </Text>
                    <Text fontSize="12px" color="fg.muted">
                      Paciente liberado sem necessidade de retorno imediato.
                    </Text>
                  </Box>
                </Flex>
              </chakra.label>

              <chakra.label
                display="flex"
                alignItems="center"
                p={3.5}
                borderWidth="1px"
                borderLeftWidth={desfecho === 'REAVALIACAO' ? '3px' : '1px'}
                rounded="sm"
                cursor="pointer"
                transition="all 0.15s"
                bg={desfecho === 'REAVALIACAO' ? { base: 'amber.50', _dark: 'amber.950/35' } : 'bg.surface'}
                borderColor={desfecho === 'REAVALIACAO' ? { base: 'amber.300', _dark: 'amber.700' } : 'border.subtle'}
                borderLeftColor={desfecho === 'REAVALIACAO' ? { base: 'amber.600', _dark: 'amber.400' } : 'border.subtle'}
                _hover={{ borderColor: desfecho === 'REAVALIACAO' ? 'amber.500' : 'border.strong' }}
              >
                <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={desfecho === 'REAVALIACAO' ? String("REAVALIACAO") : ''} onValueChange={() => setDesfecho("REAVALIACAO" as DesfechoAtendimento)}><RadioGroup.Item value={String("REAVALIACAO")} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                <Flex ml={3.5} align="center">
                  <Flex
                    w={9}
                    h={9}
                    rounded="sm"
                    mr={3}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={desfecho === 'REAVALIACAO' ? { base: 'amber.100', _dark: 'amber.900/50' } : 'bg.subtle'}
                    color={desfecho === 'REAVALIACAO' ? { base: 'amber.700', _dark: 'amber.300' } : 'fg.muted'}
                    borderWidth="1px"
                    borderColor={desfecho === 'REAVALIACAO' ? { base: 'amber.200', _dark: 'amber.800' } : 'border.subtle'}
                  >
                    <Icon icon="lucide:history" width={18} height={18} />
                  </Flex>
                  <Box>
                    <Text display="block" fontWeight="700" fontSize="13px" color="fg.primary">
                      Pausar para Reavaliação
                    </Text>
                    <Text fontSize="12px" color="fg.muted">
                      Atendimento fica pendente aguardando exames ou reavaliação.
                    </Text>
                  </Box>
                </Flex>
              </chakra.label>

              <chakra.label
                display="flex"
                alignItems="center"
                p={3.5}
                borderWidth="1px"
                borderLeftWidth={desfecho === 'INTERNACAO' ? '3px' : '1px'}
                rounded="sm"
                cursor="pointer"
                transition="all 0.15s"
                bg={desfecho === 'INTERNACAO' ? { base: 'rose.50', _dark: 'rose.950/35' } : 'bg.surface'}
                borderColor={desfecho === 'INTERNACAO' ? { base: 'rose.300', _dark: 'rose.700' } : 'border.subtle'}
                borderLeftColor={desfecho === 'INTERNACAO' ? { base: 'rose.600', _dark: 'rose.400' } : 'border.subtle'}
                _hover={{ borderColor: desfecho === 'INTERNACAO' ? 'rose.500' : 'border.strong' }}
              >
                <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={desfecho === 'INTERNACAO' ? String("INTERNACAO") : ''} onValueChange={() => setDesfecho("INTERNACAO" as DesfechoAtendimento)}><RadioGroup.Item value={String("INTERNACAO")} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                <Flex ml={3.5} align="center">
                  <Flex
                    w={9}
                    h={9}
                    rounded="sm"
                    mr={3}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={desfecho === 'INTERNACAO' ? { base: 'rose.100', _dark: 'rose.900/50' } : 'bg.subtle'}
                    color={desfecho === 'INTERNACAO' ? { base: 'rose.700', _dark: 'rose.300' } : 'fg.muted'}
                    borderWidth="1px"
                    borderColor={desfecho === 'INTERNACAO' ? { base: 'rose.200', _dark: 'rose.800' } : 'border.subtle'}
                  >
                    <Icon icon="lucide:activity" width={18} height={18} />
                  </Flex>
                  <Box>
                    <Text display="block" fontWeight="700" fontSize="13px" color="fg.primary">
                      Solicitar Internação
                    </Text>
                    <Text fontSize="12px" color="fg.muted">
                      Encaminha paciente para o fluxo de leitos e internação.
                    </Text>
                  </Box>
                </Flex>
              </chakra.label>
            </Stack>

            <Flex
              px={6}
              py={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
              justify="flex-end"
              gap={2.5}
              bg="bg.subtle"
            >
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDesfechoModalOpen(false)}
                px={4}
                h="36px"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              >
                Voltar e Editar
              </Button>
              <Button
                type="button"
                onClick={finalizarAtendimento}
                disabled={!desfecho || salvando}
                px={5}
                h="36px"
                color="white"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                gap={2}
                colorPalette={
                  desfecho === 'REAVALIACAO'
                    ? 'amber'
                    : desfecho === 'INTERNACAO'
                      ? 'rose'
                      : 'brand'
                }
                bg={
                  desfecho === 'REAVALIACAO'
                    ? 'amber.600'
                    : desfecho === 'INTERNACAO'
                      ? 'rose.600'
                      : 'brand.600'
                }
                _hover={{
                  bg:
                    desfecho === 'REAVALIACAO'
                      ? 'amber.700'
                      : desfecho === 'INTERNACAO'
                        ? 'rose.700'
                        : 'brand.700',
                }}
              >
                {salvando ? (
                  <Spinner size="sm" color="white" />
                ) : (
                  <>
                    <Icon icon="lucide:check" width={15} height={15} />
                    Confirmar e Salvar
                  </>
                )}
              </Button>
            </Flex>
          </Box>
        </Flex>
      )}

      {/* HISTÓRICO CLÍNICO */}
      {isHistoricoOpen && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={100}
          justify="flex-end"
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Flex
            bg="bg.surface"
            w="full"
            maxW={{ sm: 'md' }}
            h="full"
            shadow="xl"
            direction="column"
            borderLeftWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              justify="space-between"
              align="flex-start"
              flexShrink={0}
            >
              <Box minW={0}>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.16em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb={0.5}
                >
                  PRONTUÁRIO • HISTÓRICO
                </Text>
                <Heading
                  as="h2"
                  fontSize="19px"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  lineHeight="1.2"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Histórico Clínico
                </Heading>
                <Text fontSize="12px" color="fg.muted" mt={0.5} truncate maxW="280px">
                  {atendimento?.paciente?.nome}
                </Text>
              </Box>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                w="32px"
                h="32px"
                minW="32px"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                onClick={() => setIsHistoricoOpen(false)}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </Flex>

            <Box p={5} overflowY="auto" flex={1} minH={0} bg="bg.canvas">
              {loadingHistorico ? (
                <Flex direction="column" align="center" justify="center" h={40} color="fg.muted">
                  <Spinner size="md" color="brand.600" mb={2.5} />
                  <Text fontFamily="mono" fontSize="11px" fontWeight="600" letterSpacing="0.1em" textTransform="uppercase">
                    Buscando registros...
                  </Text>
                </Flex>
              ) : erroHistorico ? (
                <Stack
                  role="alert"
                  gap={2}
                  p={3.5}
                  rounded="sm"
                  fontSize="12px"
                  bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                >
                  <Text fontWeight="600">{erroHistorico}</Text>
                  <chakra.button
                    type="button"
                    fontWeight="600"
                    textDecoration="underline"
                    alignSelf="flex-start"
                    cursor="pointer"
                    onClick={abrirHistorico}
                  >
                    Tentar novamente
                  </chakra.button>
                </Stack>
              ) : historico.length === 0 ? (
                <Box textAlign="center" mt={20}>
                  <Flex
                    w={12}
                    h={12}
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="sm"
                    align="center"
                    justify="center"
                    mx="auto"
                    mb={3}
                    color="fg.muted"
                  >
                    <Icon icon="lucide:file-text" width={22} height={22} />
                  </Flex>
                  <Text fontFamily="mono" fontSize="11px" fontWeight="600" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                    Nenhum registro anterior
                  </Text>
                </Box>
              ) : (
                <Stack gap={2.5}>
                  {historico.map((histAtend) => (
                    <Box
                      key={histAtend.id}
                      bg="bg.surface"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      overflow="hidden"
                      transition="all 0.15s"
                    >
                      <chakra.button
                        type="button"
                        aria-expanded={expandedHistId === histAtend.id}
                        onClick={() => setExpandedHistId(expandedHistId === histAtend.id ? null : histAtend.id)}
                        w="full"
                        textAlign="left"
                        px={4}
                        py={3}
                        display="flex"
                        justifyContent="space-between"
                        alignItems="center"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle' }}
                        transition="background-color 0.15s"
                      >
                        <Flex align="center" gap={3}>
                          <Flex
                            w={7}
                            h={7}
                            rounded="sm"
                            align="center"
                            justify="center"
                            bg={expandedHistId === histAtend.id ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                            color={expandedHistId === histAtend.id ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                            borderWidth="1px"
                            borderColor={expandedHistId === histAtend.id ? { base: 'brand.200', _dark: 'brand.800' } : 'border.subtle'}
                          >
                            {expandedHistId === histAtend.id ? (
                              <Icon icon="lucide:chevron-up" width={15} height={15} />
                            ) : (
                              <Icon icon="lucide:chevron-down" width={15} height={15} />
                            )}
                          </Flex>
                          <Box>
                            <Text
                              display="block"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontSize="12px"
                              fontWeight="700"
                              color="fg.primary"
                            >
                              {new Date(histAtend.criado_em).toLocaleDateString('pt-BR')}
                            </Text>
                            <Text fontSize="11px" fontWeight="500" color="fg.muted" lineClamp={1} mt={0.5}>
                              Dr(a). {histAtend.profissional?.nome || 'N/I'}
                            </Text>
                          </Box>
                        </Flex>
                        <Badge
                          fontSize="10px"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          bg="bg.subtle"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          px={2}
                          py={0.5}
                          rounded="sm"
                          color="fg.secondary"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                        >
                          FICHA #{histAtend.num_ficha || histAtend.id}
                        </Badge>
                      </chakra.button>

                      {expandedHistId === histAtend.id && (
                        <Box
                          p={4}
                          borderTopWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.subtle"
                        >
                          <HistoricoClinicoDetalhe key={histAtend.id} atendimentoId={histAtend.id} />
                        </Box>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Flex>
        </Flex>
      )}

      {/* ADICIONAR EXAME TEMP */}
      {exameTemp && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={100}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          p={4}
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="md"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              align="flex-start"
              justify="space-between"
              gap={3}
            >
              <Box minW={0}>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.16em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb={0.5}
                >
                  SOLICITAÇÃO DE EXAME
                </Text>
                <Heading
                  as="h3"
                  fontSize="18px"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Detalhes do Exame
                </Heading>
                <Text fontSize="12px" color={{ base: 'brand.600', _dark: 'brand.400' }} fontWeight="600" truncate mt={0.5}>
                  {exameTemp.nome}
                </Text>
              </Box>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                w="32px"
                h="32px"
                minW="32px"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                onClick={() => setExameTemp(null)}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </Flex>
            <Box p={6}>
              <chakra.label
                display="block"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1.5}
              >
                Justificativa Clínica
              </chakra.label>
              <Textarea
                rows={3}
                value={exameTemp.observacoes}
                onChange={e => setExameTemp({ ...exameTemp, observacoes: e.target.value })}
                placeholder="Ex: Suspeita clínica..."
                w="full"
                px={3.5}
                py={2.5}
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.primary"
                _placeholder={{ color: 'fg.muted' }}
                rounded="sm"
                fontSize="13px"
                resize="none"
                minLength={10}
                maxLength={50}
                _focus={{
                  borderColor: 'brand.600',
                  outline: 'none',
                }}
              />
            </Box>
            <Flex
              px={6}
              py={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              justify="flex-end"
              gap={2.5}
            >
              <Button
                type="button"
                variant="outline"
                onClick={() => setExameTemp(null)}
                px={4}
                h="36px"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarExame}
                px={5}
                h="36px"
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                gap={2}
              >
                <Icon icon="lucide:check" width={15} height={15} /> Confirmar
              </Button>
            </Flex>
          </Box>
        </Flex>
      )}

      {/* ADICIONAR MEDICAMENTO TEMP */}
      {medicamentoTemp && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={100}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          p={4}
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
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
            maxW="2xl"
            maxH="92vh"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              align="flex-start"
              justify="space-between"
              gap={3}
              flexShrink={0}
            >
              <Box minW={0}>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.16em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb={0.5}
                >
                  PRESCRIÇÃO DE MEDICAMENTO
                </Text>
                <Heading
                  as="h3"
                  fontSize="19px"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  {medicamentoTemp._editUid ? 'Editar Medicamento' : 'Prescrever Medicamento'}
                </Heading>
                <Text fontSize="12px" color={{ base: 'brand.600', _dark: 'brand.400' }} fontWeight="600" truncate mt={0.5}>
                  {medicamentoTemp.nome}
                </Text>
              </Box>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                w="32px"
                h="32px"
                minW="32px"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                onClick={() => setMedicamentoTemp(null)}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </Flex>

            <Box overflowY="auto" flex={1} minH={0}>
              <Stack p={6} gap={4}>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Box>
                  <chakra.label
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Dosagem <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:hash" width={15} height={15} />
                    </Box>
                    <Input
                      type="text"
                      value={medicamentoTemp.dosagem}
                      onChange={e => setMedicamentoTemp({ ...medicamentoTemp, dosagem: e.target.value })}
                      placeholder="Ex: 1, 500"
                      minLength={1}
                      maxLength={10}
                      w="full"
                      pl={9}
                      pr={3}
                      h="38px"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontSize="13px"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        borderColor: 'brand.600',
                        outline: 'none',
                      }}
                    />
                  </Box>
                </Box>
                <Box>
                  <chakra.label
                    display="block"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Tipo <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:Pipette" width={15} height={15} />
                    </Box>
                    {(() => {
                      const _col1 = createListCollection({ items: [...(medicamentoTemp.dosagensDisponiveis && medicamentoTemp.dosagensDisponiveis.length > 0 ? medicamentoTemp.dosagensDisponiveis.map((d: any) => ({ value: String(d.tipo_dosagem.nome), label: String(d.tipo_dosagem.nome) })) : listaTiposDosagem.map((tipo) => ({ value: String(tipo.nome), label: String(tipo.nome) })))] });
                      return (
                        <Select.Root collection={_col1} value={String((medicamentoTemp.tipo_dosagem) ?? '') !== '' ? [String(medicamentoTemp.tipo_dosagem)] : []} onValueChange={(details) => {
                          const nomeSel = (details.value[0] ?? '');
                          const dosagemVinc = (medicamentoTemp.dosagensDisponiveis || []).find(
                            (d: any) => d.tipo_dosagem?.nome === nomeSel
                          );
                          const dosagemCat = listaTiposDosagem.find((t) => t.nome === nomeSel);
                          setMedicamentoTemp({
                            ...medicamentoTemp,
                            tipo_dosagem: nomeSel,
                            tipo_dosagem_id: dosagemVinc?.tipo_dosagem_id ?? dosagemVinc?.tipo_dosagem?.id ?? dosagemCat?.id ?? null,
                          });
                        }} size="md" width="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" pl={9} pr={8} h="38px" fontSize="13px" rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder='Selecione...' truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                <chakra.label
                  display="block"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Via de Administração <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                </chakra.label>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="lucide:syringe" width={15} height={15} />
                  </Box>
                  {(() => {
                    const _col2 = createListCollection({ items: [...(medicamentoTemp.viasDisponiveis && medicamentoTemp.viasDisponiveis.length > 0 ? medicamentoTemp.viasDisponiveis.map((v: any) => ({ value: String(v.via_administracao.nome), label: String(v.via_administracao.nome) })) : listaViasAdministracao.map((via) => ({ value: String(via.nome), label: String(via.nome) })))] });
                    return (
                      <Select.Root collection={_col2} value={String((medicamentoTemp.via) ?? '') !== '' ? [String(medicamentoTemp.via)] : []} onValueChange={(details) => setMedicamentoTemp({ ...medicamentoTemp, via: (details.value[0] ?? '') })} size="md" width="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" pl={9} pr={8} h="38px" fontSize="13px" rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                            <Select.ValueText placeholder='Selecione...' truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col2.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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

              {/* Frequência de Administração (padrão MedicacaoFormModal) */}
              <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Stack gap={3.5}>
                  <Flex
                    flexWrap="wrap"
                    align="center"
                    justify="space-between"
                    gap={2}
                    pb={2.5}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Flex align="center" gap={2}>
                      <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
                        <Icon icon="lucide:clock" width={15} height={15} />
                      </Box>
                      <Box>
                        <Heading
                          as="h4"
                          fontFamily="mono"
                          fontSize="11px"
                          fontWeight="700"
                          letterSpacing="0.08em"
                          textTransform="uppercase"
                          color="fg.primary"
                        >
                          Frequência de Administração
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Use um atalho rápido ou personalize o intervalo abaixo
                        </Text>
                      </Box>
                    </Flex>

                    <Flex flexWrap="wrap" align="center" gap={1}>
                      {[
                        { label: 'Dose única', tipo: 'UNICA', valor: '' },
                        { label: '4/4h', tipo: 'DE', valor: '4' },
                        { label: '6/6h', tipo: 'DE', valor: '6' },
                        { label: '8/8h', tipo: 'DE', valor: '8' },
                        { label: '12/12h', tipo: 'DE', valor: '12' },
                        { label: '24/24h', tipo: 'DE', valor: '24' },
                        { label: '1x/dia', tipo: 'VEZES', valor: '1' },
                        { label: 'Contínua', tipo: 'CONTINUA', valor: '' },
                      ].map((atalho) => {
                        const freqTipoAtual = medicamentoTemp.frequencia_tipo || 'UNICA';
                        const freqValorAtual = medicamentoTemp.frequencia_valor || '';
                        const ativo =
                          freqTipoAtual === atalho.tipo &&
                          (atalho.tipo === 'CONTINUA' ||
                            atalho.tipo === 'UNICA' ||
                            freqValorAtual === atalho.valor);
                        return (
                          <Button
                            key={atalho.label}
                            type="button"
                            size="2xs"
                            variant={ativo ? 'solid' : 'outline'}
                            colorPalette={ativo ? 'brand' : 'gray'}
                            onClick={() =>
                              setMedicamentoTemp({
                                ...medicamentoTemp,
                                frequencia_tipo: atalho.tipo,
                                frequencia_valor: atalho.valor,
                              })
                            }
                            px={2.5}
                            py={1}
                            h="26px"
                            rounded="sm"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="10px"
                            fontWeight="700"
                            bg={ativo ? 'brand.600' : 'bg.surface'}
                            color={ativo ? 'white' : 'fg.secondary'}
                            borderColor={ativo ? 'brand.600' : 'border.subtle'}
                            _hover={ativo ? { bg: 'brand.700' } : { bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                          >
                            {atalho.label}
                          </Button>
                        );
                      })}
                    </Flex>
                  </Flex>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
                    <chakra.label
                      onClick={() =>
                        setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'DE' })
                      }
                      display="flex"
                      alignItems="center"
                      gap={2}
                      p={2.5}
                      rounded="sm"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'DE'
                          ? { base: 'brand.50', _dark: 'brand.950/50' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'DE'
                          ? { base: 'brand.400', _dark: 'brand.700' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={medicamentoTemp.frequencia_tipo === 'DE' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'DE' })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                        De
                      </Text>
                      <Input
                        type="text"
                        size="xs"
                        disabled={medicamentoTemp.frequencia_tipo !== 'DE'}
                        value={
                          medicamentoTemp.frequencia_tipo === 'DE'
                            ? medicamentoTemp.frequencia_valor || ''
                            : ''
                        }
                        onChange={(e) =>
                          setMedicamentoTemp({
                            ...medicamentoTemp,
                            frequencia_valor: e.target.value,
                          })
                        }
                        placeholder="8"
                        w={14}
                        px={2}
                        py={1}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="12px"
                        fontWeight="600"
                        textAlign="center"
                      />
                      <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                        em{' '}
                        {medicamentoTemp.frequencia_tipo === 'DE' &&
                        medicamentoTemp.frequencia_valor
                          ? medicamentoTemp.frequencia_valor
                          : '...'}{' '}
                        hora(s)
                      </Text>
                    </chakra.label>

                    <chakra.label
                      onClick={() =>
                        setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'VEZES' })
                      }
                      display="flex"
                      alignItems="center"
                      gap={2}
                      p={2.5}
                      rounded="sm"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'VEZES'
                          ? { base: 'brand.50', _dark: 'brand.950/50' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'VEZES'
                          ? { base: 'brand.400', _dark: 'brand.700' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={medicamentoTemp.frequencia_tipo === 'VEZES' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'VEZES' })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Input
                        type="text"
                        size="xs"
                        disabled={medicamentoTemp.frequencia_tipo !== 'VEZES'}
                        value={
                          medicamentoTemp.frequencia_tipo === 'VEZES'
                            ? medicamentoTemp.frequencia_valor || ''
                            : ''
                        }
                        onChange={(e) =>
                          setMedicamentoTemp({
                            ...medicamentoTemp,
                            frequencia_valor: e.target.value,
                          })
                        }
                        placeholder="1"
                        w={14}
                        px={2}
                        py={1}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="12px"
                        fontWeight="600"
                        textAlign="center"
                      />
                      <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                        vez(es) ao dia
                      </Text>
                    </chakra.label>

                    <chakra.label
                      onClick={() =>
                        setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'AS' })
                      }
                      display="flex"
                      alignItems="center"
                      gap={2}
                      p={2.5}
                      rounded="sm"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'AS'
                          ? { base: 'brand.50', _dark: 'brand.950/50' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'AS'
                          ? { base: 'brand.400', _dark: 'brand.700' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={medicamentoTemp.frequencia_tipo === 'AS' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'AS' })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                        Às
                      </Text>
                      <Input
                        type="text"
                        size="xs"
                        disabled={medicamentoTemp.frequencia_tipo !== 'AS'}
                        value={
                          medicamentoTemp.frequencia_tipo === 'AS'
                            ? medicamentoTemp.frequencia_valor || ''
                            : ''
                        }
                        onChange={(e) =>
                          setMedicamentoTemp({
                            ...medicamentoTemp,
                            frequencia_valor: e.target.value,
                          })
                        }
                        placeholder="08, 14, 20"
                        w={24}
                        px={2}
                        py={1}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="12px"
                        fontWeight="600"
                      />
                      <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                        hora(s)
                      </Text>
                    </chakra.label>

                    <chakra.label
                      onClick={() =>
                        setMedicamentoTemp({
                          ...medicamentoTemp,
                          frequencia_tipo: 'CONTINUA',
                          frequencia_valor: '',
                        })
                      }
                      display="flex"
                      alignItems="center"
                      gap={2}
                      p={2.5}
                      rounded="sm"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'CONTINUA'
                          ? { base: 'brand.50', _dark: 'brand.950/50' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'CONTINUA'
                          ? { base: 'brand.400', _dark: 'brand.700' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={medicamentoTemp.frequencia_tipo === 'CONTINUA' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({
                            ...medicamentoTemp,
                            frequencia_tipo: 'CONTINUA',
                            frequencia_valor: '',
                          })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                        Contínua
                      </Text>
                    </chakra.label>
                  </SimpleGrid>

                  <Flex align="center" justify="space-between" gap={3} flexWrap="wrap">
                    <chakra.label
                      onClick={() =>
                        setMedicamentoTemp({
                          ...medicamentoTemp,
                          frequencia_tipo: 'UNICA',
                          frequencia_valor: '',
                        })
                      }
                      display="inline-flex"
                      alignItems="center"
                      gap={2}
                      px={3}
                      py={1.5}
                      rounded="sm"
                      borderWidth="1px"
                      cursor="pointer"
                      fontSize="12px"
                      fontWeight="600"
                      color="fg.secondary"
                      bg={
                        (medicamentoTemp.frequencia_tipo || 'UNICA') === 'UNICA'
                          ? { base: 'brand.50', _dark: 'brand.950/50' }
                          : 'bg.surface'
                      }
                      borderColor={
                        (medicamentoTemp.frequencia_tipo || 'UNICA') === 'UNICA'
                          ? { base: 'brand.400', _dark: 'brand.700' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={(medicamentoTemp.frequencia_tipo || 'UNICA') === 'UNICA' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({
                            ...medicamentoTemp,
                            frequencia_tipo: 'UNICA',
                            frequencia_valor: '',
                          })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      Dose única
                    </chakra.label>

                    <chakra.label
                      display="inline-flex"
                      alignItems="center"
                      gap={2}
                      px={3}
                      py={1.5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={medicamentoTemp.se_necessario ? 'amber.500' : 'border.subtle'}
                      bg={
                        medicamentoTemp.se_necessario
                          ? { base: 'amber.50', _dark: 'amber.950/35' }
                          : 'bg.surface'
                      }
                      cursor="pointer"
                      fontSize="12px"
                      fontWeight="600"
                      color="fg.primary"
                    >
                      <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(Boolean(medicamentoTemp.se_necessario))} onCheckedChange={(details) => setMedicamentoTemp({
                            ...medicamentoTemp,
                            se_necessario: Boolean(details.checked),
                          })}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                      Se necessário (S/N)
                    </chakra.label>
                  </Flex>
                </Stack>
              </Box>

              <Box>
                <chakra.label
                  display="block"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Observações / Orientações de Aplicação
                </chakra.label>
                <Textarea
                  rows={2}
                  value={medicamentoTemp.observacoes}
                  onChange={e => setMedicamentoTemp({ ...medicamentoTemp, observacoes: e.target.value })}
                  placeholder="Ex: Diluir em 100 mL de SF 0,9% e infundir em 30 min..."
                  w="full"
                  px={3.5}
                  py={2.5}
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  rounded="sm"
                  fontSize="13px"
                  resize="none"
                  _focus={{
                    borderColor: 'brand.600',
                    outline: 'none',
                  }}
                />
              </Box>
              </Stack>
            </Box>

            <Flex
              px={6}
              py={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              justify="flex-end"
              gap={2.5}
              flexShrink={0}
            >
              <Button
                type="button"
                variant="outline"
                onClick={() => setMedicamentoTemp(null)}
                px={4}
                h="36px"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarMedicamento}
                disabled={!medicamentoTemp.dosagem}
                px={5}
                h="36px"
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                gap={2}
              >
                <Icon icon="lucide:check" width={15} height={15} />{' '}
                {medicamentoTemp._editUid ? 'Salvar Alterações' : 'Adicionar'}
              </Button>
            </Flex>
          </Flex>
        </Flex>
      )}

      {/* ADICIONAR PROCEDIMENTO TEMP */}
      {procedimentoTemp && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={100}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          p={4}
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="md"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              align="flex-start"
              justify="space-between"
              gap={3}
            >
              <Box minW={0}>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.16em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb={0.5}
                >
                  PROCEDIMENTO AMBULATORIAL
                </Text>
                <Heading
                  as="h3"
                  fontSize="18px"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Adicionar Procedimento
                </Heading>
                <Text fontSize="12px" color={{ base: 'brand.600', _dark: 'brand.400' }} fontWeight="600" truncate mt={0.5}>
                  {procedimentoTemp.nome}
                </Text>
              </Box>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                w="32px"
                h="32px"
                minW="32px"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                onClick={() => setProcedimentoTemp(null)}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </Flex>
            <Box p={6}>
              <chakra.label
                display="block"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1.5}
              >
                Observações da Sessão
              </chakra.label>
              <Textarea
                rows={3}
                value={procedimentoTemp.observacoes}
                onChange={e => setProcedimentoTemp({ ...procedimentoTemp, observacoes: e.target.value })}
                placeholder="Ex: Paciente relatou melhora..."
                w="full"
                px={3.5}
                py={2.5}
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.primary"
                _placeholder={{ color: 'fg.muted' }}
                rounded="sm"
                fontSize="13px"
                resize="none"
                _focus={{
                  borderColor: 'brand.600',
                  outline: 'none',
                }}
              />
            </Box>
            <Flex
              px={6}
              py={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              justify="flex-end"
              gap={2.5}
            >
              <Button
                type="button"
                variant="outline"
                onClick={() => setProcedimentoTemp(null)}
                px={4}
                h="36px"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarProcedimento}
                px={5}
                h="36px"
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                gap={2}
              >
                <Icon icon="lucide:check" width={15} height={15} /> Confirmar
              </Button>
            </Flex>
          </Box>
        </Flex>
      )}

      {/* COMPONENTES EXTERNOS (AIH e Receita Fixa mantidos) */}
      {isAihModalOpen && <LaudoAihModal isOpen atendimento={atendimento} onClose={() => { setIsAihModalOpen(false); router.push(`/fila-atendimento`); }} />}
      {isReceitaOpen && <ReceituarioModal isOpen onClose={() => setIsReceitaOpen(false)} dados={dadosReceita} />}
      {isExamesOpen && <ExamesModal isOpen onClose={() => setIsExamesOpen(false)} dados={dadosExames} />}

    </ProtectedRoute>
  );
}
