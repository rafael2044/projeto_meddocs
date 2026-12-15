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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={100}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg={swissSurface}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        overflow="hidden"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* CABEÇALHO EDITORIAL */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              MOVIMENTAÇÃO DE ESTOQUE • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Detalhes da Movimentação
            </Heading>
            <Text
              fontSize="xs"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              color={swissFgMuted}
              mt={0.5}
            >
              {movimentacao.codigo_pedido}
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box flex="1" overflowY="auto" p={6}>
          <Stack gap={5}>
            {/* Timeline de Origem -> Destino */}
            <Flex
              direction={{ base: 'column', md: 'row' }}
              align="center"
              justify="center"
              gap={{ base: 4, md: 8 }}
              p={4}
              bg={swissSubtle}
              rounded="sm"
              borderWidth="1px"
              borderColor={swissBorder}
            >
              <Box textAlign={{ base: 'center', md: 'right' }} flex="1">
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Origem
                </Text>
                <Flex
                  fontWeight="600"
                  color={swissFgPrimary}
                  align="center"
                  justify={{ base: 'center', md: 'flex-end' }}
                  gap={2}
                  fontSize="sm"
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0}>
                    <Icon icon="lucide:map-pin" width={15} height={15} />
                  </Box>
                  <Text as="span">{origem}</Text>
                </Flex>
              </Box>
              <Flex
                w={9}
                h={9}
                bg={swissSurface}
                rounded="sm"
                borderWidth="1px"
                borderColor={swissBorder}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Box
                  color={swissAccent}
                  transform={{ base: 'rotate(90deg)', md: 'rotate(0deg)' }}
                >
                  <Icon icon="lucide:arrow-right" width={18} height={18} />
                </Box>
              </Flex>
              <Box textAlign={{ base: 'center', md: 'left' }} flex="1">
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Destino
                </Text>
                <Flex
                  fontWeight="600"
                  color={swissFgPrimary}
                  align="center"
                  justify={{ base: 'center', md: 'flex-start' }}
                  gap={2}
                  fontSize="sm"
                >
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} flexShrink={0}>
                    <Icon icon="lucide:map-pin" width={15} height={15} />
                  </Box>
                  <Text as="span">{destino}</Text>
                </Flex>
              </Box>
            </Flex>

            {internacao && (
              <Flex
                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.15)' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                borderLeftWidth="3px"
                borderLeftColor={swissAccent}
                rounded="sm"
                p={4}
                align="center"
                gap={4}
              >
                <Flex
                  w={10}
                  h={10}
                  bg={swissSurface}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  align="center"
                  justify="center"
                  color={swissAccent}
                  flexShrink={0}
                >
                  <Icon icon="lucide:user-circle" width={20} height={20} />
                </Flex>
                <Box flex="1">
                  <Flex justify="space-between" align="flex-start" gap={2} flexWrap="wrap">
                    <Box>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.12em"
                        textTransform="uppercase"
                        color={swissAccent}
                      >
                        Gerado por Internação
                      </Text>
                      <Heading as="h3" fontSize="sm" fontWeight="700" color={swissFgPrimary} mt={0.5}>
                        {paciente?.nome || 'N/A'}
                      </Heading>
                    </Box>
                    <Stack align="flex-end" gap={1}>
                      <Badge
                        px={2}
                        py={0.5}
                        bg={swissSurface}
                        color={swissAccent}
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                        rounded="xs"
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                        textTransform="none"
                      >
                        Num. Ficha Internação: {internacao.num_ficha || internacao.id}
                      </Badge>
                      {movimentacao.prescricao_id && (
                        <Badge
                          px={2}
                          py={0.5}
                          bg={{ base: 'violet.50', _dark: 'rgba(76, 29, 149, 0.35)' }}
                          color={{ base: 'violet.700', _dark: 'violet.300' }}
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          fontVariantNumeric="tabular-nums"
                          rounded="xs"
                          borderWidth="1px"
                          borderColor={{ base: 'violet.200', _dark: 'violet.800' }}
                          textTransform="none"
                        >
                          Prescrição: #{movimentacao.prescricao_id}
                        </Badge>
                      )}
                    </Stack>
                  </Flex>
                  <Flex mt={2} flexWrap="wrap" columnGap={4} rowGap={1} align="center" fontSize="xs" color={swissFgSecondary}>
                    <Text>
                      Prontuário:{' '}
                      <Text as="strong" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgPrimary}>
                        {paciente?.numero_prontuario || 'N/A'}
                      </Text>
                    </Text>
                    <Text>
                      Leito:{' '}
                      <Text as="strong" fontFamily="mono" color={swissFgPrimary}>
                        {textoLeito}
                      </Text>
                    </Text>
                    {movimentacao.atendimento && (
                      <Text>
                        Atendimento:{' '}
                        <Text as="strong" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgPrimary}>
                          {movimentacao.atendimento.num_ficha || movimentacao.atendimento.id}
                        </Text>
                      </Text>
                    )}
                    {movimentacao.prescricao?.profissional && (
                      <Text>
                        Prescrito por:{' '}
                        <Text as="strong" color={swissFgPrimary}>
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
                bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                borderWidth="1px"
                borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                rounded="sm"
                p={4}
                align="center"
                gap={4}
              >
                <Flex
                  w={10}
                  h={10}
                  bg={swissSurface}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  align="center"
                  justify="center"
                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:clipboard-list" width={20} height={20} />
                </Flex>
                <Box flex="1">
                  <Flex justify="space-between" align="flex-start" gap={2} flexWrap="wrap">
                    <Box>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.12em"
                        textTransform="uppercase"
                        color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                      >
                        Movimentação Gerada por Atendimento
                      </Text>
                      <Heading as="h3" fontSize="sm" fontWeight="700" color={swissFgPrimary} mt={0.5}>
                        {movimentacao.atendimento?.paciente?.nome || paciente?.nome || 'Atendimento Médico'}
                      </Heading>
                    </Box>
                    <Box textAlign="right">
                      <Badge
                        px={2}
                        py={0.5}
                        bg={swissSurface}
                        color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                        rounded="xs"
                        borderWidth="1px"
                        borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                        textTransform="none"
                      >
                        Num. Ficha: {movimentacao.atendimento?.num_ficha || movimentacao.atendimento_id || movimentacao.atendimento?.id}
                      </Badge>
                    </Box>
                  </Flex>
                  <Flex mt={2} flexWrap="wrap" columnGap={4} rowGap={1} align="center" fontSize="xs" color={swissFgSecondary}>
                    <Text>
                      Prontuário:{' '}
                      <Text as="strong" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgPrimary}>
                        {movimentacao.atendimento?.paciente?.numero_prontuario || paciente?.numero_prontuario || 'N/A'}
                      </Text>
                    </Text>
                    {movimentacao.atendimento?.profissional && (
                      <Text>
                        Profissional:{' '}
                        <Text as="strong" color={swissFgPrimary}>
                          {movimentacao.atendimento.profissional.nome}
                        </Text>
                      </Text>
                    )}
                    {movimentacao.atendimento?.especialidade && (
                      <Text>
                        Especialidade:{' '}
                        <Text as="strong" color={swissFgPrimary}>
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
              p={4}
              rounded="sm"
              bg={swissSubtle}
              borderWidth="1px"
              borderColor={swissBorder}
            >
              <Box>
                <HStack
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  gap={1.5}
                  mb={1}
                >
                  <Box color={swissAccent}>
                    <Icon icon="lucide:calendar" width={13} height={13} />
                  </Box>
                  <Text as="span">Data</Text>
                </HStack>
                <Text
                  fontSize="xs"
                  fontWeight="700"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  color={swissFgPrimary}
                >
                  {new Date(movimentacao.data_movimentacao).toLocaleString('pt-BR')}
                </Text>
              </Box>
              <Box>
                <HStack
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  gap={1.5}
                  mb={1}
                >
                  <Box color={swissAccent}>
                    <Icon icon="lucide:hash" width={13} height={13} />
                  </Box>
                  <Text as="span">Nota Fiscal</Text>
                </HStack>
                <Text
                  fontSize="xs"
                  fontWeight="700"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  color={swissFgPrimary}
                >
                  {movimentacao.numero_nota_fiscal || 'N/A'}
                </Text>
              </Box>
              <Box>
                <HStack
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  gap={1.5}
                  mb={1}
                >
                  <Box color={swissAccent}>
                    <Icon icon="lucide:user" width={13} height={13} />
                  </Box>
                  <Text as="span">Operador</Text>
                </HStack>
                <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                  {movimentacao.usuario?.nome}
                </Text>
              </Box>
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Tipo
                </Text>
                <HStack gap={1.5} flexWrap="wrap">
                  <Badge
                    px={2}
                    py={0.5}
                    bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={swissAccent}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    rounded="xs"
                    textTransform="uppercase"
                    letterSpacing="0.06em"
                  >
                    {movimentacao.tipo}
                  </Badge>
                  {movimentacao.tipo === TipoMovimentacao.ENTRADA && movimentacao.tipo_entrada && (
                    <Badge
                      px={2}
                      py={0.5}
                      bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' }}
                      color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                      borderWidth="1px"
                      borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      rounded="xs"
                      textTransform="uppercase"
                      letterSpacing="0.06em"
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
            <Box borderWidth="1px" borderColor={swissBorder} rounded="sm" overflow="hidden">
              <Table.Root size="sm">
                <Table.Header bg={swissSubtle}>
                  <Table.Row borderBottomWidth="1px" borderColor={swissBorder}>
                    <Table.ColumnHeader
                      px={4}
                      py={2.5}
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                    >
                      Produto
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={4}
                      py={2.5}
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                    >
                      Lote
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={4}
                      py={2.5}
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      textAlign="right"
                    >
                      Qtd
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={4}
                      py={2.5}
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      textAlign="right"
                    >
                      V. Unit
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={4}
                      py={2.5}
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      textAlign="right"
                    >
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
                        borderColor={swissBorder}
                        _hover={{ bg: swissSubtle }}
                        transition="background 0.15s"
                      >
                        <Table.Cell px={4} py={3}>
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {item.produto?.nome}
                          </Text>
                          <HStack gap={2} mt={0.5} flexWrap="wrap">
                            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} fontWeight="600">
                              {item.produto?.unidade?.sigla}
                            </Text>
                            {item.unidade_entrada && item.quantidade_embalagem && item.fator_conversao_entrada && (
                              <Badge
                                size="sm"
                                rounded="xs"
                                px={1.5}
                                bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' }}
                                color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                fontVariantNumeric="tabular-nums"
                                textTransform="none"
                              >
                                Emb.: {Number(item.quantidade_embalagem).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}{' '}
                                {item.unidade_entrada.sigla} ×{' '}
                                {Number(item.fator_conversao_entrada).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                              </Badge>
                            )}
                          </HStack>
                        </Table.Cell>
                        <Table.Cell
                          px={4}
                          py={3}
                          fontSize="xs"
                          fontWeight="600"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          color={swissFgSecondary}
                        >
                          {item.lote?.numero_lote || 'N/A'}
                        </Table.Cell>
                        <Table.Cell
                          px={4}
                          py={3}
                          textAlign="right"
                          fontSize="xs"
                          fontWeight="700"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          color={swissFgSecondary}
                        >
                          {item.quantidade}
                        </Table.Cell>
                        <Table.Cell
                          px={4}
                          py={3}
                          textAlign="right"
                          fontSize="xs"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          color={swissFgMuted}
                          fontWeight="500"
                        >
                          {formatarMoeda(valorUnitario)}
                        </Table.Cell>
                        <Table.Cell
                          px={4}
                          py={3}
                          textAlign="right"
                          fontSize="xs"
                          fontWeight="700"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          color={swissFgPrimary}
                        >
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

        {/* RODAPÉ EDITORIAL */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          justify="flex-end"
          align="center"
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            h="36px"
            px={5}
            bg={swissSurface}
            borderColor={swissBorder}
            color={swissFgSecondary}
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            rounded="sm"
            fontWeight="600"
            fontSize="xs"
            cursor="pointer"
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
