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
    <Flex minH="60vh" direction="column" align="center" justify="center" color="fg.muted">
      <Spinner size="lg" color="blue.600" borderWidth="3px" mb={3} />
      <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
        Preparando consultório...
      </Text>
    </Flex>
  );

  return (
    <ProtectedRoute permissions={['atendimento:fila:pagina', 'atendimento:atualizar']} matchAll={true}>
      <Flex direction="column" gap={4} pb={8} color="fg.primary">

        {/* CABEÇALHO */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap={4}
          >
            <Flex align="center" gap={3.5}>
              <IconButton
                type="button"
                aria-label="Voltar"
                title="Voltar"
                onClick={() => router.push('/fila_atendimento')}
                w={10}
                h={10}
                minW={10}
                bg="bg.subtle"
                color="fg.secondary"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                _hover={{ bg: 'bg.muted' }}
                flexShrink={0}
              >
                <Icon icon="lucide:arrow-left" width={16} height={16} />
              </IconButton>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg="blue.100"
                color="blue.600"
                _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="foundation:clipboard-pencil" width={28} height={28} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Sala de Atendimento
                  </Heading>
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg="blue.100"
                    color="blue.600"
                    _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                    fontFamily="mono"
                  >
                    <Box as="span" w={1.5} h={1.5} rounded="full" bg="blue.600" _dark={{ bg: 'blue.400' }} />
                    Ficha #{atendimento?.num_ficha || atendimento?.id}
                  </Badge>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Prontuário eletrônico do paciente, prescrições e conduta clínica
                </Text>
              </Box>
            </Flex>
          </Flex>
        </Box>

        <Grid templateColumns={{ base: '1fr', lg: 'repeat(3, 1fr)' }} gap={4} alignItems="start">
          {/* COLUNA ESQUERDA */}
          <GridItem colSpan={{ base: 1, lg: 1 }}>
            <InfoPacienteAtendimento atendimento={atendimento} onAbrirHistorico={abrirHistorico} />
          </GridItem>

          {/* COLUNA DIREITA (Prontuário) */}
          <GridItem colSpan={{ base: 1, lg: 2 }}>
            <Flex
              bg="bg.surface"
              rounded="2xl"
              shadow="xs"
              borderWidth="1px"
              borderColor="border.subtle"
              overflow="hidden"
              direction="column"
            >
              <Flex
                px={6}
                py={4}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                align="center"
                justify="space-between"
              >
                <Flex align="center" gap={3}>
                  <Flex
                    w={9}
                    h={9}
                    rounded="xl"
                    bg="blue.100"
                    color="blue.600"
                    _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:file-text" width={20} height={20} />
                  </Flex>
                  <Box>
                    <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
                      Ficha Médica
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Registre a evolução clínica, diagnóstico e prescrições da consulta
                    </Text>
                  </Box>
                </Flex>
              </Flex>

              <Box p={6}>
                {erro && (
                  <Flex
                    mb={5}
                    p={3.5}
                    bg="rose.50"
                    color="rose.600"
                    borderWidth="1px"
                    borderColor="rose.200"
                    _dark={{ bg: 'rose.950/30', color: 'rose.400', borderColor: 'rose.900' }}
                    rounded="xl"
                    fontWeight="semibold"
                    fontSize="xs"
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
                  <Stack gap={5}>

                    {/* 1. ANAMNESE */}
                    <Stack
                      p={5}
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={4}
                    >
                      <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Flex
                          w={7}
                          h={7}
                          rounded="lg"
                          bg="blue.100"
                          color="blue.600"
                          _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="lucide:clipboard-list" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            Anamnese / Exame Físico <Text as="span" color="rose.500">*</Text>
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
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
                        rounded="xl"
                        resize="none"
                        fontSize="sm"
                        _focus={{
                          borderColor: 'blue.500',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                        }}
                      />
                    </Stack>

                    {/* 2. DIAGNÓSTICO CID */}
                    <Stack
                      p={5}
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={4}
                    >
                      <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Flex
                          w={7}
                          h={7}
                          rounded="lg"
                          bg="blue.100"
                          color="blue.600"
                          _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="material-symbols:view-list-sharp" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            Hipótese Diagnóstica (CID) <Text as="span" color="rose.500">*</Text>
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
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
                            bg="blue.100"
                            color="blue.700"
                            borderWidth="1px"
                            borderColor="blue.200"
                            _dark={{ bg: 'blue.900/30', color: 'blue.300', borderColor: 'blue.800' }}
                            px={3.5}
                            py={2}
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                          >
                            <Text as="span">{cidSelecionado.codigo} - {cidSelecionado.descricao}</Text>
                            <chakra.button
                              type="button"
                              onClick={() => setCidSelecionado(null)}
                              p={0.5}
                              color="blue.500"
                              rounded="md"
                              cursor="pointer"
                              _hover={{ color: 'blue.800', bg: 'blue.200' }}
                              _dark={{ _hover: { color: 'blue.200', bg: 'blue.800' } }}
                            >
                              <Icon icon="lucide:x" width={14} height={14} />
                            </chakra.button>
                          </Flex>
                        </Flex>
                      )}
                    </Stack>

                    {/* 3. PROCEDIMENTOS */}
                    <Stack
                      p={5}
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={4}
                    >
                      <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Flex
                          w={7}
                          h={7}
                          rounded="lg"
                          bg="blue.100"
                          color="blue.600"
                          _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="lucide:activity" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            Procedimentos da Sessão
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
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
                        <Stack gap={2.5} pt={1}>
                          {procedimentosSelecionados.map((proc, idx) => (
                            <Flex
                              key={idx}
                              direction="column"
                              bg="bg.surface"
                              color="fg.primary"
                              px={4}
                              py={3}
                              rounded="xl"
                              fontSize="sm"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              shadow="2xs"
                            >
                              <Flex justify="space-between" align="flex-start" fontWeight="semibold" fontSize="xs">
                                <Text as="span">{proc.nome}</Text>
                                <chakra.button
                                  type="button"
                                  onClick={() => setProcedimentosSelecionados(procedimentosSelecionados.filter(p => p.procedimento_id !== proc.procedimento_id))}
                                  color="fg.muted"
                                  _hover={{ color: 'rose.500' }}
                                  p={1}
                                  mt={-1}
                                  mr={-1}
                                  cursor="pointer"
                                >
                                  <Icon icon="lucide:x" width={16} height={16} />
                                </chakra.button>
                              </Flex>
                              {proc.observacoes && (
                                <Text as="span" color="fg.muted" mt={1} fontSize="xs">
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
                      p={5}
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={4}
                    >
                      <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Flex
                          w={7}
                          h={7}
                          rounded="lg"
                          bg="blue.100"
                          color="blue.600"
                          _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="material-symbols-light:medication" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            Prescrição de Medicamentos (Unidade)
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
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
                          rounded="xl"
                          bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
                          borderWidth="1px"
                          borderColor={{ base: 'rose.200', _dark: 'rose.900' }}
                          color={{ base: 'rose.700', _dark: 'rose.300' }}
                          fontSize="xs"
                        >
                          <Box flexShrink={0} mt={0.5}>
                            <Icon icon="lucide:shield-alert" width={16} height={16} />
                          </Box>
                          <Box>
                            <Text fontWeight="bold">
                              Alerta de Alergia Ativa ({atendimento.paciente.alergias_ativas.length})
                            </Text>
                            <Text fontSize="11px" mt={0.5}>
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
                                px={4}
                                py={3}
                                rounded="xl"
                                fontSize="sm"
                                borderWidth="1px"
                                borderColor={isBloqueado ? { base: 'emerald.200', _dark: 'emerald.900' } : 'border.subtle'}
                                shadow="2xs"
                              >
                                <Flex justify="space-between" align="flex-start" gap={2} fontWeight="semibold" fontSize="xs" mb={2}>
                                  <Flex align="center" wrap="wrap" gap={2}>
                                    <Text as="span">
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
                                          rounded="full"
                                          fontSize="2xs"
                                          bg={{ base: 'emerald.50', _dark: 'emerald.950/50' }}
                                          color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                          borderWidth="1px"
                                          borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                        >
                                          <Icon icon="lucide:lock" width={11} height={11} />
                                          Prescrição #{med.prescricao_id}
                                        </Badge>
                                        {med.prescricao_status && (
                                          <Badge
                                            px={2}
                                            py={0.5}
                                            rounded="full"
                                            fontSize="2xs"
                                            bg={med.prescricao_status === 'DISPENSADA' ? { base: 'blue.50', _dark: 'blue.950/50' } : { base: 'amber.50', _dark: 'amber.950/50' }}
                                            color={med.prescricao_status === 'DISPENSADA' ? { base: 'blue.700', _dark: 'blue.300' } : { base: 'amber.700', _dark: 'amber.300' }}
                                          >
                                            {med.prescricao_status === 'DISPENSADA' ? 'Triada / Dispensada' : 'Aguardando farmácia'}
                                          </Badge>
                                        )}
                                      </>
                                    ) : (
                                      <Badge
                                        px={2}
                                        py={0.5}
                                        rounded="full"
                                        fontSize="2xs"
                                        bg={{ base: 'blue.50', _dark: 'blue.950/50' }}
                                        color={{ base: 'blue.700', _dark: 'blue.300' }}
                                      >
                                        Nova prescrição
                                      </Badge>
                                    )}
                                    {med.se_necessario && (
                                      <Badge
                                        px={2}
                                        py={0.5}
                                        rounded="full"
                                        fontSize="2xs"
                                        bg={{ base: 'amber.50', _dark: 'amber.950/50' }}
                                        color={{ base: 'amber.700', _dark: 'amber.300' }}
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
                                        _hover={{ color: 'blue.500' }}
                                        p={1}
                                        cursor="pointer"
                                      >
                                        <Icon icon="lucide:pencil" width={14} height={14} />
                                      </chakra.button>
                                      <chakra.button
                                        type="button"
                                        title="Remover medicação"
                                        onClick={() => removerMedicamento(med._uid)}
                                        color="fg.muted"
                                        _hover={{ color: 'rose.500' }}
                                        p={1}
                                        cursor="pointer"
                                      >
                                        <Icon icon="lucide:x" width={16} height={16} />
                                      </chakra.button>
                                    </Flex>
                                  )}
                                </Flex>
                                <SimpleGrid
                                  columns={{ base: 1, sm: 3 }}
                                  gap={2}
                                  fontSize="xs"
                                  fontWeight="medium"
                                  color="fg.secondary"
                                  bg="bg.subtle"
                                  p={2.5}
                                  rounded="lg"
                                  borderWidth="1px"
                                  borderColor="border.subtle"
                                >
                                  <Text as="span">Dose: <strong>{med.dosagem} {med.tipo_dosagem}</strong></Text>
                                  <Text as="span">Via: <strong>{med.via}</strong></Text>
                                  <Text as="span">Frequência: <strong>{med.frequencia || 'Dose única'}</strong></Text>
                                </SimpleGrid>
                                {med.observacoes && (
                                  <Text as="span" color="fg.muted" mt={2} fontSize="xs">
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
                      p={5}
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={4}
                    >
                      <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Flex
                          w={7}
                          h={7}
                          rounded="lg"
                          bg="blue.100"
                          color="blue.600"
                          _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="healthicons:clinical-a" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            Solicitação de Exames
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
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
                        <Stack gap={2.5} pt={1}>
                          {examesSelecionados.map((exame, idx) => (
                            <Flex
                              key={idx}
                              direction="column"
                              bg="bg.surface"
                              color="fg.primary"
                              px={4}
                              py={3}
                              rounded="xl"
                              fontSize="sm"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              shadow="2xs"
                            >
                              <Flex justify="space-between" align="flex-start" fontWeight="semibold" fontSize="xs">
                                <Text as="span">{exame.nome}</Text>
                                <chakra.button
                                  type="button"
                                  onClick={() => setExamesSelecionados(examesSelecionados.filter(e => e.exame_id !== exame.exame_id))}
                                  color="fg.muted"
                                  _hover={{ color: 'rose.500' }}
                                  p={1}
                                  mt={-1}
                                  mr={-1}
                                  cursor="pointer"
                                >
                                  <Icon icon="lucide:x" width={16} height={16} />
                                </chakra.button>
                              </Flex>
                              {exame.observacoes && (
                                <Text as="span" color="fg.muted" mt={1} fontSize="xs">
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
                      p={5}
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={4}
                    >
                      <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                        <Flex
                          w={7}
                          h={7}
                          rounded="lg"
                          bg="blue.100"
                          color="blue.600"
                          _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                          align="center"
                          justify="center"
                        >
                          <Icon icon="lucide:file-text" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                            Conduta / Orientações <Text as="span" color="rose.500">*</Text>
                          </Heading>
                          <Text fontSize="11px" color="fg.muted">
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
                        rounded="xl"
                        resize="none"
                        fontSize="sm"
                        _focus={{
                          borderColor: 'blue.500',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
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
                  onClick={() => {
                    setDadosExames({
                      pacienteNome: atendimento?.paciente?.nome || '',
                      medicoNome: atendimento?.profissional?.nome || '',
                      medicoCRM: atendimento?.profissional?.registro_conselho || '',
                      exames: examesSelecionados
                    });
                    setIsExamesOpen(true);
                  }}
                  variant="outline"
                  px={4}
                  py={2.5}
                  h="auto"
                  bg="bg.surface"
                  color="fg.secondary"
                  borderColor="border.subtle"
                  _hover={{ bg: 'bg.muted' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  shadow="2xs"
                  gap={2}
                >
                  <Icon icon="lucide:printer" width={16} height={16} />
                  Imprimir Exames
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setDadosReceita({
                      pacienteNome: atendimento?.paciente?.nome || '',
                      medicoNome: atendimento?.profissional?.nome || '',
                      medicoCRM: atendimento?.profissional?.registro_conselho || '',
                      medicamentos: medicamentosSelecionados
                    });
                    setIsReceitaOpen(true);
                  }}
                  variant="outline"
                  px={4}
                  py={2.5}
                  h="auto"
                  bg="bg.surface"
                  color="fg.secondary"
                  borderColor="border.subtle"
                  _hover={{ bg: 'bg.muted' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  shadow="2xs"
                  gap={2}
                >
                  <Icon icon="lucide:printer" width={16} height={16} />
                  Imprimir Receituário
                </Button>
                <Can permissions={['atendimento:fila:pagina', 'atendimento:atualizar']} matchAll={true}>
                  <Button
                    type="submit"
                    form="prontuario-form"
                    disabled={isFinalizado || salvando}
                    px={5}
                    py={2.5}
                    h="auto"
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    shadow={isFinalizado ? 'none' : 'xs'}
                    colorPalette={isFinalizado ? 'slate' : 'blue'}
                    bg={isFinalizado ? 'bg.muted' : 'blue.600'}
                    _hover={isFinalizado ? undefined : { bg: 'blue.700' }}
                    color={isFinalizado ? 'fg.muted' : 'white'}
                    gap={2}
                  >
                    <Icon icon="lucide:save" width={16} height={16} />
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
          backdropFilter="blur(4px)"
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="sm"
            overflow="hidden"
            textAlign="center"
            p={6}
          >
            <Flex
              w={14}
              h={14}
              bg="blue.100"
              color="blue.600"
              _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
              rounded="2xl"
              align="center"
              justify="center"
              mx="auto"
              mb={4}
            >
              <Icon icon="lucide:pill" width={28} height={28} />
            </Flex>
            <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.primary" mb={1.5}>
              Emitir Receituário?
            </Heading>
            <Text fontSize="xs" color="fg.muted" mb={6} lineHeight="relaxed">
              Deseja emitir um receituário avulso para o paciente levar para casa?
            </Text>
            <Stack gap={2.5}>
              <Button
                type="button"
                onClick={() => { setIsPerguntaReceitaOpen(false); setIsReceitaLivreOpen(true); }}
                w="full"
                py={2.5}
                h="auto"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                shadow="xs"
              >
                Sim, preencher receita
              </Button>
              <Button
                type="button"
                onClick={() => { setIsPerguntaReceitaOpen(false); setIsPerguntaAtestadoOpen(true); }}
                w="full"
                py={2.5}
                h="auto"
                bg="bg.subtle"
                _hover={{ bg: 'bg.muted' }}
                color="fg.secondary"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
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
          backdropFilter="blur(4px)"
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="sm"
            overflow="hidden"
            textAlign="center"
            p={6}
          >
            <Flex
              w={14}
              h={14}
              bg="blue.100"
              color="blue.600"
              _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
              rounded="2xl"
              align="center"
              justify="center"
              mx="auto"
              mb={4}
            >
              <Icon icon="lucide:file-text" width={28} height={28} />
            </Flex>
            <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.primary" mb={1.5}>
              Emitir Atestado?
            </Heading>
            <Text fontSize="xs" color="fg.muted" mb={6} lineHeight="relaxed">
              Deseja emitir um atestado médico de afastamento para este paciente?
            </Text>
            <Stack gap={2.5}>
              <Button
                type="button"
                onClick={() => { setIsPerguntaAtestadoOpen(false); setIsAtestadoModalOpen(true); }}
                w="full"
                py={2.5}
                h="auto"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                shadow="xs"
              >
                Sim, emitir atestado
              </Button>
              <Button
                type="button"
                onClick={() => { setIsPerguntaAtestadoOpen(false); setIsFichaModalOpen(true); }}
                w="full"
                py={2.5}
                h="auto"
                bg="bg.subtle"
                _hover={{ bg: 'bg.muted' }}
                color="fg.secondary"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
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
      {isFichaModalOpen && <AtendimentoViewModal isOpen onClose={() => { setIsFichaModalOpen(false); router.push('/fila_atendimento'); }} atendimento={atendimento} />}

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
          backdropFilter="blur(4px)"
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="lg"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              justify="space-between"
              align="center"
            >
              <Flex align="center" gap={3.5}>
                <Flex
                  w={11}
                  h={11}
                  rounded="xl"
                  bg="blue.100"
                  color="blue.600"
                  _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon icon="lucide:log-out" width={24} height={24} />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    Finalizar Atendimento
                  </Heading>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Selecione o desfecho clínico do paciente
                  </Text>
                </Box>
              </Flex>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                w={8}
                h={8}
                minW={8}
                rounded="lg"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                onClick={() => setIsDesfechoModalOpen(false)}
              >
                <Icon icon="lucide:x" width={20} height={20} />
              </IconButton>
            </Flex>

            <Stack p={6} gap={3}>
              <chakra.label
                display="flex"
                alignItems="center"
                p={4}
                borderWidth="1px"
                rounded="2xl"
                cursor="pointer"
                transition="all 0.2s"
                bg={desfecho === 'ALTA_MELHORADA' ? 'blue.50' : 'bg.surface'}
                borderColor={desfecho === 'ALTA_MELHORADA' ? 'blue.500' : 'border.subtle'}
                _hover={{ borderColor: desfecho === 'ALTA_MELHORADA' ? 'blue.500' : 'blue.300' }}
                _dark={{
                  bg: desfecho === 'ALTA_MELHORADA' ? 'blue.900/20' : 'bg.surface',
                }}
              >
                <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={desfecho === 'ALTA_MELHORADA' ? String("ALTA_MELHORADA") : ''} onValueChange={() => setDesfecho("ALTA_MELHORADA" as DesfechoAtendimento)}><RadioGroup.Item value={String("ALTA_MELHORADA")} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                <Flex ml={3.5} align="center">
                  <Flex
                    w={10}
                    h={10}
                    rounded="xl"
                    mr={3.5}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={desfecho === 'ALTA_MELHORADA' ? 'blue.100' : 'bg.subtle'}
                    color={desfecho === 'ALTA_MELHORADA' ? 'blue.600' : 'fg.muted'}
                    _dark={{
                      bg: desfecho === 'ALTA_MELHORADA' ? 'blue.900/50' : 'bg.subtle',
                      color: desfecho === 'ALTA_MELHORADA' ? 'blue.400' : 'fg.muted',
                    }}
                  >
                    <Icon icon="lucide:check" width={20} height={20} />
                  </Flex>
                  <Box>
                    <Text display="block" fontWeight="bold" fontSize="sm" color="fg.primary">
                      Alta Melhorada
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      Paciente liberado sem necessidade de retorno imediato.
                    </Text>
                  </Box>
                </Flex>
              </chakra.label>

              <chakra.label
                display="flex"
                alignItems="center"
                p={4}
                borderWidth="1px"
                rounded="2xl"
                cursor="pointer"
                transition="all 0.2s"
                bg={desfecho === 'REAVALIACAO' ? 'amber.50' : 'bg.surface'}
                borderColor={desfecho === 'REAVALIACAO' ? 'amber.500' : 'border.subtle'}
                _hover={{ borderColor: desfecho === 'REAVALIACAO' ? 'amber.500' : 'amber.300' }}
                _dark={{
                  bg: desfecho === 'REAVALIACAO' ? 'amber.900/20' : 'bg.surface',
                }}
              >
                <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={desfecho === 'REAVALIACAO' ? String("REAVALIACAO") : ''} onValueChange={() => setDesfecho("REAVALIACAO" as DesfechoAtendimento)}><RadioGroup.Item value={String("REAVALIACAO")} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                <Flex ml={3.5} align="center">
                  <Flex
                    w={10}
                    h={10}
                    rounded="xl"
                    mr={3.5}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={desfecho === 'REAVALIACAO' ? 'amber.100' : 'bg.subtle'}
                    color={desfecho === 'REAVALIACAO' ? 'amber.600' : 'fg.muted'}
                    _dark={{
                      bg: desfecho === 'REAVALIACAO' ? 'amber.900/50' : 'bg.subtle',
                      color: desfecho === 'REAVALIACAO' ? 'amber.400' : 'fg.muted',
                    }}
                  >
                    <Icon icon="lucide:history" width={20} height={20} />
                  </Flex>
                  <Box>
                    <Text display="block" fontWeight="bold" fontSize="sm" color="fg.primary">
                      Pausar para Reavaliação
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      Atendimento fica pendente aguardando exames ou reavaliação.
                    </Text>
                  </Box>
                </Flex>
              </chakra.label>

              <chakra.label
                display="flex"
                alignItems="center"
                p={4}
                borderWidth="1px"
                rounded="2xl"
                cursor="pointer"
                transition="all 0.2s"
                bg={desfecho === 'INTERNACAO' ? 'rose.50' : 'bg.surface'}
                borderColor={desfecho === 'INTERNACAO' ? 'rose.500' : 'border.subtle'}
                _hover={{ borderColor: desfecho === 'INTERNACAO' ? 'rose.500' : 'rose.300' }}
                _dark={{
                  bg: desfecho === 'INTERNACAO' ? 'rose.900/20' : 'bg.surface',
                }}
              >
                <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={desfecho === 'INTERNACAO' ? String("INTERNACAO") : ''} onValueChange={() => setDesfecho("INTERNACAO" as DesfechoAtendimento)}><RadioGroup.Item value={String("INTERNACAO")} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                <Flex ml={3.5} align="center">
                  <Flex
                    w={10}
                    h={10}
                    rounded="xl"
                    mr={3.5}
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={desfecho === 'INTERNACAO' ? 'rose.100' : 'bg.subtle'}
                    color={desfecho === 'INTERNACAO' ? 'rose.600' : 'fg.muted'}
                    _dark={{
                      bg: desfecho === 'INTERNACAO' ? 'rose.900/50' : 'bg.subtle',
                      color: desfecho === 'INTERNACAO' ? 'rose.400' : 'fg.muted',
                    }}
                  >
                    <Icon icon="lucide:activity" width={20} height={20} />
                  </Flex>
                  <Box>
                    <Text display="block" fontWeight="bold" fontSize="sm" color="fg.primary">
                      Solicitar Internação
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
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
                py={2.5}
                h="auto"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                _hover={{ bg: 'bg.muted' }}
              >
                Voltar e Editar
              </Button>
              <Button
                type="button"
                onClick={finalizarAtendimento}
                disabled={!desfecho || salvando}
                px={5}
                py={2.5}
                h="auto"
                color="white"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                gap={2}
                colorPalette={
                  desfecho === 'REAVALIACAO'
                    ? 'amber'
                    : desfecho === 'INTERNACAO'
                      ? 'rose'
                      : 'blue'
                }
                bg={
                  desfecho === 'REAVALIACAO'
                    ? 'amber.500'
                    : desfecho === 'INTERNACAO'
                      ? 'rose.600'
                      : 'blue.600'
                }
                _hover={{
                  bg:
                    desfecho === 'REAVALIACAO'
                      ? 'amber.600'
                      : desfecho === 'INTERNACAO'
                        ? 'rose.700'
                        : 'blue.700',
                }}
              >
                {salvando ? (
                  <Spinner size="sm" color="white" />
                ) : (
                  <>
                    <Icon icon="lucide:check" width={16} height={16} />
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
          backdropFilter="blur(4px)"
        >
          <Flex
            bg="bg.surface"
            w="full"
            maxW={{ sm: 'md' }}
            h="full"
            shadow="2xl"
            direction="column"
            borderLeftWidth="1px"
            borderColor="border.subtle"
          >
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
              <Flex align="center" gap={3}>
                <Flex
                  w={10}
                  h={10}
                  rounded="xl"
                  bg="blue.100"
                  color="blue.600"
                  _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon icon="lucide:history" width={20} height={20} />
                </Flex>
                <Box>
                  <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    Histórico Clínico
                  </Heading>
                  <Text fontSize="xs" color="fg.muted" mt={0.5} truncate maxW="220px">
                    {atendimento?.paciente?.nome}
                  </Text>
                </Box>
              </Flex>
              <IconButton
                type="button"
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                w={8}
                h={8}
                minW={8}
                rounded="lg"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                onClick={() => setIsHistoricoOpen(false)}
              >
                <Icon icon="lucide:x" width={20} height={20} />
              </IconButton>
            </Flex>

            <Box p={5} overflowY="auto" flex={1} bg="bg.canvas">
              {loadingHistorico ? (
                <Flex direction="column" align="center" justify="center" h={40} color="fg.muted">
                  <Spinner size="md" color="blue.600" mb={2.5} />
                  <Text fontSize="xs" fontWeight="medium">Buscando registros...</Text>
                </Flex>
              ) : erroHistorico ? (
                <Stack role="alert" gap={2} fontSize="sm" color="red.600" _dark={{ color: 'red.400' }}>
                  <Text>{erroHistorico}</Text>
                  <chakra.button
                    type="button"
                    fontWeight="semibold"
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
                    w={14}
                    h={14}
                    bg="bg.subtle"
                    rounded="2xl"
                    align="center"
                    justify="center"
                    mx="auto"
                    mb={3}
                    color="fg.muted"
                  >
                    <Icon icon="lucide:file-text" width={28} height={28} />
                  </Flex>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Nenhum registro anterior.
                  </Text>
                </Box>
              ) : (
                <Stack gap={3}>
                  {historico.map((histAtend) => (
                    <Box
                      key={histAtend.id}
                      bg="bg.surface"
                      rounded="2xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      shadow="2xs"
                      overflow="hidden"
                      transition="all 0.2s"
                    >
                      <chakra.button
                        type="button"
                        aria-expanded={expandedHistId === histAtend.id}
                        onClick={() => setExpandedHistId(expandedHistId === histAtend.id ? null : histAtend.id)}
                        w="full"
                        textAlign="left"
                        px={4}
                        py={3.5}
                        display="flex"
                        justifyContent="space-between"
                        alignItems="center"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle' }}
                        transition="background-color 0.2s"
                      >
                        <Flex align="center" gap={3}>
                          <Flex
                            w={8}
                            h={8}
                            rounded="lg"
                            align="center"
                            justify="center"
                            bg={expandedHistId === histAtend.id ? 'blue.100' : 'bg.subtle'}
                            color={expandedHistId === histAtend.id ? 'blue.600' : 'fg.muted'}
                            _dark={{
                              bg: expandedHistId === histAtend.id ? 'blue.900/40' : 'bg.subtle',
                              color: expandedHistId === histAtend.id ? 'blue.400' : 'fg.muted',
                            }}
                          >
                            {expandedHistId === histAtend.id ? (
                              <Icon icon="lucide:chevron-up" width={16} height={16} />
                            ) : (
                              <Icon icon="lucide:chevron-down" width={16} height={16} />
                            )}
                          </Flex>
                          <Box>
                            <Text display="block" fontSize="xs" fontWeight="bold" color="fg.primary">
                              {new Date(histAtend.criado_em).toLocaleDateString('pt-BR')}
                            </Text>
                            <Text fontSize="11px" fontWeight="medium" color="fg.muted" lineClamp={1} mt={0.5}>
                              Dr(a). {histAtend.profissional?.nome || 'N/I'}
                            </Text>
                          </Box>
                        </Flex>
                        <Badge
                          fontSize="11px"
                          fontWeight="semibold"
                          bg="bg.muted"
                          px={2.5}
                          py={1}
                          rounded="lg"
                          color="fg.secondary"
                          fontFamily="mono"
                        >
                          Ficha #{histAtend.num_ficha || histAtend.id}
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
          backdropFilter="blur(4px)"
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="md"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              align="center"
              gap={3}
            >
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg="blue.100"
                color="blue.600"
                _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="healthicons:clinical-a" width={20} height={20} />
              </Flex>
              <Box minW={0}>
                <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                  Detalhes do Exame
                </Heading>
                <Text fontSize="xs" color="blue.600" _dark={{ color: 'blue.400' }} fontWeight="semibold" truncate>
                  {exameTemp.nome}
                </Text>
              </Box>
            </Flex>
            <Box p={6}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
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
                rounded="xl"
                fontSize="sm"
                resize="none"
                minLength={10}
                maxLength={50}
                _focus={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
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
                py={2.5}
                h="auto"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                _hover={{ bg: 'bg.muted' }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarExame}
                px={5}
                py={2.5}
                h="auto"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                gap={2}
              >
                <Icon icon="lucide:check" width={16} height={16} /> Confirmar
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
          backdropFilter="blur(4px)"
        >
          <Flex
            direction="column"
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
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
              bg="bg.subtle"
              align="center"
              gap={3}
              flexShrink={0}
            >
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg="blue.100"
                color="blue.600"
                _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:pill" width={20} height={20} />
              </Flex>
              <Box minW={0}>
                <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                  {medicamentoTemp._editUid ? 'Editar Medicamento' : 'Prescrever Medicamento'}
                </Heading>
                <Text fontSize="xs" color="blue.600" _dark={{ color: 'blue.400' }} fontWeight="semibold" truncate>
                  {medicamentoTemp.nome}
                </Text>
              </Box>
            </Flex>

            <Box overflowY="auto" flex={1}>
              <Stack p={6} gap={4}>
              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Dosagem <Text as="span" color="rose.500">*</Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:hash" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={medicamentoTemp.dosagem}
                      onChange={e => setMedicamentoTemp({ ...medicamentoTemp, dosagem: e.target.value })}
                      placeholder="Ex: 1, 500"
                      minLength={1}
                      maxLength={10}
                      w="full"
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      h="auto"
                      fontSize="sm"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                      }}
                    />
                  </Box>
                </Box>
                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Tipo <Text as="span" color="rose.500">*</Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:Pipette" width={16} height={16} />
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
                            <Select.Trigger aria-required="true" pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder='Selecione...' truncate />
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
              </SimpleGrid>

              <Box>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Via de Administração <Text as="span" color="rose.500">*</Text>
                </chakra.label>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="lucide:syringe" width={16} height={16} />
                  </Box>
                  {(() => {
                    const _col2 = createListCollection({ items: [...(medicamentoTemp.viasDisponiveis && medicamentoTemp.viasDisponiveis.length > 0 ? medicamentoTemp.viasDisponiveis.map((v: any) => ({ value: String(v.via_administracao.nome), label: String(v.via_administracao.nome) })) : listaViasAdministracao.map((via) => ({ value: String(via.nome), label: String(via.nome) })))] });
                    return (
                      <Select.Root collection={_col2} value={String((medicamentoTemp.via) ?? '') !== '' ? [String(medicamentoTemp.via)] : []} onValueChange={(details) => setMedicamentoTemp({ ...medicamentoTemp, via: (details.value[0] ?? '') })} size="md" width="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                            <Select.ValueText placeholder='Selecione...' truncate />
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

              {/* Frequência de Administração (padrão MedicacaoFormModal) */}
              <Box p={4} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Stack gap={3.5}>
                  <Flex
                    flexWrap="wrap"
                    align="center"
                    justify="space-between"
                    gap={2}
                    pb={2}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Flex align="center" gap={2}>
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'blue.100', _dark: 'blue.950' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <Icon icon="lucide:clock" width={15} height={15} />
                      </Flex>
                      <Box>
                        <Heading as="h4" fontSize="xs" fontWeight="bold" color="fg.primary">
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
                            colorPalette={ativo ? 'blue' : 'slate'}
                            onClick={() =>
                              setMedicamentoTemp({
                                ...medicamentoTemp,
                                frequencia_tipo: atalho.tipo,
                                frequencia_valor: atalho.valor,
                              })
                            }
                            px={2.5}
                            py={1}
                            rounded="lg"
                            fontSize="11px"
                            fontWeight="semibold"
                            bg={ativo ? undefined : 'bg.surface'}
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
                      rounded="xl"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'DE'
                          ? { base: 'blue.50', _dark: 'blue.950' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'DE'
                          ? { base: 'blue.300', _dark: 'blue.800' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={medicamentoTemp.frequencia_tipo === 'DE' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'DE' })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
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
                        rounded="lg"
                        fontSize="xs"
                        fontWeight="semibold"
                        textAlign="center"
                      />
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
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
                      rounded="xl"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'VEZES'
                          ? { base: 'blue.50', _dark: 'blue.950' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'VEZES'
                          ? { base: 'blue.300', _dark: 'blue.800' }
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
                        rounded="lg"
                        fontSize="xs"
                        fontWeight="semibold"
                        textAlign="center"
                      />
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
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
                      rounded="xl"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'AS'
                          ? { base: 'blue.50', _dark: 'blue.950' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'AS'
                          ? { base: 'blue.300', _dark: 'blue.800' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={medicamentoTemp.frequencia_tipo === 'AS' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({ ...medicamentoTemp, frequencia_tipo: 'AS' })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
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
                        rounded="lg"
                        fontSize="xs"
                        fontWeight="semibold"
                      />
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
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
                      rounded="xl"
                      borderWidth="1px"
                      cursor="pointer"
                      transition="all 0.15s"
                      bg={
                        medicamentoTemp.frequencia_tipo === 'CONTINUA'
                          ? { base: 'blue.50', _dark: 'blue.950' }
                          : 'bg.surface'
                      }
                      borderColor={
                        medicamentoTemp.frequencia_tipo === 'CONTINUA'
                          ? { base: 'blue.300', _dark: 'blue.800' }
                          : 'border.subtle'
                      }
                    >
                      <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={medicamentoTemp.frequencia_tipo === 'CONTINUA' ? String('on') : ''} onValueChange={() => setMedicamentoTemp({
                            ...medicamentoTemp,
                            frequencia_tipo: 'CONTINUA',
                            frequencia_valor: '',
                          })} name="freq_amb"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                      <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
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
                      rounded="xl"
                      borderWidth="1px"
                      cursor="pointer"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      bg={
                        (medicamentoTemp.frequencia_tipo || 'UNICA') === 'UNICA'
                          ? { base: 'blue.50', _dark: 'blue.950' }
                          : 'bg.surface'
                      }
                      borderColor={
                        (medicamentoTemp.frequencia_tipo || 'UNICA') === 'UNICA'
                          ? { base: 'blue.300', _dark: 'blue.800' }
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
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={medicamentoTemp.se_necessario ? 'amber.400' : 'border.subtle'}
                      bg={
                        medicamentoTemp.se_necessario
                          ? { base: 'amber.50', _dark: 'amber.950/30' }
                          : 'bg.surface'
                      }
                      cursor="pointer"
                      fontSize="xs"
                      fontWeight="semibold"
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
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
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
                  rounded="xl"
                  fontSize="sm"
                  resize="none"
                  _focus={{
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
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
                py={2.5}
                h="auto"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                _hover={{ bg: 'bg.muted' }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarMedicamento}
                disabled={!medicamentoTemp.dosagem}
                px={5}
                py={2.5}
                h="auto"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                gap={2}
              >
                <Icon icon="lucide:check" width={16} height={16} />{' '}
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
          backdropFilter="blur(4px)"
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="md"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              align="center"
              gap={3}
            >
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg="blue.100"
                color="blue.600"
                _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:activity" width={20} height={20} />
              </Flex>
              <Box minW={0}>
                <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                  Adicionar Procedimento
                </Heading>
                <Text fontSize="xs" color="blue.600" _dark={{ color: 'blue.400' }} fontWeight="semibold" truncate>
                  {procedimentoTemp.nome}
                </Text>
              </Box>
            </Flex>
            <Box p={6}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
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
                rounded="xl"
                fontSize="sm"
                resize="none"
                _focus={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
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
                py={2.5}
                h="auto"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                _hover={{ bg: 'bg.muted' }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarProcedimento}
                px={5}
                py={2.5}
                h="auto"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                gap={2}
              >
                <Icon icon="lucide:check" width={16} height={16} /> Confirmar
              </Button>
            </Flex>
          </Box>
        </Flex>
      )}

      {/* COMPONENTES EXTERNOS (AIH e Receita Fixa mantidos) */}
      {isAihModalOpen && <LaudoAihModal isOpen atendimento={atendimento} onClose={() => { setIsAihModalOpen(false); router.push(`/fila_atendimento`); }} />}
      {isReceitaOpen && <ReceituarioModal isOpen onClose={() => setIsReceitaOpen(false)} dados={dadosReceita} />}
      {isExamesOpen && <ExamesModal isOpen onClose={() => setIsExamesOpen(false)} dados={dadosExames} />}

    </ProtectedRoute>
  );
}
