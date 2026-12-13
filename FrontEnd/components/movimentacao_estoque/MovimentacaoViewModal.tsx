'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { MovimentacaoEstoque, TipoMovimentacao } from '@/types/estoque/estoque';
import { Icon } from '@iconify/react';

interface MovimentacaoViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  movimentacao: MovimentacaoEstoque | null;
}

export function MovimentacaoViewModal({ isOpen, onClose, movimentacao }: MovimentacaoViewModalProps) {
  if (!isOpen || !movimentacao) return null;

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
  };

  const internacao = movimentacao.internacao;
  const atendimento = movimentacao.atendimento;
  const paciente = internacao?.paciente || atendimento?.paciente;
  const saidaDePrescricao = movimentacao.tipo === TipoMovimentacao.SAIDA && movimentacao.prescricao_id != null;

  const getDescricaoLocal = () => {
    if (movimentacao.setor) return movimentacao.setor.nome;
    if (internacao) {
      const nome = internacao.paciente?.nome || 'N/A';
      const prontuario = internacao.paciente?.numero_prontuario || 'N/A';
      const ficha = internacao.num_ficha || internacao.id;
      const enf = internacao.setor?.nome || 'N/A';
      const leito = internacao.leito?.numero || 'N/A';
      return `Internação: ${nome} (Pront: ${prontuario}) - Num. Ficha: ${ficha} - Enf: ${enf} / Leito: ${leito}`;
    }
    if (atendimento) {
      const nome = atendimento.paciente?.nome || 'N/A';
      const prontuario = atendimento.paciente?.numero_prontuario || 'N/A';
      const ficha = atendimento.num_ficha || atendimento.id || movimentacao.atendimento_id;
      return `Atendimento: ${nome} (Pront: ${prontuario}) - Num. Ficha: ${ficha}`;
    }
    return null;
  };

  const localDescricao = getDescricaoLocal();

  const textoLeito = internacao?.leito?.numero
    ? `${internacao.leito.numero}${internacao.setor?.nome ? ` - ${internacao.setor.nome}` : ''}`
    : 'N/A';

  const getInfoCabecalho = () => {
    switch (movimentacao.tipo) {
      case TipoMovimentacao.ENTRADA:
        return {
          origem: movimentacao.fornecedor?.razao_social || 'Fornecedor',
          destino: movimentacao.itens[0]?.estoque_destino?.nome || 'Estoque de Entrada',
        };
      case TipoMovimentacao.SAIDA:
        return {
          origem: movimentacao.itens[0]?.estoque_origem?.nome || 'Almoxarifado de Origem',
          destino: localDescricao || 'Setor Destinatário',
        };
      case TipoMovimentacao.TRANSFERENCIA:
        return {
          origem: movimentacao.itens[0]?.estoque_origem?.nome || 'Almoxarifado de Origem',
          destino: movimentacao.itens[0]?.estoque_destino?.nome || 'Almoxarifado de Destino',
        };
      case TipoMovimentacao.DEVOLUCAO:
        return {
          origem: localDescricao || 'Setor (Origem)',
          destino: movimentacao.itens[0]?.estoque_destino?.nome || 'Estoque (Retorno)',
        };
      default:
        return { origem: 'N/A', destino: 'N/A' };
    }
  };

  const { origem, destino } = getInfoCabecalho();

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={100}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:package" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Detalhes da Movimentação
              </Heading>
              <Text fontSize="xs" fontFamily="mono" color="fg.muted">
                {movimentacao.codigo_pedido}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{
              color: 'rose.500',
              bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
            }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box flex="1" overflowY="auto" p={6}>
          <Stack gap={6}>
            {/* Timeline de Origem -> Destino */}
            <Flex
              direction={{ base: 'column', md: 'row' }}
              align="center"
              justify="center"
              gap={{ base: 4, md: 8 }}
              p={5}
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Box textAlign={{ base: 'center', md: 'right' }} flex="1">
                <Text fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  Origem
                </Text>
                <Flex
                  fontWeight="bold"
                  color="fg.primary"
                  align="center"
                  justify={{ base: 'center', md: 'flex-end' }}
                  gap={2}
                  fontSize="sm"
                >
                  <Box color="rose.500" flexShrink={0}>
                    <Icon icon="lucide:map-pin" width={16} height={16} />
                  </Box>
                  <Text as="span">{origem}</Text>
                </Flex>
              </Box>
              <Flex
                w={10}
                h={10}
                bg={{ base: 'white', _dark: 'slate.800' }}
                rounded="xl"
                shadow="xs"
                borderWidth="1px"
                borderColor="border.subtle"
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Box
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  transform={{ base: 'rotate(90deg)', md: 'rotate(0deg)' }}
                >
                  <Icon icon="lucide:arrow-right" width={20} height={20} />
                </Box>
              </Flex>
              <Box textAlign={{ base: 'center', md: 'left' }} flex="1">
                <Text fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  Destino
                </Text>
                <Flex
                  fontWeight="bold"
                  color="fg.primary"
                  align="center"
                  justify={{ base: 'center', md: 'flex-start' }}
                  gap={2}
                  fontSize="sm"
                >
                  <Box color="emerald.500" flexShrink={0}>
                    <Icon icon="lucide:map-pin" width={16} height={16} />
                  </Box>
                  <Text as="span">{destino}</Text>
                </Flex>
              </Box>
            </Flex>

            {internacao && (
              <Flex
                bg={{ base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(30, 58, 138, 0.15)' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
                rounded="2xl"
                p={4}
                align="center"
                gap={4}
              >
                <Flex
                  w={11}
                  h={11}
                  bg={{ base: 'white', _dark: 'slate.800' }}
                  rounded="xl"
                  shadow="xs"
                  align="center"
                  justify="center"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:user-circle" width={24} height={24} />
                </Flex>
                <Box flex="1">
                  <Flex justify="space-between" align="flex-start" gap={2} flexWrap="wrap">
                    <Box>
                      <Text fontSize="xs" fontWeight="semibold" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        Gerado por Internação
                      </Text>
                      <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.primary">
                        {paciente?.nome || 'N/A'}
                      </Heading>
                    </Box>
                    <Stack align="flex-end" gap={1}>
                      <Badge
                        px={2.5}
                        py={0.5}
                        bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                        fontSize="xs"
                        fontWeight="semibold"
                        rounded="md"
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                        textTransform="none"
                      >
                        Num. Ficha Internação: {internacao.num_ficha || internacao.id}
                      </Badge>
                      {movimentacao.prescricao_id && (
                        <Badge
                          px={2.5}
                          py={0.5}
                          bg={{ base: 'violet.100', _dark: 'rgba(76, 29, 149, 0.4)' }}
                          color={{ base: 'violet.700', _dark: 'violet.300' }}
                          fontSize="xs"
                          fontWeight="semibold"
                          rounded="md"
                          borderWidth="1px"
                          borderColor={{ base: 'violet.200', _dark: 'violet.800' }}
                          textTransform="none"
                        >
                          Prescrição: #{movimentacao.prescricao_id}
                        </Badge>
                      )}
                    </Stack>
                  </Flex>
                  <Flex mt={1.5} flexWrap="wrap" columnGap={4} rowGap={1} align="center" fontSize="xs" color="fg.secondary">
                    <Text>
                      Prontuário:{' '}
                      <Text as="strong" color="fg.primary">
                        {paciente?.numero_prontuario || 'N/A'}
                      </Text>
                    </Text>
                    <Text>
                      Leito:{' '}
                      <Text as="strong" color="fg.primary">
                        {textoLeito}
                      </Text>
                    </Text>
                    {movimentacao.atendimento && (
                      <Text>
                        Atendimento:{' '}
                        <Text as="strong" color="fg.primary">
                          {movimentacao.atendimento.num_ficha || movimentacao.atendimento.id}
                        </Text>
                      </Text>
                    )}
                    {movimentacao.prescricao?.profissional && (
                      <Text>
                        Prescrito por:{' '}
                        <Text as="strong" color="fg.primary">
                          {movimentacao.prescricao.profissional.nome}
                        </Text>
                      </Text>
                    )}
                  </Flex>
                </Box>
              </Flex>
            )}

            {!internacao && (movimentacao.atendimento_id || movimentacao.atendimento) && (
              <Flex
                bg={{ base: 'rgba(236, 253, 245, 0.8)', _dark: 'rgba(6, 78, 59, 0.15)' }}
                borderWidth="1px"
                borderColor={{ base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' }}
                rounded="2xl"
                p={4}
                align="center"
                gap={4}
              >
                <Flex
                  w={11}
                  h={11}
                  bg={{ base: 'white', _dark: 'slate.800' }}
                  rounded="xl"
                  shadow="xs"
                  align="center"
                  justify="center"
                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:clipboard-list" width={24} height={24} />
                </Flex>
                <Box flex="1">
                  <Flex justify="space-between" align="flex-start" gap={2} flexWrap="wrap">
                    <Box>
                      <Text fontSize="xs" fontWeight="semibold" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                        Movimentação Gerada por Atendimento
                      </Text>
                      <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.primary">
                        {movimentacao.atendimento?.paciente?.nome || paciente?.nome || 'Atendimento Médico'}
                      </Heading>
                    </Box>
                    <Box textAlign="right">
                      <Badge
                        px={2.5}
                        py={0.5}
                        bg={{ base: 'emerald.100', _dark: 'rgba(6, 78, 59, 0.4)' }}
                        color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                        fontSize="xs"
                        fontWeight="semibold"
                        rounded="md"
                        borderWidth="1px"
                        borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                        textTransform="none"
                      >
                        Num. Ficha: {movimentacao.atendimento?.num_ficha || movimentacao.atendimento_id || movimentacao.atendimento?.id}
                      </Badge>
                    </Box>
                  </Flex>
                  <Flex mt={1.5} flexWrap="wrap" columnGap={4} rowGap={1} align="center" fontSize="xs" color="fg.secondary">
                    <Text>
                      Prontuário:{' '}
                      <Text as="strong" color="fg.primary">
                        {movimentacao.atendimento?.paciente?.numero_prontuario || paciente?.numero_prontuario || 'N/A'}
                      </Text>
                    </Text>
                    {movimentacao.atendimento?.profissional && (
                      <Text>
                        Profissional:{' '}
                        <Text as="strong" color="fg.primary">
                          {movimentacao.atendimento.profissional.nome}
                        </Text>
                      </Text>
                    )}
                    {movimentacao.atendimento?.especialidade && (
                      <Text>
                        Especialidade:{' '}
                        <Text as="strong" color="fg.primary">
                          {movimentacao.atendimento.especialidade.nome}
                        </Text>
                      </Text>
                    )}
                  </Flex>
                </Box>
              </Flex>
            )}

            {/* Grid de Infos */}
            <Grid
              templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
              gap={4}
              p={5}
              rounded="2xl"
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Box>
                <HStack fontSize="xs" fontWeight="semibold" color="fg.muted" gap={1.5} mb={1}>
                  <Box color="brand.500">
                    <Icon icon="lucide:calendar" width={14} height={14} />
                  </Box>
                  <Text as="span">Data</Text>
                </HStack>
                <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                  {new Date(movimentacao.data_movimentacao).toLocaleString('pt-BR')}
                </Text>
              </Box>
              <Box>
                <HStack fontSize="xs" fontWeight="semibold" color="fg.muted" gap={1.5} mb={1}>
                  <Box color="brand.500">
                    <Icon icon="lucide:hash" width={14} height={14} />
                  </Box>
                  <Text as="span">Nota Fiscal</Text>
                </HStack>
                <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                  {movimentacao.numero_nota_fiscal || 'N/A'}
                </Text>
              </Box>
              <Box>
                <HStack fontSize="xs" fontWeight="semibold" color="fg.muted" gap={1.5} mb={1}>
                  <Box color="brand.500">
                    <Icon icon="lucide:user" width={14} height={14} />
                  </Box>
                  <Text as="span">Operador</Text>
                </HStack>
                <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                  {movimentacao.usuario?.nome}
                </Text>
              </Box>
              <Box>
                <Text fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  Tipo
                </Text>
                <HStack gap={1.5} flexWrap="wrap">
                  <Badge
                    px={2.5}
                    py={0.5}
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.700', _dark: 'brand.300' }}
                    fontSize="xs"
                    fontWeight="semibold"
                    rounded="full"
                    textTransform="none"
                  >
                    {movimentacao.tipo}
                  </Badge>
                  {movimentacao.tipo === TipoMovimentacao.ENTRADA && movimentacao.tipo_entrada && (
                    <Badge
                      px={2.5}
                      py={0.5}
                      bg={{ base: 'emerald.100', _dark: 'rgba(6, 78, 59, 0.35)' }}
                      color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                      fontSize="xs"
                      fontWeight="semibold"
                      rounded="full"
                      textTransform="none"
                    >
                      {movimentacao.tipo_entrada === 'DOACAO'
                        ? 'Doação'
                        : movimentacao.tipo_entrada === 'EMPRESTIMO'
                          ? 'Empréstimo'
                          : 'Compra'}
                    </Badge>
                  )}
                </HStack>
              </Box>
            </Grid>

            {/* Tabela de Itens */}
            <Box borderWidth="1px" borderColor="border.subtle" rounded="2xl" overflow="hidden" shadow="xs">
              <Table.Root size="sm">
                <Table.Header bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.9)' }}>
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Produto
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Lote
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" textTransform="none">
                      Qtd
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" textTransform="none">
                      V. Unit
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" textTransform="none">
                      V. Total
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {movimentacao.itens.map((item) => {
                    const quantidade = Number(item.quantidade);
                    const valorUnitario = saidaDePrescricao && quantidade > 0 && item.valor_total != null
                      ? Number(item.valor_total) / quantidade
                      : item.valor_unitario;

                    return (
                      <Table.Row
                        key={item.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        _hover={{ bg: { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                        transition="background 0.15s"
                      >
                        <Table.Cell px={5} py={3.5}>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                            {item.produto?.nome}
                          </Text>
                          <HStack gap={2} mt={0.5} flexWrap="wrap">
                            <Text fontSize="xs" color="fg.muted" fontWeight="medium">
                              {item.produto?.unidade?.sigla}
                            </Text>
                            {item.unidade_entrada && item.quantidade_embalagem && item.fator_conversao_entrada && (
                              <Badge
                                size="sm"
                                rounded="md"
                                px={1.5}
                                bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' }}
                                color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                fontSize="10px"
                                fontWeight="semibold"
                                textTransform="none"
                              >
                                Emb.: {Number(item.quantidade_embalagem).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}{' '}
                                {item.unidade_entrada.sigla} ×{' '}
                                {Number(item.fator_conversao_entrada).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                              </Badge>
                            )}
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="semibold" fontFamily="mono" color="fg.secondary">
                          {item.lote?.numero_lote || 'N/A'}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right" fontWeight="semibold" color="fg.secondary">
                          {item.quantidade}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right" color="fg.muted" fontWeight="medium">
                          {formatarMoeda(valorUnitario)}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right" fontWeight="bold" color="fg.primary">
                          {formatarMoeda(item.valor_total)}
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            </Box>
          </Stack>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="flex-end"
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={onClose}
            px={5}
            py={2.5}
            h="auto"
            bg={{ base: 'slate.900', _dark: 'slate.100' }}
            _hover={{ bg: { base: 'slate.800', _dark: 'white' } }}
            color={{ base: 'white', _dark: 'slate.900' }}
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
