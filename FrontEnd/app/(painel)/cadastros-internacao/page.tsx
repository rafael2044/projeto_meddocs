'use client';

import { useMemo } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { InfoModal } from '@/components/InfoModal';
import { OpcaoInternacaoFormModal } from '@/components/internacao/OpcaoInternacaoFormModal';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { cadastrosInternacao, TipoCadastroInternacao } from '@/services/admissaoService';
import { useCadastrosInternacao } from './useCadastrosInternacao';

export default function CadastrosInternacaoPage() {
  const {
    tipo,
    setTipo,
    opcoes,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    opcaoEditando,
    setOpcaoEditando,
    opcaoParaAlternarStatus,
    setOpcaoParaAlternarStatus,
    isAlterandoStatus,
    buscaInput,
    setBuscaInput,
    filtroAtivo,
    setFiltroAtivo,
    handleBusca,
    alternarStatus,
    carregarOpcoes,
  } = useCadastrosInternacao();

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'true', label: 'Somente Ativas' },
          { value: 'false', label: 'Somente Inativas' },
          { value: 'all', label: 'Todas as Opções' },
        ],
      }),
    []
  );

  const opcoesFiltradas = opcoes.filter((opcao) => {
    const bateBusca = opcao.nome.toLowerCase().includes(buscaInput.toLowerCase());
    const bateStatus = filtroAtivo === 'all' || String(opcao.ativo) === filtroAtivo;
    return bateBusca && bateStatus;
  });

  return (
    <ProtectedRoute permission="configuracao:atualizar">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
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
              <Icon icon="lucide:list-checks" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Cadastros da Internação
                </Heading>
                {!loading && (
                  <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                    {opcoesFiltradas.length} {opcoesFiltradas.length === 1 ? 'opção' : 'opções'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Gerencie as opções disponíveis no formulário de internação da unidade
              </Text>
            </Box>
          </Flex>

          <Can permission="configuracao:atualizar">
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
                setOpcaoEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Nova Opção
            </Button>
          </Can>
        </Flex>

        {/* ABAS DE SELETOR DE CADASTRO */}
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          p={2}
          wrap="wrap"
          align="center"
          gap={1.5}
          flexShrink={0}
        >
          {(Object.keys(cadastrosInternacao) as TipoCadastroInternacao[]).map((item) => {
            const ativo = tipo === item;
            return (
              <chakra.button
                key={item}
                type="button"
                aria-pressed={ativo}
                onClick={() => setTipo(item)}
                px={3.5}
                py={2}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                transition="all 0.15s"
                bg={ativo ? 'brand.600' : 'transparent'}
                color={ativo ? 'white' : 'fg.secondary'}
                _hover={{
                  bg: ativo ? 'brand.700' : 'bg.subtle',
                  color: ativo ? 'white' : 'fg.primary',
                }}
              >
                {cadastrosInternacao[item]}
              </chakra.button>
            );
          })}
        </Flex>

        {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Flex
            px={4}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap={2.5}
            flexShrink={0}
          >
            <chakra.form onSubmit={handleBusca} position="relative" flex="1" maxW="md">
              <Box
                position="absolute"
                left={3.5}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                pointerEvents="none"
                zIndex={1}
                display="flex"
              >
                <Icon icon="lucide:search" width={15} height={15} />
              </Box>
              <Input
                type="text"
                placeholder={`Buscar em ${cadastrosInternacao[tipo].toLowerCase()}...`}
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                pl={9}
                pr={9}
                h="38px"
                fontSize="xs"
                rounded="xl"
                bg="bg.subtle"
                borderColor="border.subtle"
                _focus={{
                  bg: 'bg.surface',
                  borderColor: 'brand.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                }}
              />
              {buscaInput && (
                <IconButton
                  type="button"
                  aria-label="Limpar busca"
                  title="Limpar busca"
                  onClick={() => setBuscaInput('')}
                  variant="ghost"
                  size="xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  _hover={{ color: 'fg.primary' }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </chakra.form>

            <HStack gap={2} justify="flex-end">
              <Select.Root
                collection={statusCollection}
                value={String(filtroAtivo ?? '') !== '' ? [String(filtroAtivo)] : []}
                onValueChange={(details) => setFiltroAtivo(details.value[0] ?? '')}
                size="sm"
                w="auto"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger rounded="xl" h="36px" px={3} fontSize="xs" fontWeight="semibold" bg="bg.subtle" borderColor="border.subtle" color="fg.secondary" cursor="pointer">
                    <Select.ValueText placeholder="Status" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)">
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>

              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                variant="outline"
                size="sm"
                h="36px"
                w="36px"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={carregarOpcoes}
                disabled={loading}
              >
                {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
              </IconButton>
            </HStack>
          </Flex>

          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={3} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex w={12} h={12} rounded="2xl" bg={{ base: 'rose.50', _dark: 'rose.950/40' }} color="rose.500" align="center" justify="center" mb={3}>
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={carregarOpcoes}
                  mt={3}
                  size="sm"
                  h="36px"
                  px={4}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : opcoesFiltradas.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhuma opção encontrada"
                  description="Não há opções cadastradas para os filtros aplicados."
                  icon={<Icon icon="lucide:list-checks" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome da Opção
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={28}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {opcoesFiltradas.map((opcao) => (
                    <Table.Row key={opcao.id} opacity={!opcao.ativo ? 0.65 : 1} _hover={{ bg: 'bg.subtle' }} transition="background 0.15s">
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontWeight="semibold" fontSize="xs" color="fg.primary">
                          {opcao.nome}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge colorPalette={opcao.ativo ? 'emerald' : 'gray'} variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                          {opcao.ativo ? 'Ativa' : 'Inativa'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack justify="flex-end" gap={1}>
                          <Can permission="configuracao:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                              onClick={() => {
                                setOpcaoEditando(opcao);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={opcao.ativo ? 'Desativar' : 'Ativar'}
                              title={opcao.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{
                                color: opcao.ativo ? 'rose.600' : 'emerald.600',
                                bg: 'bg.subtle',
                              }}
                              onClick={() => setOpcaoParaAlternarStatus(opcao)}
                            >
                              <Icon icon={opcao.ativo ? 'lucide:power' : 'lucide:refresh-cw'} width={15} height={15} />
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
        </Flex>
      </Flex>

      <OpcaoInternacaoFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        tipo={tipo}
        paraEditar={opcaoEditando}
        onSuccess={carregarOpcoes}
      />

      <InfoModal
        isOpen={!!opcaoParaAlternarStatus}
        onClose={() => setOpcaoParaAlternarStatus(null)}
        onConfirm={alternarStatus}
        title={opcaoParaAlternarStatus?.ativo ? 'Desativar Opção' : 'Ativar Opção'}
        confirmText={opcaoParaAlternarStatus?.ativo ? 'Desativar' : 'Ativar'}
        confirmButtonColor={opcaoParaAlternarStatus?.ativo ? 'red' : 'blue'}
        cancelText="Cancelar"
        isLoading={isAlterandoStatus}
      >
        <Text>
          Tem certeza que deseja {opcaoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a opção &ldquo;
          {opcaoParaAlternarStatus?.nome}&rdquo;?
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {opcaoParaAlternarStatus?.ativo
            ? 'Ela não aparecerá em novos cadastros.'
            : 'Ela voltará a aparecer nos cadastros.'}
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
