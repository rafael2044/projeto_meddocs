'use client';

import { useState } from 'react';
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
  Select,
  Portal,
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

  const [copiedId, setCopiedId] = useState<number | null>(null);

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

  return (
    <ProtectedRoute permission="profissional:pagina">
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
                <Icon icon="healthicons:doctor-outline-24px" width={28} height={28} />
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
                    Profissionais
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
                      {totalRegistros} {totalRegistros === 1 ? 'profissional' : 'profissionais'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerenciamento da equipe clínica, registros em conselhos e especialidades médicas
                </Text>
              </Box>
            </Flex>

            {/* BOTÕES DE AÇÃO */}
            <Flex wrap="wrap" align="center" gap={2.5}>
              <Can permission="especialidade:pagina">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsEspecialidadeModalOpen(true)}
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
                  _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' } }}
                >
                  <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                    <Icon
                      icon="material-symbols:medical-information-outline-rounded"
                      width={16}
                      height={16}
                    />
                  </Box>
                  Especialidades
                </Button>
              </Can>

              <Can permission="conselho:pagina">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsConselhoModalOpen(true)}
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
                    <Icon icon="clarity:employee-group-line" width={16} height={16} />
                  </Box>
                  Conselhos
                </Button>
              </Can>

              <Can permissions={['profissional:criar', 'profissional:atualizar']} matchAll={true}>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setProfissionalEditando(null);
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
                  Novo Profissional
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* BARRA DE BUSCA E FILTROS */}
          <Flex
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', lg: 'row' }}
            align={{ base: 'stretch', lg: 'center' }}
            justify="space-between"
            gap={3}
          >
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              align={{ base: 'stretch', sm: 'center' }}
              gap={2.5}
              flex={1}
            >
              <chakra.form
                onSubmit={handleBusca}
                display="flex"
                alignItems="center"
                gap={2}
                flex={1}
                maxW="md"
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
                    placeholder="Buscar por nome, CPF ou registro..."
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
                    _focus={{ bg: 'bg.surface', borderColor: 'blue.500' }}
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

              <HStack gap={2}>
                <Box flex={1} w={{ sm: '10rem' }}>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: '', label: "Todos os Tipos" }, { value: "MEDICO", label: "Médico" }, { value: "NAO_MEDICO", label: "Não Médico" }] });
                    return (
                      <Select.Root collection={_col1} value={[String((tipoProfissional) ?? '')]} onValueChange={(details) => {
                        setTipoProfissional((details.value[0] ?? ''));
                        setPaginaAtual(1);
                      }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger rounded="xl" borderColor="border.subtle" bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }} fontSize="xs" fontWeight="medium" color="fg.secondary" cursor="pointer">
                            <Select.ValueText placeholder="Todos os Tipos" truncate />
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

                <Box flex={1} w={{ sm: '10rem' }}>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Todos os Níveis" }, { value: "SUPERIOR", label: "Nível Superior" }, { value: "TECNICO", label: "Nível Técnico" }] });
                    return (
                      <Select.Root collection={_col2} value={[String((nivelProfissional) ?? '')]} onValueChange={(details) => {
                        setNivelProfissional((details.value[0] ?? ''));
                        setPaginaAtual(1);
                      }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger rounded="xl" borderColor="border.subtle" bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }} fontSize="xs" fontWeight="medium" color="fg.secondary" cursor="pointer">
                            <Select.ValueText placeholder="Todos os Níveis" truncate />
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
              </HStack>
            </Flex>

            <HStack justify="flex-end" gap={2}>
              {(tipoProfissional || nivelProfissional) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setTipoProfissional('');
                    setNivelProfissional('');
                    setPaginaAtual(1);
                  }}
                  px={2.5}
                  py={1.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="medium"
                  color="fg.muted"
                  _hover={{ color: 'fg.primary' }}
                >
                  <Icon icon="lucide:filter-x" width={14} height={14} />
                  Limpar filtros
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => carregarProfissionais(buscaInput, paginaAtual)}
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
            </HStack>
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
                  Erro ao carregar profissionais
                </Text>
                <Text fontSize="xs" color={{ base: 'red.600', _dark: 'red.400' }} mt={1} maxW="md">
                  {erro}
                </Text>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => carregarProfissionais(buscaInput, paginaAtual)}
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
            ) : profissionais.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum profissional encontrado"
                  description="Não há registros de profissionais que correspondam aos seus filtros atuais."
                  icon={<Icon icon="lucide:briefcase-medical" width={28} height={28} />}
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
                      Profissional
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={44}>
                      Registro no Conselho
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={44}>
                      CPF
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Especialidades
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={28} textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {profissionais.map((profissional) => (
                    <Table.Row
                      key={profissional.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{
                        bg: { base: 'rgba(239, 246, 255, 0.45)', _dark: 'rgba(30, 41, 59, 0.5)' },
                      }}
                      transition="background 0.15s"
                    >
                      {/* PROFISSIONAL (AVATAR + NOME + CATEGORIA) */}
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
                            {obterIniciais(profissional.nome)}
                          </Flex>
                          <Box minW={0}>
                            <Text fontWeight="semibold" color="fg.primary" truncate>
                              {profissional.nome}
                            </Text>
                            <HStack gap={2} mt={0.5} fontSize="xs" color="fg.muted">
                              <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                                ID #{profissional.id}
                              </Text>
                              <Text color="border.strong">•</Text>
                              <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                                {profissional.tipo_de_profissional === 'MEDICO' ? 'Médico' : 'Não Médico'}
                                {profissional.nivel_profissional
                                  ? ` (${profissional.nivel_profissional === 'SUPERIOR' ? 'Superior' : 'Técnico'})`
                                  : ''}
                              </Text>
                              {profissional.telefone && (
                                <>
                                  <Text color="border.strong">•</Text>
                                  <HStack gap={1} fontSize="2xs" color="fg.muted">
                                    <Box color="emerald.500" display="inline-flex">
                                      <Icon icon="lucide:phone" width={12} height={12} />
                                    </Box>
                                    <Text as="span">{maskTelefone(profissional.telefone)}</Text>
                                  </HStack>
                                </>
                              )}
                            </HStack>
                          </Box>
                        </HStack>
                      </Table.Cell>

                      {/* REGISTRO NO CONSELHO */}
                      <Table.Cell px={5} py={3.5}>
                        <HStack
                          display="inline-flex"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          rounded="lg"
                          bg="bg.subtle"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          {profissional.conselho?.sigla && (
                            <Badge
                              px={1.5}
                              py={0.5}
                              rounded="sm"
                              fontSize="2xs"
                              fontWeight="bold"
                              textTransform="uppercase"
                              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                              color={{ base: 'blue.700', _dark: 'blue.300' }}
                            >
                              {profissional.conselho.sigla}
                            </Badge>
                          )}
                          <Text fontFamily="mono" fontSize="xs" fontWeight="semibold" color="fg.primary">
                            {profissional.registro_conselho}
                          </Text>
                        </HStack>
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
                          <Text as="span">{maskCPF(profissional.cpf)}</Text>
                          <chakra.button
                            type="button"
                            onClick={() => copiarCPF(profissional.id, profissional.cpf)}
                            title="Copiar CPF"
                            display="inline-flex"
                            alignItems="center"
                            p={0.5}
                            color={copiedId === profissional.id ? 'emerald.500' : 'fg.muted'}
                            _hover={{ color: { base: 'blue.600', _dark: 'blue.400' } }}
                            cursor="pointer"
                          >
                            <Icon
                              icon={copiedId === profissional.id ? 'lucide:check' : 'lucide:copy'}
                              width={14}
                              height={14}
                            />
                          </chakra.button>
                        </HStack>
                      </Table.Cell>

                      {/* ESPECIALIDADES */}
                      <Table.Cell px={5} py={3.5}>
                        {profissional.especialidades && profissional.especialidades.length > 0 ? (
                          <Flex wrap="wrap" gap={1.5} maxW="md">
                            {profissional.especialidades.map((esp) => (
                              <Badge
                                key={esp.id}
                                px={2.5}
                                py={0.5}
                                rounded="md"
                                fontSize="xs"
                                fontWeight="semibold"
                                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                color={{ base: 'blue.600', _dark: 'blue.400' }}
                                textTransform="none"
                              >
                                {esp.nome}
                              </Badge>
                            ))}
                          </Flex>
                        ) : (
                          <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                            Sem especialidade vinculada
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
                          <Can permission="profissional:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar Profissional"
                              title="Editar Profissional"
                              variant="ghost"
                              size="xs"
                              onClick={() => {
                                setProfissionalEditando(profissional);
                                setIsModalOpen(true);
                              }}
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
                          <Can permission="profissional:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir Profissional"
                              title="Excluir Profissional"
                              variant="ghost"
                              size="xs"
                              onClick={() => setProfissionalParaExcluir(profissional)}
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
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && profissionais.length > 0 && (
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
        onSuccess={() => {
          carregarProfissionais(buscaInput, paginaAtual);
        }}
      />
      <ConselhoFormModal
        isOpen={isConselhoModalOpen}
        onClose={() => setIsConselhoModalOpen(false)}
        onSuccess={() => {
          carregarProfissionais(buscaInput, paginaAtual);
        }}
      />
    </ProtectedRoute>
  );
}
