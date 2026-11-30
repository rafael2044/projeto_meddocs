'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { PacienteFormModal } from '@/components/paciente/PacienteFormModal';
import { Pagination } from '@/components/Pagination';
import { VendaPacoteModal } from '@/components/pacote/VendaPacoteModal';
import { PacotePacienteModal } from '@/components/pacote/PacotePacienteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { PacienteViewModal } from '@/components/paciente/PacienteViewModal';
import { PacienteHistoricoSaudeModal } from '@/components/paciente/PacienteHistoricoSaudeModal';
import { LaudoAihModal } from '@/components/atendimento/LaudoAihModal';
import { maskCPF, maskTelefone, maskCartaoSUS } from '@/utils/masks';
import { usePacientes } from './usePacientes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function PacientesPage() {
  const router = useRouter();
  const {
    pacientes,
    loading,
    erro,
    buscaInput,
    setBuscaInput,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    pacienteEditando,
    setPacienteEditando,
    pacienteParaExcluir,
    setPacienteParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    isVendaPacoteModal,
    setIsVendaPacoteModal,
    isPacotePacienteModalOpen,
    setIsPacotePacienteModalOpen,
    pacienteVisualizando,
    isViewModalOpen,
    setIsViewModalOpen,
    handleBusca,
    confirmarExclusao,
    handleVisualizarPaciente,
    handleEditarPaciente,
    carregarPacientes,
  } = usePacientes();

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [pacienteHistorico, setPacienteHistorico] = useState<any | null>(null);
  const [pacienteSolicitarInternacao, setPacienteSolicitarInternacao] = useState<any | null>(null);

  const formatarData = (dataStr: string) => {
    if (!dataStr) return '-';
    const [ano, mes, dia] = dataStr.split('T')[0].split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const calcularIdade = (dataStr?: string) => {
    if (!dataStr) return null;
    const [ano, mes, dia] = dataStr.split('T')[0].split('-').map(Number);
    if (!ano || !mes || !dia) return null;
    const hoje = new Date();
    let idade = hoje.getFullYear() - ano;
    const m = hoje.getMonth() + 1 - mes;
    if (m < 0 || (m === 0 && hoje.getDate() < dia)) {
      idade--;
    }
    return idade >= 0 ? `${idade} anos` : null;
  };

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const copiarCPF = (id: number, cpf: string) => {
    if (!cpf) return;
    navigator.clipboard.writeText(maskCPF(cpf));
    setCopiedId(id);
    toast.success('CPF copiado para a área de transferência');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarPacientes('', 1);
  };

  return (
    <ProtectedRoute permission="paciente:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* TOP HEADER & ACTION BAR CARD */}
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
            direction={{ base: 'column', lg: 'row' }}
            align={{ base: 'stretch', lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* TÍTULO E INDICADOR */}
            <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:users-round" width={24} height={24} />
              </Flex>
              <Box>
                <Flex wrap="wrap" align="center" gap={2.5}>
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Pacientes
                  </Heading>
                  {!loading && (
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      textTransform="none"
                    >
                      <Box
                        w={1.5}
                        h={1.5}
                        rounded="full"
                        bg={{ base: 'blue.600', _dark: 'blue.400' }}
                      />
                      {totalRegistros} {totalRegistros === 1 ? 'cadastro' : 'cadastros'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerencie prontuários, dados cadastrais e pacotes de atendimento dos pacientes
                </Text>
              </Box>
            </Flex>

            {/* BOTÕES DE AÇÃO */}
            <Flex wrap="wrap" align="center" gap={2.5}>
              <Can permission="pacote_paciente:criar">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsVendaPacoteModal(true)}
                  px={3.5}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.35)' }}
                  color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' }}
                  _hover={{
                    bg: { base: 'emerald.100', _dark: 'rgba(2, 44, 34, 0.55)' },
                  }}
                >
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                    <Icon icon="lucide:badge-dollar-sign" width={16} height={16} />
                  </Box>
                  Vender Pacote
                </Button>
              </Can>

              <Can permission="pacote_paciente:ler">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsPacotePacienteModalOpen(true)}
                  px={3.5}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.7)' }}
                  color="fg.primary"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  _hover={{
                    bg: { base: 'slate.100', _dark: 'slate.800' },
                  }}
                >
                  <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                    <Icon icon="lucide:layers" width={16} height={16} />
                  </Box>
                  Pacotes Ativos
                </Button>
              </Can>

              <Can permission="paciente:criar">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setPacienteEditando(null);
                    setIsModalOpen(true);
                  }}
                  px={4}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg="blue.600"
                  color="white"
                  shadow="md"
                  _hover={{ bg: 'blue.700' }}
                  ml={{ base: 'auto', sm: 0 }}
                >
                  <Icon icon="lucide:user-plus" width={16} height={16} />
                  Novo Paciente
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* BARRA DE BUSCA E ATUALIZAÇÃO */}
          <Flex
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap={3}
          >
            <chakra.form
              onSubmit={handleBusca}
              display="flex"
              alignItems="center"
              gap={2}
              flex={1}
              maxW="xl"
            >
              <Box position="relative" flex={1}>
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="inline-flex"
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Pesquisar por nome, CPF ou número de prontuário..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  pl={10}
                  pr={9}
                  py={2}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
                  fontSize="sm"
                  color="fg.primary"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                  }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    title="Limpar busca"
                    variant="ghost"
                    size="xs"
                    onClick={limparBusca}
                    position="absolute"
                    right={1.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    _hover={{ color: 'fg.primary' }}
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                  </IconButton>
                )}
              </Box>
              <Button
                type="submit"
                size="sm"
                px={4}
                py={2}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'slate.900', _dark: 'slate.800' }}
                color="white"
                _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                flexShrink={0}
              >
                Buscar
              </Button>
            </chakra.form>

            <Flex
              align="center"
              justify={{ base: 'space-between', sm: 'flex-end' }}
              gap={2}
              fontSize="xs"
              color="fg.muted"
            >
              <HStack gap={1.5} display={{ base: 'none', md: 'inline-flex' }}>
                <Box color="emerald.500" display="inline-flex">
                  <Icon icon="lucide:shield-check" width={14} height={14} />
                </Box>
                <Text>Dados protegidos por LGPD</Text>
              </HStack>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => carregarPacientes(buscaInput, paginaAtual)}
                disabled={loading}
                title="Atualizar lista"
                px={3}
                py={1.5}
                h="auto"
                rounded="xl"
                borderColor="border.subtle"
                color="fg.secondary"
                fontSize="xs"
                fontWeight="medium"
                _hover={{ bg: 'bg.subtle' }}
              >
                <Box
                  display="inline-flex"
                  color={loading ? 'blue.600' : undefined}
                  animation={loading ? 'spin 1s linear infinite' : undefined}
                >
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
                <Text as="span">Atualizar</Text>
              </Button>
            </Flex>
          </Flex>
        </Box>

        {/* CARD PRINCIPAL DA TABELA */}
        <Flex
          flex={1}
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex={1} overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={6} />
              </Box>
            ) : erro ? (
              <VStack h="full" align="center" justify="center" p={8} textAlign="center" gap={0}>
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                  align="center"
                  justify="center"
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Erro ao carregar pacientes
                </Text>
                <Text fontSize="xs" color={{ base: 'red.600', _dark: 'red.400' }} mt={1} maxW="md">
                  {erro}
                </Text>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => carregarPacientes(buscaInput, paginaAtual)}
                  mt={4}
                  px={4}
                  py={2}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'slate.900', _dark: 'slate.800' }}
                  color="white"
                  _hover={{ opacity: 0.9 }}
                >
                  Tentar novamente
                </Button>
              </VStack>
            ) : pacientes.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum paciente encontrado"
                  description={
                    buscaInput
                      ? `Não encontramos resultados para "${buscaInput}". Tente outro termo ou limpe o filtro.`
                      : 'Ainda não existem pacientes cadastrados no sistema.'
                  }
                  icon={<Icon icon="lucide:users" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                  zIndex={10}
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={36}>
                      Prontuário
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={44}>
                      CPF
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={44}>
                      Nascimento / Idade
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={44}>
                      Contato
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32} textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {pacientes.map((paciente) => {
                    const idade = calcularIdade(paciente.data_nascimento);
                    return (
                      <Table.Row
                        key={paciente.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        _hover={{
                          bg: { base: 'rgba(239, 246, 255, 0.45)', _dark: 'rgba(30, 41, 59, 0.5)' },
                        }}
                        transition="background 0.15s"
                      >
                        {/* PACIENTE (AVATAR + NOME + CNS/ID) */}
                        <Table.Cell px={5} py={3.5}>
                          <HStack gap={3.5}>
                            <Flex
                              w={10}
                              h={10}
                              rounded="xl"
                              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              align="center"
                              justify="center"
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {obterIniciais(paciente.nome)}
                            </Flex>
                            <Box minW={0}>
                              <HStack gap={2} align="center" flexWrap="wrap">
                                <Text fontWeight="semibold" color="fg.primary" truncate>
                                  {paciente.nome}
                                </Text>
                                {paciente.esta_internado && (
                                  <Badge
                                    display="inline-flex"
                                    alignItems="center"
                                    gap={1}
                                    px={2}
                                    py={0.5}
                                    rounded="full"
                                    fontSize="2xs"
                                    fontWeight="semibold"
                                    bg={{ base: 'indigo.50', _dark: 'indigo.950/60' }}
                                    color={{ base: 'indigo.700', _dark: 'indigo.300' }}
                                    borderWidth="1px"
                                    borderColor={{ base: 'indigo.200', _dark: 'indigo.800' }}
                                    textTransform="none"
                                    title={
                                      [
                                        'Paciente internado (atendimento apenas via Internações e Evoluções)',
                                        paciente.internacao_ativa?.setor,
                                        paciente.internacao_ativa?.leito
                                          ? `Leito ${paciente.internacao_ativa.leito}`
                                          : null,
                                      ]
                                        .filter(Boolean)
                                        .join(' • ')
                                    }
                                  >
                                    <Icon icon="lucide:bed-double" width={12} height={12} />
                                    Internado
                                  </Badge>
                                )}
                              </HStack>
                              <HStack gap={2} mt={0.5} fontSize="xs" color="fg.muted" flexWrap="wrap">
                                <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                                  ID #{paciente.id}
                                </Text>
                                {paciente.esta_internado && (paciente.internacao_ativa?.setor || paciente.internacao_ativa?.leito) && (
                                  <>
                                    <Text color="border.strong">•</Text>
                                    <Text fontSize="2xs" fontWeight="semibold" color={{ base: 'indigo.600', _dark: 'indigo.400' }}>
                                      {[
                                        paciente.internacao_ativa?.setor,
                                        paciente.internacao_ativa?.leito
                                          ? `Leito ${paciente.internacao_ativa.leito}`
                                          : null,
                                      ]
                                        .filter(Boolean)
                                        .join(' • ')}
                                    </Text>
                                  </>
                                )}
                                {paciente.cartao_sus && (
                                  <>
                                    <Text color="border.strong">•</Text>
                                    <HStack gap={1} fontSize="2xs" fontWeight="medium" color="fg.muted">
                                      <Box color="blue.500" display="inline-flex">
                                        <Icon icon="lucide:credit-card" width={12} height={12} />
                                      </Box>
                                      <Text as="span">SUS: {maskCartaoSUS(paciente.cartao_sus)}</Text>
                                    </HStack>
                                  </>
                                )}
                              </HStack>
                            </Box>
                          </HStack>
                        </Table.Cell>

                        {/* PRONTUÁRIO */}
                        <Table.Cell px={5} py={3.5}>
                          {paciente.numero_prontuario ? (
                            <HStack
                              display="inline-flex"
                              gap={1.5}
                              px={2.5}
                              py={1}
                              rounded="lg"
                              fontSize="xs"
                              fontWeight="semibold"
                              fontFamily="mono"
                              bg="bg.subtle"
                              color="fg.secondary"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                                <Icon icon="lucide:file-text" width={14} height={14} />
                              </Box>
                              <Text as="span">{paciente.numero_prontuario}</Text>
                            </HStack>
                          ) : (
                            <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                              Não gerado
                            </Text>
                          )}
                        </Table.Cell>

                        {/* CPF */}
                        <Table.Cell px={5} py={3.5}>
                          <HStack
                            display="inline-flex"
                            gap={1.5}
                            fontFamily="mono"
                            fontSize="xs"
                            fontWeight="medium"
                            color="fg.secondary"
                            bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.4)' }}
                            px={2.5}
                            py={1}
                            rounded="lg"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <Text as="span">{maskCPF(paciente.cpf)}</Text>
                            <chakra.button
                              type="button"
                              onClick={() => copiarCPF(paciente.id, paciente.cpf)}
                              title="Copiar CPF"
                              display="inline-flex"
                              alignItems="center"
                              p={0.5}
                              color={copiedId === paciente.id ? 'emerald.500' : 'fg.muted'}
                              _hover={{ color: { base: 'blue.600', _dark: 'blue.400' } }}
                              cursor="pointer"
                            >
                              <Icon
                                icon={copiedId === paciente.id ? 'lucide:check' : 'lucide:copy'}
                                width={14}
                                height={14}
                              />
                            </chakra.button>
                          </HStack>
                        </Table.Cell>

                        {/* NASCIMENTO / IDADE */}
                        <Table.Cell px={5} py={3.5}>
                          <HStack gap={2}>
                            <Text color="fg.secondary" fontWeight="medium" fontSize="xs">
                              {formatarData(paciente.data_nascimento)}
                            </Text>
                            {idade && (
                              <Badge
                                px={2}
                                py={0.5}
                                rounded="md"
                                fontSize="2xs"
                                fontWeight="semibold"
                                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                color={{ base: 'blue.600', _dark: 'blue.400' }}
                                textTransform="none"
                              >
                                {idade}
                              </Badge>
                            )}
                          </HStack>
                        </Table.Cell>

                        {/* TELEFONE */}
                        <Table.Cell px={5} py={3.5}>
                          {paciente.telefone ? (
                            <HStack display="inline-flex" gap={1.5} fontSize="xs" fontWeight="medium" color="fg.secondary">
                              <Flex
                                w={6}
                                h={6}
                                rounded="lg"
                                bg={{ base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.5)' }}
                                color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                                align="center"
                                justify="center"
                                flexShrink={0}
                              >
                                <Icon icon="lucide:phone" width={14} height={14} />
                              </Flex>
                              <Text as="span">{maskTelefone(paciente.telefone)}</Text>
                            </HStack>
                          ) : (
                            <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                              Sem telefone
                            </Text>
                          )}
                        </Table.Cell>

                        {/* AÇÕES */}
                        <Table.Cell px={5} py={3.5} textAlign="right">
                          <HStack
                            display="inline-flex"
                            justify="flex-end"
                            gap={1}
                            bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
                            p={1}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <Can permissions={['atendimento:atualizar', 'atendimento:criar', 'internacao:criar', 'prescricao:criar', 'evolucao:criar']}>
                              <IconButton
                                type="button"
                                aria-label={paciente.esta_internado ? 'Paciente já internado' : 'Solicitar Internação'}
                                title={
                                  paciente.esta_internado
                                    ? 'Paciente já se encontra internado'
                                    : 'Solicitar Internação'
                                }
                                disabled={Boolean(paciente.esta_internado)}
                                variant="ghost"
                                size="xs"
                                onClick={() => setPacienteSolicitarInternacao(paciente)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'indigo.600', _dark: 'indigo.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:hospital" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="paciente:ler">
                              <IconButton
                                type="button"
                                aria-label="Histórico de Saúde"
                                title="Histórico de Saúde"
                                variant="ghost"
                                size="xs"
                                onClick={() => setPacienteHistorico(paciente)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'rose.600', _dark: 'rose.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:heart-pulse" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="paciente:ler">
                              <IconButton
                                type="button"
                                aria-label="Ver Prontuário"
                                title="Ver Prontuário"
                                variant="ghost"
                                size="xs"
                                onClick={() => router.push(`/pacientes/${paciente.id}/prontuario`)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:folder-heart" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="paciente:ler">
                              <IconButton
                                type="button"
                                aria-label="Visualizar Ficha Cadastral"
                                title="Visualizar Ficha Cadastral"
                                variant="ghost"
                                size="xs"
                                onClick={() => handleVisualizarPaciente(paciente.id)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'emerald.600', _dark: 'emerald.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:eye" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="paciente:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar Cadastro"
                                title="Editar Cadastro"
                                variant="ghost"
                                size="xs"
                                onClick={() => handleEditarPaciente(paciente.id)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="paciente:excluir">
                              <IconButton
                                type="button"
                                aria-label="Excluir Paciente"
                                title="Excluir Paciente"
                                variant="ghost"
                                size="xs"
                                onClick={() => setPacienteParaExcluir(paciente)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'red.600', _dark: 'red.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              </IconButton>
                            </Can>
                          </HStack>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && pacientes.length > 0 && (
            <Box
              px={5}
              py={3.5}
              bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
            >
              <Pagination
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                totalRegistros={totalRegistros}
                onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      {/* --- MODAIS --- */}
      <PacienteFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPacienteEditando(null);
        }}
        onSuccess={() => carregarPacientes(buscaInput, paginaAtual)}
        pacienteParaEditar={pacienteEditando}
      />
      <VendaPacoteModal
        isOpen={isVendaPacoteModal}
        onClose={() => setIsVendaPacoteModal(false)}
        onSuccess={() => {}}
      />
      <PacotePacienteModal
        isOpen={isPacotePacienteModalOpen}
        onClose={() => setIsPacotePacienteModalOpen(false)}
      />
      <ConfirmDeleteModal
        isOpen={!!pacienteParaExcluir}
        title="Excluir Paciente?"
        itemName={pacienteParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setPacienteParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
      <PacienteViewModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        paciente={pacienteVisualizando}
      />
      <PacienteHistoricoSaudeModal
        isOpen={!!pacienteHistorico}
        onClose={() => setPacienteHistorico(null)}
        paciente={pacienteHistorico}
      />
      <LaudoAihModal
        isOpen={!!pacienteSolicitarInternacao}
        onClose={() => setPacienteSolicitarInternacao(null)}
        paciente={pacienteSolicitarInternacao}
      />
    </ProtectedRoute>
  );
}
