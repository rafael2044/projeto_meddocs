'use client';

import { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ProfissionalFormModal } from '@/components/profissional/ProfissionalFormModal';
import { EspecialidadeFormModal } from '@/components/especialidade/EspecialidadeFormModal';
import { ConselhoFormModal } from '@/components/conselho/ConselhoFormModal';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { maskCPF, maskTelefone } from '@/utils/masks';
import { useProfissionais } from './useProfissionais';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function ProfissionalPage() {
  const {
    profissionais,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    isEspecialidadeModalOpen,
    setIsEspecialidadeModalOpen,
    isConselhoModalOpen,
    setIsConselhoModalOpen,
    profissionalEditando,
    setProfissionalEditando,
    profissionalParaExcluir,
    setProfissionalParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    tipoProfissional,
    setTipoProfissional,
    nivelProfissional,
    setNivelProfissional,
    handleBusca,
    confirmarExclusao,
    carregarProfissionais,
  } = useProfissionais();

  const [selecionadoId, setSelecionadoId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const tipoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os tipos' },
          { value: 'MEDICO', label: 'Médico' },
          { value: 'NAO_MEDICO', label: 'Não Médico' },
        ],
      }),
    [],
  );

  const nivelCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os níveis' },
          { value: 'SUPERIOR', label: 'Nível Superior' },
          { value: 'TECNICO', label: 'Nível Técnico' },
        ],
      }),
    [],
  );

  const metricas = useMemo(() => {
    const medicos = profissionais.filter((p) => p.tipo_de_profissional === 'MEDICO').length;
    const naoMedicos = profissionais.filter((p) => p.tipo_de_profissional !== 'MEDICO').length;
    const superior = profissionais.filter((p) => p.nivel_profissional === 'SUPERIOR').length;
    return { medicos, naoMedicos, superior };
  }, [profissionais]);

  const profissionalSelecionado = useMemo(
    () => profissionais.find((p) => p.id === selecionadoId) ?? null,
    [profissionais, selecionadoId],
  );

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'PR';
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
    carregarProfissionais('', 1);
  };

  const aplicarFiltroKpi = (tipo: string, nivel: string) => {
    setTipoProfissional(tipo);
    setNivelProfissional(nivel);
    setPaginaAtual(1);
  };

  const renderPainelDetalhes = (p: (typeof profissionais)[number]) => (
    <Flex
      direction="column"
      h="full"
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      rounded="xl"
      overflow="hidden"
    >
      <Flex
        px={5}
        py={4}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        align="center"
        justify="space-between"
        gap={3}
      >
        <HStack gap={3} minW={0}>
          <Flex
            w={10}
            h={10}
            rounded="lg"
            bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            align="center"
            justify="center"
            fontWeight="bold"
            fontSize="sm"
            flexShrink={0}
          >
            {obterIniciais(p.nome)}
          </Flex>
          <Box minW={0}>
            <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
              {p.nome}
            </Heading>
            <Text fontSize="xs" color="fg.muted">
              {p.tipo_de_profissional === 'MEDICO' ? 'Médico' : 'Não Médico'}
              {p.nivel_profissional
                ? ` • ${p.nivel_profissional === 'SUPERIOR' ? 'Superior' : 'Técnico'}`
                : ''}
            </Text>
          </Box>
        </HStack>
        <IconButton
          type="button"
          aria-label="Fechar detalhes"
          variant="ghost"
          size="xs"
          onClick={() => setSelecionadoId(null)}
          color="fg.muted"
        >
          <Icon icon="lucide:x" width={16} height={16} />
        </IconButton>
      </Flex>

      <Box flex={1} overflowY="auto" p={5}>
        <Stack gap={3}>
          <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="xs" color="fg.muted" mb={0.5}>
              Registro no conselho
            </Text>
            <HStack gap={2}>
              {p.conselho?.sigla && (
                <Badge
                  px={1.5}
                  py={0.5}
                  rounded="sm"
                  fontSize="xs"
                  bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.18)' }}
                  color={{ base: 'brand.700', _dark: 'brand.300' }}
                >
                  {p.conselho.sigla}
                </Badge>
              )}
              <Text fontFamily="mono" fontSize="sm" fontWeight="semibold" color="fg.primary">
                {p.registro_conselho}
              </Text>
            </HStack>
          </Box>

          <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="xs" color="fg.muted" mb={0.5}>
              CPF
            </Text>
            <Flex align="center" justify="space-between" gap={2}>
              <Text fontFamily="mono" fontSize="sm" fontWeight="medium" color="fg.primary">
                {maskCPF(p.cpf)}
              </Text>
              <IconButton
                type="button"
                aria-label="Copiar CPF"
                variant="ghost"
                size="2xs"
                onClick={() => copiarCPF(p.id, p.cpf)}
                color={copiedId === p.id ? 'emerald.500' : 'fg.muted'}
              >
                <Icon
                  icon={copiedId === p.id ? 'lucide:check' : 'lucide:copy'}
                  width={14}
                  height={14}
                />
              </IconButton>
            </Flex>
          </Box>

          <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="xs" color="fg.muted" mb={0.5}>
              Telefone
            </Text>
            <Text fontSize="sm" fontWeight="medium" color="fg.primary">
              {p.telefone ? maskTelefone(p.telefone) : 'Não informado'}
            </Text>
          </Box>

          <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="xs" color="fg.muted" mb={1.5}>
              Especialidades
            </Text>
            {p.especialidades && p.especialidades.length > 0 ? (
              <Flex wrap="wrap" gap={1.5}>
                {p.especialidades.map((esp) => (
                  <Badge
                    key={esp.id}
                    px={2}
                    py={0.5}
                    rounded="md"
                    fontSize="xs"
                    bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                    color={{ base: 'brand.700', _dark: 'brand.300' }}
                    textTransform="none"
                  >
                    {esp.nome}
                  </Badge>
                ))}
              </Flex>
            ) : (
              <Text fontSize="xs" color="fg.muted">
                Sem especialidade vinculada
              </Text>
            )}
          </Box>

          <Stack gap={2} pt={2} borderTopWidth="1px" borderColor="border.subtle">
            <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Cadastro
            </Text>
            <Can permission="profissional:atualizar">
              <Button
                type="button"
                size="sm"
                w="full"
                h="38px"
                rounded="xl"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                justifyContent="flex-start"
                px={3.5}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => {
                  setProfissionalEditando(p);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:pencil" width={15} height={15} />
                Editar Profissional
              </Button>
            </Can>
            <Can permission="profissional:excluir">
              <Button
                type="button"
                size="sm"
                w="full"
                h="36px"
                rounded="xl"
                variant="ghost"
                justifyContent="flex-start"
                px={3}
                fontSize="xs"
                color={{ base: 'rose.600', _dark: 'rose.400' }}
                cursor="pointer"
                _hover={{ bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                onClick={() => setProfissionalParaExcluir(p)}
              >
                <Icon icon="lucide:trash-2" width={15} height={15} />
                Excluir Profissional
              </Button>
            </Can>
          </Stack>
        </Stack>
      </Box>
    </Flex>
  );

  return (
    <ProtectedRoute permission="profissional:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'flex-start', lg: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3} align="center">
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="healthicons:doctor-outline-24px" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                Profissionais
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Equipe clínica, registros em conselhos e especialidades
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="especialidade:pagina">
              <Button
                type="button"
                variant="outline"
                size="sm"
                h="38px"
                px={3.5}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={() => setIsEspecialidadeModalOpen(true)}
              >
                <Icon icon="lucide:award" width={15} height={15} />
                Especialidades
              </Button>
            </Can>

            <Can permission="conselho:pagina">
              <Button
                type="button"
                size="sm"
                variant="subtle"
                colorPalette="emerald"
                h="38px"
                px={3.5}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setIsConselhoModalOpen(true)}
              >
                <Icon icon="lucide:landmark" width={15} height={15} />
                Conselhos
              </Button>
            </Can>

            <Can permissions={['profissional:criar', 'profissional:atualizar']} matchAll={true}>
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                h="38px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => {
                  setProfissionalEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:user-plus" width={15} height={15} />
                Novo Profissional
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* KPIs Clicáveis */}
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3} flexShrink={0}>
          {[
            {
              label: 'Total cadastrados',
              value: totalRegistros,
              icon: 'lucide:users',
              accent: 'brand.600',
              ativo: !tipoProfissional && !nivelProfissional,
              onClick: () => aplicarFiltroKpi('', ''),
            },
            {
              label: 'Médicos (página)',
              value: metricas.medicos,
              icon: 'lucide:stethoscope',
              accent: 'emerald.600',
              ativo: tipoProfissional === 'MEDICO' && !nivelProfissional,
              onClick: () => aplicarFiltroKpi('MEDICO', ''),
            },
            {
              label: 'Não Médicos (página)',
              value: metricas.naoMedicos,
              icon: 'lucide:heart-handshake',
              accent: 'purple.600',
              ativo: tipoProfissional === 'NAO_MEDICO' && !nivelProfissional,
              onClick: () => aplicarFiltroKpi('NAO_MEDICO', ''),
            },
            {
              label: 'Nível Superior (página)',
              value: metricas.superior,
              icon: 'lucide:graduation-cap',
              accent: 'amber.600',
              ativo: nivelProfissional === 'SUPERIOR' && !tipoProfissional,
              onClick: () => aplicarFiltroKpi('', 'SUPERIOR'),
            },
          ].map((kpi) => (
            <chakra.button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              textAlign="left"
              p={3.5}
              rounded="xl"
              bg="bg.surface"
              borderWidth="1px"
              borderColor={kpi.ativo ? 'brand.500' : 'border.subtle'}
              boxShadow={kpi.ativo ? '0 0 0 1px var(--chakra-colors-brand-500)' : 'none'}
              transition="all 0.15s"
              cursor="pointer"
              _hover={{ borderColor: kpi.ativo ? 'brand.500' : 'border.strong' }}
            >
              <HStack justify="space-between" mb={1}>
                <Text fontSize="xs" fontWeight="medium" color="fg.muted" truncate>
                  {kpi.label}
                </Text>
                <Box color={kpi.accent} display="inline-flex">
                  <Icon icon={kpi.icon} width={16} height={16} />
                </Box>
              </HStack>
              <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
                {kpi.value}
              </Text>
            </chakra.button>
          ))}
        </SimpleGrid>

        {/* Toolbar */}
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="xl"
          p={3}
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Flex direction={{ base: 'column', sm: 'row' }} gap={2} flex={1}>
            <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="md">
              <Box position="relative" flex={1}>
                <Box
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  pointerEvents="none"
                  display="inline-flex"
                >
                  <Icon icon="lucide:search" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por nome, CPF ou registro..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  h="38px"
                  pl={9}
                  pr={8}
                  rounded="lg"
                  bg="bg.subtle"
                  borderColor="border.input"
                  fontSize="sm"
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    variant="ghost"
                    size="2xs"
                    onClick={limparBusca}
                    position="absolute"
                    right={2}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                  </IconButton>
                )}
              </Box>
              <Button type="submit" size="sm" h="38px" px={4} rounded="xl" fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" cursor="pointer" flexShrink={0}>
                Buscar
              </Button>
            </chakra.form>

            <HStack gap={2}>
              <Box w={{ base: 'full', sm: '160px' }}>
                <Select.Root
                  collection={tipoCollection}
                  value={[String(tipoProfissional ?? '')]}
                  onValueChange={(details) => {
                    setTipoProfissional(details.value[0] ?? '');
                    setPaginaAtual(1);
                  }}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="38px" rounded="lg" borderColor="border.input" bg="bg.subtle" fontSize="xs" color="fg.secondary" cursor="pointer">
                      <Select.ValueText placeholder="Todos os tipos" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)">
                        {tipoCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>

              <Box w={{ base: 'full', sm: '160px' }}>
                <Select.Root
                  collection={nivelCollection}
                  value={[String(nivelProfissional ?? '')]}
                  onValueChange={(details) => {
                    setNivelProfissional(details.value[0] ?? '');
                    setPaginaAtual(1);
                  }}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="38px" rounded="lg" borderColor="border.input" bg="bg.subtle" fontSize="xs" color="fg.secondary" cursor="pointer">
                      <Select.ValueText placeholder="Todos os níveis" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)">
                        {nivelCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>
            </HStack>
          </Flex>

          <HStack justify="flex-end" gap={2}>
            {(tipoProfissional || nivelProfissional) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => aplicarFiltroKpi('', '')}
                fontSize="xs"
                color="fg.muted"
              >
                Limpar filtros
              </Button>
            )}
            <IconButton
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="xl"
              borderColor="border.subtle"
              color="fg.secondary"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              disabled={loading}
              cursor="pointer"
              onClick={() => carregarProfissionais(buscaInput, paginaAtual)}
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={15} height={15} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Tabela + Master-Detail */}
        <Flex flex={1} minH={0} gap={4}>
          <Flex
            flex={1}
            direction="column"
            minH={0}
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="xl"
            overflow="hidden"
          >
            <Box flex={1} overflowX="auto" overflowY="auto" w="full">
              {loading ? (
                <Box p={4}>
                  <TableSkeleton rows={8} cols={5} />
                </Box>
              ) : erro ? (
                <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    Erro ao carregar profissionais
                  </Text>
                  <Text fontSize="xs" color="red.500" mt={1}>
                    {erro}
                  </Text>
                  <Button
                    type="button"
                    size="sm"
                    mt={4}
                    onClick={() => carregarProfissionais(buscaInput, paginaAtual)}
                    bg="brand.600"
                    color="white"
                  >
                    Tentar novamente
                  </Button>
                </Flex>
              ) : profissionais.length === 0 ? (
                <Flex h="full" align="center" justify="center">
                  <EmptyState
                    title="Nenhum profissional encontrado"
                    description="Não há registros correspondentes aos filtros atuais."
                    icon={<Icon icon="lucide:stethoscope" width={28} height={28} />}
                  />
                </Flex>
              ) : (
                <Table.Root size="sm" w="full" whiteSpace="nowrap">
                  <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={5}>
                    <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Profissional
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Registro
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        CPF
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Especialidades
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                        Ações
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body fontSize="sm">
                    {profissionais.map((profissional) => {
                      const selecionado = selecionadoId === profissional.id;
                      return (
                        <Table.Row
                          key={profissional.id}
                          onClick={() => setSelecionadoId(selecionado ? null : profissional.id)}
                          cursor="pointer"
                          borderBottomWidth="1px"
                          borderColor="border.subtle"
                          bg={selecionado ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.12)' } : undefined}
                          _hover={{ bg: selecionado ? undefined : 'bg.subtle' }}
                        >
                          <Table.Cell px={4} py={3}>
                            <HStack gap={3}>
                              <Flex
                                w={9}
                                h={9}
                                rounded="lg"
                                bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                                color={{ base: 'brand.600', _dark: 'brand.400' }}
                                align="center"
                                justify="center"
                                fontWeight="bold"
                                fontSize="xs"
                                flexShrink={0}
                              >
                                {obterIniciais(profissional.nome)}
                              </Flex>
                              <Box minW={0}>
                                <Text fontWeight="semibold" color="fg.primary" truncate>
                                  {profissional.nome}
                                </Text>
                                <Text fontSize="xs" color="fg.muted">
                                  {profissional.tipo_de_profissional === 'MEDICO' ? 'Médico' : 'Não Médico'}
                                  {profissional.nivel_profissional
                                    ? ` • ${profissional.nivel_profissional === 'SUPERIOR' ? 'Superior' : 'Técnico'}`
                                    : ''}
                                </Text>
                              </Box>
                            </HStack>
                          </Table.Cell>

                          <Table.Cell px={4} py={3}>
                            <HStack gap={1.5}>
                              {profissional.conselho?.sigla && (
                                <Badge
                                  px={1.5}
                                  py={0.5}
                                  rounded="sm"
                                  fontSize="2xs"
                                  bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.18)' }}
                                  color={{ base: 'brand.700', _dark: 'brand.300' }}
                                >
                                  {profissional.conselho.sigla}
                                </Badge>
                              )}
                              <Text fontFamily="mono" fontSize="xs" fontWeight="medium" color="fg.primary">
                                {profissional.registro_conselho}
                              </Text>
                            </HStack>
                          </Table.Cell>

                          <Table.Cell px={4} py={3}>
                            <Text fontFamily="mono" fontSize="xs" color="fg.secondary">
                              {maskCPF(profissional.cpf)}
                            </Text>
                          </Table.Cell>

                          <Table.Cell px={4} py={3}>
                            {profissional.especialidades && profissional.especialidades.length > 0 ? (
                              <HStack gap={1} flexWrap="wrap" maxW="280px">
                                {profissional.especialidades.slice(0, 2).map((esp) => (
                                  <Badge
                                    key={esp.id}
                                    px={2}
                                    py={0.5}
                                    rounded="md"
                                    fontSize="xs"
                                    bg="bg.subtle"
                                    color="fg.secondary"
                                    borderWidth="1px"
                                    borderColor="border.subtle"
                                    textTransform="none"
                                  >
                                    {esp.nome}
                                  </Badge>
                                ))}
                                {profissional.especialidades.length > 2 && (
                                  <Badge px={1.5} py={0.5} rounded="md" fontSize="xs" bg="bg.subtle" color="fg.muted">
                                    +{profissional.especialidades.length - 2}
                                  </Badge>
                                )}
                              </HStack>
                            ) : (
                              <Text fontSize="xs" color="fg.muted">
                                —
                              </Text>
                            )}
                          </Table.Cell>

                          <Table.Cell px={4} py={3} textAlign="right" onClick={(e) => e.stopPropagation()}>
                            <HStack justify="flex-end" gap={1.5}>
                              <Can permission="profissional:atualizar">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="subtle"
                                  colorPalette="brand"
                                  rounded="lg"
                                  px={2.5}
                                  fontWeight="semibold"
                                  cursor="pointer"
                                  onClick={() => {
                                    setProfissionalEditando(profissional);
                                    setIsModalOpen(true);
                                  }}
                                >
                                  <Icon icon="lucide:pencil" width={13} height={13} />
                                  Editar
                                </Button>
                              </Can>
                              <IconButton
                                type="button"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                aria-label="Abrir painel de ações"
                                title="Mais ações e resumo"
                                color={selecionado ? 'brand.600' : 'fg.muted'}
                                bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/60' } : 'transparent'}
                                cursor="pointer"
                                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                                onClick={() => setSelecionadoId(selecionado ? null : profissional.id)}
                              >
                                <Icon icon="lucide:panel-right-open" width={14} height={14} />
                              </IconButton>
                            </HStack>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>
              )}
            </Box>

            {!loading && !erro && profissionais.length > 0 && (
              <Box px={4} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
                <Pagination
                  paginaAtual={paginaAtual}
                  totalPaginas={totalPaginas}
                  totalRegistros={totalRegistros}
                  onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
                />
              </Box>
            )}
          </Flex>

          {profissionalSelecionado && (
            <Box display={{ base: 'none', xl: 'block' }} w="320px" flexShrink={0} h="full">
              {renderPainelDetalhes(profissionalSelecionado)}
            </Box>
          )}
        </Flex>

        {profissionalSelecionado && (
          <Flex
            display={{ base: 'flex', xl: 'none' }}
            position="fixed"
            inset={0}
            bg="rgba(15, 23, 42, 0.5)"
            zIndex={150}
            justify="flex-end"
            onClick={() => setSelecionadoId(null)}
          >
            <Box w="full" maxW="360px" h="full" p={3} onClick={(e) => e.stopPropagation()}>
              {renderPainelDetalhes(profissionalSelecionado)}
            </Box>
          </Flex>
        )}
      </Flex>

      {/* Modais */}
      <ConfirmDeleteModal
        isOpen={!!profissionalParaExcluir}
        title="Excluir Profissional?"
        itemName={profissionalParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setProfissionalParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
      <ProfissionalFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setProfissionalEditando(null);
        }}
        onSuccess={() => carregarProfissionais(buscaInput, paginaAtual)}
        profissionalParaEditar={profissionalEditando}
      />
      <EspecialidadeFormModal
        isOpen={isEspecialidadeModalOpen}
        onClose={() => setIsEspecialidadeModalOpen(false)}
        onSuccess={() => carregarProfissionais(buscaInput, paginaAtual)}
      />
      <ConselhoFormModal
        isOpen={isConselhoModalOpen}
        onClose={() => setIsConselhoModalOpen(false)}
        onSuccess={() => carregarProfissionais(buscaInput, paginaAtual)}
      />
    </ProtectedRoute>
  );
}
