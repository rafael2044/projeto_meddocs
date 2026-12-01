'use client';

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

  const opcoesFiltradas = opcoes.filter((opcao) => {
    const bateBusca = opcao.nome.toLowerCase().includes(buscaInput.toLowerCase());
    const bateStatus = filtroAtivo === 'all' || String(opcao.ativo) === filtroAtivo;
    return bateBusca && bateStatus;
  });

  return (
    <ProtectedRoute permission="configuracao:atualizar">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* --- CARD DE CABEÇALHO E FILTROS --- */}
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
            {/* Título & Contador */}
            <HStack gap={3.5} align="center">
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:list-checks" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Cadastros da Internação
                  </Heading>
                  {!loading && (
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg="blue.500" />
                      {opcoesFiltradas.length} {opcoesFiltradas.length === 1 ? 'opção' : 'opções'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerencie as opções disponíveis no formulário de internação da unidade
                </Text>
              </Box>
            </HStack>

            {/* Botão Nova Opção */}
            <Can permission="configuracao:atualizar">
              <Button
                type="button"
                onClick={() => {
                  setOpcaoEditando(null);
                  setIsModalOpen(true);
                }}
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                px={4}
                h={10}
                fontWeight="semibold"
                fontSize="sm"
                w={{ base: 'full', sm: 'auto' }}
                flexShrink={0}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Nova Opção
              </Button>
            </Can>
          </Flex>

          {/* Abas de Seletor de Cadastro */}
          <Flex
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            wrap="wrap"
            align="center"
            gap={2}
          >
            {(Object.keys(cadastrosInternacao) as TipoCadastroInternacao[]).map((item) => {
              const ativo = tipo === item;
              return (
                <Button
                  type="button"
                  key={item}
                  aria-pressed={ativo}
                  onClick={() => setTipo(item)}
                  size="sm"
                  rounded="xl"
                  px={3.5}
                  h={9}
                  fontSize="xs"
                  fontWeight="semibold"
                  variant={ativo ? 'solid' : 'outline'}
                  bg={ativo ? 'blue.600' : 'bg.subtle'}
                  color={ativo ? 'white' : 'fg.secondary'}
                  borderColor={ativo ? 'blue.600' : 'border.subtle'}
                  _hover={
                    ativo
                      ? { bg: 'blue.700' }
                      : {
                          borderColor: { base: 'blue.300', _dark: 'blue.700' },
                          color: { base: 'blue.600', _dark: 'blue.400' },
                        }
                  }
                >
                  {cadastrosInternacao[item]}
                </Button>
              );
            })}
          </Flex>

          {/* Barra de Busca e Filtro de Status */}
          <Flex
            mt={3}
            pt={3}
            borderTopWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap={3}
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
                <Icon icon="lucide:search" width={16} height={16} />
              </Box>
              <Input
                type="text"
                placeholder={`Buscar em ${cadastrosInternacao[tipo].toLowerCase()}...`}
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                pl={10}
                pr={9}
                h={10}
                fontSize="sm"
                rounded="xl"
                bg="bg.subtle"
                borderColor="border.subtle"
                _focus={{ bg: 'bg.surface', borderColor: 'blue.500' }}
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
                  right={2}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  _hover={{ color: 'fg.primary' }}
                >
                  <Icon icon="lucide:x" width={14} height={14} />
                </IconButton>
              )}
            </chakra.form>

            <HStack gap={2}>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: "true", label: "Somente Ativas" }, { value: "false", label: "Somente Inativas" }, { value: "all", label: "Todas as Opções" }] });
                return (
                  <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => setFiltroAtivo((details.value[0] ?? ''))} size="sm" w="auto" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger rounded="xl" h={9} fontSize="xs" fontWeight="semibold" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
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

              <Button
                type="button"
                onClick={carregarOpcoes}
                disabled={loading}
                title="Atualizar lista"
                variant="outline"
                size="sm"
                rounded="xl"
                h={9}
                px={3}
                fontSize="xs"
                fontWeight="medium"
                bg="bg.subtle"
                borderColor="border.subtle"
                color="fg.secondary"
                _hover={{ bg: 'bg.muted' }}
              >
                {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={14} height={14} />}
                <Text as="span" display={{ base: 'none', sm: 'inline' }}>
                  Atualizar
                </Text>
              </Button>
            </HStack>
          </Flex>
        </Box>

        {/* --- CARD DA TABELA --- */}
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
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <TableSkeleton rows={8} cols={4} />
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'red.950' }}
                  color="red.500"
                  align="center"
                  justify="center"
                  mb={3}
                >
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
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : opcoesFiltradas.length === 0 ? (
              <Flex h="full" align="center" justify="center">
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
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome da Opção
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                      w={28}
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {opcoesFiltradas.map((opcao) => (
                    <Table.Row
                      key={opcao.id}
                      opacity={!opcao.ativo ? 0.65 : 1}
                      _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={3}>
                          <Flex
                            w={8}
                            h={8}
                            rounded="lg"
                            bg={{ base: 'blue.100', _dark: 'blue.950' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:check-circle-2" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {opcao.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {opcao.ativo ? (
                          <Badge
                            colorPalette="emerald"
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={1}
                            fontSize="xs"
                            fontWeight="semibold"
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                          >
                            <Box w={1.5} h={1.5} rounded="full" bg="emerald.500" />
                            Ativa
                          </Badge>
                        ) : (
                          <Badge
                            colorPalette="slate"
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={1}
                            fontSize="xs"
                            fontWeight="semibold"
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                          >
                            <Box w={1.5} h={1.5} rounded="full" bg="slate.400" />
                            Inativa
                          </Badge>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack
                          display="inline-flex"
                          justify="flex-end"
                          gap={1}
                          bg="bg.subtle"
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Can permission="configuracao:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              onClick={() => {
                                setOpcaoEditando(opcao);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={opcao.ativo ? 'Desativar' : 'Ativar'}
                              title={opcao.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: opcao.ativo
                                  ? { base: 'red.600', _dark: 'red.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: 'bg.surface',
                              }}
                              onClick={() => setOpcaoParaAlternarStatus(opcao)}
                            >
                              <Icon icon={opcao.ativo ? 'lucide:power' : 'lucide:refresh-cw'} width={16} height={16} />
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
