'use client';

import { useMemo, useState } from 'react';
import {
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
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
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
    ordering,
    toggleSort,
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

  const copiarCPF = (id: number, cpf: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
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

  const kpis = [
    {
      label: '01 / TOTAL',
      valor: totalRegistros,
      nota: 'Equipe cadastrada',
      ativo: !tipoProfissional && !nivelProfissional,
      onClick: () => aplicarFiltroKpi('', ''),
    },
    {
      label: '02 / MÉDICOS',
      valor: metricas.medicos,
      nota: 'Nesta página',
      ativo: tipoProfissional === 'MEDICO' && !nivelProfissional,
      onClick: () => aplicarFiltroKpi('MEDICO', ''),
    },
    {
      label: '03 / NÃO MÉDICOS',
      valor: metricas.naoMedicos,
      nota: 'Nesta página',
      ativo: tipoProfissional === 'NAO_MEDICO' && !nivelProfissional,
      onClick: () => aplicarFiltroKpi('NAO_MEDICO', ''),
    },
    {
      label: '04 / NÍVEL SUPERIOR',
      valor: metricas.superior,
      nota: 'Nesta página',
      ativo: nivelProfissional === 'SUPERIOR' && !tipoProfissional,
      onClick: () => aplicarFiltroKpi('', 'SUPERIOR'),
    },
  ];

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissActiveBg = { base: 'brand.50/70', _dark: 'brand.950/35' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="profissional:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        bg={swissSurface}
        color={swissFgPrimary}
        borderWidth="1px"
        borderColor={swissBorder}
        rounded="md"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'flex-start', lg: 'flex-end' }}
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              CORPO CLÍNICO • MEDDOCS
            </Text>
            <Heading
              as="h1"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="700"
              letterSpacing="-0.03em"
              lineHeight="1.1"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Profissionais
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="especialidade:pagina">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsEspecialidadeModalOpen(true)}
              >
                Especialidades
              </Button>
            </Can>

            <Can permission="conselho:pagina">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsConselhoModalOpen(true)}
              >
                Conselhos
              </Button>
            </Can>

            <Can permissions={['profissional:criar', 'profissional:atualizar']} matchAll={true}>
              <Button
                type="button"
                size="sm"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissInk}
                color="white"
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => {
                  setProfissionalEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Novo Profissional
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {kpis.map((m, idx) => (
            <chakra.button
              key={m.label}
              type="button"
              onClick={m.onClick}
              textAlign="left"
              px={{ base: 4, md: 6 }}
              py={3.5}
              bg={m.ativo ? swissActiveBg : 'transparent'}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
              borderColor={swissBorder}
              position="relative"
              cursor="pointer"
              transition="background-color 0.15s ease"
              _hover={{ bg: m.ativo ? swissActiveBg : swissHover }}
            >
              {m.ativo && (
                <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />
              )}
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                color={m.ativo ? swissAccent : swissFgMuted}
              >
                {m.label}
              </Text>
              <Text
                fontSize="2xl"
                fontWeight="700"
                color={swissFgPrimary}
                mt={0.5}
                fontVariantNumeric="tabular-nums"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
              >
                {String(m.valor).padStart(2, '0')}
              </Text>
              <Text fontSize="11px" color={swissFgMuted}>
                {m.nota}
              </Text>
            </chakra.button>
          ))}
        </SimpleGrid>

        {/* Barra de Busca Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <Flex align="center" gap={2} flex={1} flexWrap="wrap">
            <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} minW="240px" maxW="420px">
              <Box position="relative" flex={1}>
                <Box
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  pointerEvents="none"
                  display="inline-flex"
                >
                  <Icon icon="lucide:search" width={14} height={14} />
                </Box>
                <Input
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  placeholder="Filtrar por nome, CPF ou registro..."
                  h="36px"
                  pl={9}
                  pr={8}
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  fontSize="xs"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    variant="ghost"
                    size="2xs"
                    position="absolute"
                    right={1.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color={swissFgMuted}
                    onClick={limparBusca}
                  >
                    <Icon icon="lucide:x" width={13} height={13} />
                  </IconButton>
                )}
              </Box>
              <Button
                type="submit"
                size="xs"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissInk}
                color="white"
                fontWeight="600"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
              >
                Pesquisar
              </Button>
            </chakra.form>

            <HStack gap={2} flexWrap="wrap">
              <Box w={{ base: 'full', sm: '150px' }}>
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
                    <Select.Trigger
                      h="36px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      fontSize="xs"
                      color={swissFgSecondary}
                      cursor="pointer"
                    >
                      <Select.ValueText placeholder="Todos os tipos" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        rounded="sm"
                        shadow="md"
                        p={1}
                        minW="var(--reference-width)"
                      >
                        {tipoCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="sm"
                            px={2.5}
                            py={1.5}
                            fontSize="xs"
                            cursor="pointer"
                            _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}
                          >
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>

              <Box w={{ base: 'full', sm: '150px' }}>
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
                    <Select.Trigger
                      h="36px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      fontSize="xs"
                      color={swissFgSecondary}
                      cursor="pointer"
                    >
                      <Select.ValueText placeholder="Todos os níveis" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        rounded="sm"
                        shadow="md"
                        p={1}
                        minW="var(--reference-width)"
                      >
                        {nivelCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="sm"
                            px={2.5}
                            py={1.5}
                            fontSize="xs"
                            cursor="pointer"
                            _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}
                          >
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>

              {(tipoProfissional || nivelProfissional) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  h="34px"
                  rounded="sm"
                  fontSize="xs"
                  color={swissFgMuted}
                  cursor="pointer"
                  _hover={{ color: swissFgPrimary }}
                  onClick={() => aplicarFiltroKpi('', '')}
                >
                  Limpar filtros
                </Button>
              )}
            </HStack>
          </Flex>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {profissionais.length} exibidos
            </Text>
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              size="xs"
              h="34px"
              w="34px"
              rounded="sm"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              color={swissFgSecondary}
              disabled={loading}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={() => carregarProfissionais(buscaInput, paginaAtual)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Faixa Contextual do Profissional Selecionado */}
        {profissionalSelecionado && (
          <Flex
            px={{ base: 5, md: 7 }}
            py={2.5}
            bg={swissActiveBg}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="center"
            flexWrap="wrap"
            gap={3}
            flexShrink={0}
          >
            <HStack gap={3} minW={0}>
              <Box w="3px" h="28px" bg={swissAccent} flexShrink={0} />
              <Box minW={0}>
                <Text fontSize="xs" fontWeight="700" color={swissFgPrimary} truncate>
                  {profissionalSelecionado.nome}
                </Text>
                <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} truncate>
                  {profissionalSelecionado.conselho?.sigla ? `${profissionalSelecionado.conselho.sigla} ` : ''}
                  {profissionalSelecionado.registro_conselho || '—'} • CPF{' '}
                  {profissionalSelecionado.cpf ? maskCPF(profissionalSelecionado.cpf) : '—'} • TEL{' '}
                  {profissionalSelecionado.telefone ? maskTelefone(profissionalSelecionado.telefone) : '—'}
                </Text>
              </Box>
            </HStack>
            <HStack gap={1.5} flexWrap="wrap">
              {profissionalSelecionado.cpf && (
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                  onClick={() => copiarCPF(profissionalSelecionado.id, profissionalSelecionado.cpf)}
                >
                  {copiedId === profissionalSelecionado.id ? 'CPF Copiado' : 'Copiar CPF'}
                </Button>
              )}
              <Can permission="profissional:atualizar">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg={swissInk}
                  color="white"
                  cursor="pointer"
                  _hover={{ bg: swissInkHover }}
                  onClick={() => {
                    setProfissionalEditando(profissionalSelecionado);
                    setIsModalOpen(true);
                  }}
                >
                  Editar Profissional
                </Button>
              </Can>
              <Can permission="profissional:excluir">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg="transparent"
                  color={swissDanger}
                  cursor="pointer"
                  onClick={() => setProfissionalParaExcluir(profissionalSelecionado)}
                >
                  Excluir
                </Button>
              </Can>
              <IconButton
                type="button"
                aria-label="Fechar barra"
                size="2xs"
                variant="ghost"
                color={swissFgMuted}
                onClick={() => setSelecionadoId(null)}
              >
                <Icon icon="lucide:x" width={13} height={13} />
              </IconButton>
            </HStack>
          </Flex>
        )}

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={5} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                onClick={() => carregarProfissionais(buscaInput, paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : profissionais.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum profissional encontrado"
                description="Ajuste a busca ou selecione outro filtro na faixa superior."
                icon={<Icon icon="lucide:stethoscope" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="PROFISSIONAL"
                    field="nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="REGISTRO"
                    field="registro_conselho"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="CPF"
                    field="cpf"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    ESPECIALIDADES
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {profissionais.map((profissional) => {
                  const selecionado = selecionadoId === profissional.id;
                  return (
                    <Table.Row
                      key={profissional.id}
                      onClick={() => setSelecionadoId(selecionado ? null : profissional.id)}
                      cursor="pointer"
                      bg={selecionado ? swissActiveBg : 'transparent'}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      boxShadow={
                        selecionado
                          ? {
                              base: 'inset 3px 0 0 0 var(--chakra-colors-brand-600)',
                              _dark: 'inset 3px 0 0 0 var(--chakra-colors-brand-400)',
                            }
                          : 'none'
                      }
                      transition="background-color 0.12s ease"
                      _hover={{ bg: selecionado ? swissActiveBg : swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <Box>
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {profissional.nome}
                          </Text>
                          <Text
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="600"
                            color={swissFgMuted}
                            letterSpacing="0.06em"
                            textTransform="uppercase"
                          >
                            {profissional.tipo_de_profissional === 'MEDICO' ? 'Médico' : 'Não Médico'}
                            {profissional.nivel_profissional
                              ? ` • ${profissional.nivel_profissional === 'SUPERIOR' ? 'Superior' : 'Técnico'}`
                              : ''}
                          </Text>
                        </Box>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs">
                        <HStack gap={1.5}>
                          {profissional.conselho?.sigla && (
                            <Text as="span" fontWeight="700" color={swissAccent}>
                              {profissional.conselho.sigla}
                            </Text>
                          )}
                          <Text as="span" color={swissFgSecondary}>
                            {profissional.registro_conselho || '—'}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        <HStack gap={1.5}>
                          <span>{profissional.cpf ? maskCPF(profissional.cpf) : '—'}</span>
                          {profissional.cpf && (
                            <IconButton
                              type="button"
                              aria-label="Copiar CPF"
                              title="Copiar CPF"
                              variant="ghost"
                              size="2xs"
                              color={copiedId === profissional.id ? '#10B981' : swissFgMuted}
                              onClick={(e) => copiarCPF(profissional.id, profissional.cpf, e)}
                            >
                              <Icon
                                icon={copiedId === profissional.id ? 'lucide:check' : 'lucide:copy'}
                                width={12}
                                height={12}
                              />
                            </IconButton>
                          )}
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                        {profissional.especialidades && profissional.especialidades.length > 0 ? (
                          <HStack gap={1.5} flexWrap="wrap" maxW="280px">
                            {profissional.especialidades.slice(0, 2).map((esp) => (
                              <Text
                                key={esp.id}
                                as="span"
                                px={2}
                                py={0.5}
                                rounded="sm"
                                fontSize="11px"
                                bg={swissSubtle}
                                borderWidth="1px"
                                borderColor={swissBorder}
                                color={swissFgSecondary}
                              >
                                {esp.nome}
                              </Text>
                            ))}
                            {profissional.especialidades.length > 2 && (
                              <Text as="span" fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                                +{profissional.especialidades.length - 2}
                              </Text>
                            )}
                          </HStack>
                        ) : (
                          <Text as="span" color={swissFgMuted}>
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
                        <HStack justify="flex-end" gap={2.5}>
                          <Can permission="profissional:atualizar">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="600"
                              color={swissFgPrimary}
                              textDecoration="underline"
                              textUnderlineOffset="3px"
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              onClick={() => {
                                setProfissionalEditando(profissional);
                                setIsModalOpen(true);
                              }}
                            >
                              Editar
                            </chakra.button>
                          </Can>
                          <Can permission="profissional:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                              onClick={() => setProfissionalParaExcluir(profissional)}
                            >
                              Excluir
                            </chakra.button>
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

        {/* Paginação Fixa no Rodapé */}
        {!loading && !erro && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            flexShrink={0}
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
