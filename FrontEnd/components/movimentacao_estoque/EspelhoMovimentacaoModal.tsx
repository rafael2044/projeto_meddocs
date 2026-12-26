'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useRef } from 'react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Table,
  Text,
} from '@chakra-ui/react';
import { Internacao } from '@/types/internacao/internacao';
import { Icon } from '@iconify/react';

interface PacienteInternadoEspelho {
  internacao?: Internacao | null;
  internacao_id?: number;
  paciente_nome?: string;
  paciente_prontuario?: string | number;
  leito?: string;
  enfermaria?: string;
  data_internacao?: string;
  atendimento_id?: number;
  atendimento?: any;
  prescricao_id?: number;
  prescricao?: any;
}

interface EspelhoMovimentacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  dados: PacienteInternadoEspelho & {
    tipo: string;
    tipoEntrada?: string | null;
    dataMovimentacao: string;
    codigoPedido?: string;
    numeroNotaFiscal?: string;
    nomeSetor?: string;
    nomeFornecedor?: string;
    nomeEstoque?: string;
    nomeEstoqueOrigem?: string;
    nomeEstoqueDestino?: string;
    itens: any[];
    totalItens: number;
    totalQtd: number;
    valorTotalGeral: number;
  } | null;
}

export function EspelhoMovimentacaoModal({ isOpen, onClose, dados }: EspelhoMovimentacaoModalProps) {
  const componentRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Espelho_Estoque_${new Date().getTime()}`,
  });

  const parseNumber = (val: any): number => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const num = Number(String(val).replace(',', '.'));
    return isNaN(num) ? 0 : num;
  };

  const formatarMoeda = (valor: any) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(parseNumber(valor));
  };

  const formatarQuantidade = (valor: any) => {
    return parseNumber(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  };

  if (!isOpen || !dados) return null;

  const saidaDePrescricao = dados.tipo === 'SAIDA' && dados.prescricao_id != null;
  const internacao = dados.internacao;
  const atendimento = dados.atendimento;
  const pacienteNome = internacao?.paciente?.nome || atendimento?.paciente?.nome || dados.paciente_nome;
  const pacienteProntuario = internacao?.paciente?.numero_prontuario || atendimento?.paciente?.numero_prontuario || internacao?.paciente?.id || dados.paciente_prontuario;
  const leito = internacao?.leito?.numero || dados.leito;
  const enfermaria = internacao?.setor?.nome || dados.enfermaria;
  const dataInternacao = internacao?.data_internacao || dados.data_internacao;
  const internacaoId = internacao?.id || dados.internacao_id;
  const atendimentoId = atendimento?.id || dados.atendimento_id;

  const textoLeito = leito ? `${leito}${enfermaria ? ` - ${enfermaria}` : ''}` : 'N/A';

  const getDescricaoLocal = () => {
    if (dados.nomeSetor) return dados.nomeSetor;
    if (internacaoId) {
      return `INTERNAÇÃO: ${pacienteNome || 'N/A'} (PRONT: ${pacienteProntuario || 'N/A'}) - NUM. FICHA: ${internacao?.num_ficha || internacaoId} - ENF: ${enfermaria || 'N/A'} / LEITO: ${leito || 'N/A'}`;
    }
    if (atendimentoId) {
      return `ATENDIMENTO: ${pacienteNome || 'N/A'} (PRONT: ${pacienteProntuario || 'N/A'}) - NUM. FICHA: ${atendimento.num_ficha || atendimentoId}`;
    }
    return null;
  };

  const localDescricao = getDescricaoLocal();

  let textoOrigem = 'N/A';
  let textoDestino = 'N/A';

  if (dados.tipo === 'ENTRADA') {
    textoOrigem = dados.nomeFornecedor || 'Fornecedor (Avulso)';
    textoDestino = dados.nomeEstoqueDestino || dados.nomeEstoque || 'Estoque';
  } else if (dados.tipo === 'SAIDA') {
    textoOrigem = dados.nomeEstoqueOrigem || dados.nomeEstoque || 'Estoque';
    textoDestino = localDescricao || 'Setor (Avulso)';
  } else if (dados.tipo === 'TRANSFERENCIA') {
    textoOrigem = dados.nomeEstoqueOrigem || 'Almoxarifado de Origem';
    textoDestino = dados.nomeEstoqueDestino || 'Almoxarifado de Destino';
  } else if (dados.tipo === 'DEVOLUCAO') {
    textoOrigem = localDescricao || 'Setor (Origem da Devolução)';
    textoDestino = dados.nomeEstoqueDestino || dados.nomeEstoque || 'Estoque de Retorno';
  }

  const volumeTotalSeguro = dados.itens.reduce((acc, i) => acc + parseNumber(i.quantidade), 0);
  const valorTotalGeralSeguro = dados.itens.reduce((acc, i) => acc + parseNumber(i.valor_total), 0);

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  return (
    <>
      <style>
        {`
          @media print {
            @page { margin: 10mm; size: portrait; }
            body { background: white !important; -webkit-print-color-adjust: exact; }
            .print-area { width: 100% !important; max-width: none !important; padding: 0 !important; box-shadow: none !important; border: none !important; }
          }
        `}
      </style>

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
          maxH="95vh"
          overflow="hidden"
          borderWidth="1px"
          borderColor={swissBorder}
          borderTopWidth="2.5px"
          borderTopColor={swissAccent}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Cabeçalho Editorial (Oculto na Impressão) */}
          <Flex
            px={6}
            py={4.5}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            bg={swissSurface}
            justify="space-between"
            align="flex-start"
            gap={4}
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <Box minW={0}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
                mb={1}
              >
                CONFERÊNCIA DE ESTOQUE • MEDDOCS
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
                Espelho de Movimentação
              </Heading>
              <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} mt={0.5} fontVariantNumeric="tabular-nums">
                {dados.codigoPedido || dados.tipo}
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

          {/* Área de Visualização / Impressão */}
          <Box
            flex="1"
            overflowY="auto"
            p={8}
            bg={swissSubtle}
            _print={{ p: 0, bg: 'white' }}
          >
            <Flex justify="center" align="flex-start">
              <Box
                ref={componentRef}
                className="print-area"
                bg="white"
                w="full"
                maxW="3xl"
                p={10}
                shadow="sm"
                color="black"
                fontFamily="mono"
                fontSize="xs"
                borderWidth="1px"
                borderColor="slate.200"
              >
                <CabecalhoInstituicao />

                {/* Topo do Espelho */}
                <Box textAlign="center" borderBottomWidth="2px" borderColor="black" pb={4} mb={6}>
                  <Heading as="h1" fontSize="2xl" fontWeight="bold" textTransform="uppercase" letterSpacing="tighter" mb={1} color="black">
                    Espelho de Movimentação de Estoque
                  </Heading>
                  {dados.codigoPedido && (
                    <Text fontSize="sm" fontWeight="medium" textTransform="uppercase" mb={1} letterSpacing="widest" color="black">
                      Cod. da Movimentação: {dados.codigoPedido}
                    </Text>
                  )}
                  <Text fontSize="0.625rem" color="black">
                    Documento de Conferência Interna - {process.env.NEXT_PUBLIC_APP_NAME || 'ESTOQUE CLINICO'}
                  </Text>
                  <Text fontSize="0.625rem" mt={1} color="black">
                    Data do Registro: {new Date(dados.dataMovimentacao).toLocaleString('pt-BR')}
                  </Text>
                </Box>

                {/* Informações da Nota/Destino */}
                <Grid
                  templateColumns="repeat(2, 1fr)"
                  rowGap={2}
                  borderBottomWidth="1px"
                  borderColor="black"
                  pb={4}
                  mb={6}
                  fontSize="0.6875rem"
                  color="black"
                >
                  <Text>
                    <Text as="strong">Operação:</Text>{' '}
                    <Text as="span" textTransform="uppercase" fontWeight="bold">
                      {dados.tipo}
                      {dados.tipo === 'ENTRADA' && dados.tipoEntrada
                        ? ` (${dados.tipoEntrada === 'DOACAO' ? 'DOAÇÃO' : dados.tipoEntrada === 'EMPRESTIMO' ? 'EMPRÉSTIMO' : 'COMPRA'})`
                        : ''}
                    </Text>
                  </Text>
                  <Text>
                    <Text as="strong">Nº Documento/NF:</Text>{' '}
                    <Text as="span" textTransform="uppercase">
                      {dados.numeroNotaFiscal || 'N/A'}
                    </Text>
                  </Text>
                  <GridItem colSpan={2}>
                    <Text>
                      <Text as="strong">Origem:</Text>{' '}
                      <Text as="span" textTransform="uppercase">
                        {textoOrigem}
                      </Text>
                    </Text>
                  </GridItem>
                  <GridItem colSpan={2}>
                    <Text>
                      <Text as="strong">Destino:</Text>{' '}
                      <Text as="span" textTransform="uppercase">
                        {textoDestino}
                      </Text>
                    </Text>
                  </GridItem>
                </Grid>

                {internacaoId && (
                  <Box mb={6} borderWidth="2px" borderColor="black">
                    <Box
                      bg="gray.100"
                      _print={{ bg: 'gray.100' }}
                      borderBottomWidth="1px"
                      borderColor="black"
                      px={2}
                      py={1}
                      fontSize="0.625rem"
                      fontWeight="bold"
                      textTransform="uppercase"
                      letterSpacing="widest"
                      color="black"
                    >
                      GERADOR POR INTERNAÇÃO
                    </Box>
                    <Grid templateColumns="repeat(2, 1fr)" rowGap={1} p={2} fontSize="0.6875rem" color="black">
                      <GridItem colSpan={2}>
                        <Text>
                          <Text as="strong">PACIENTE:</Text>{' '}
                          <Text as="span" textTransform="uppercase">
                            {pacienteNome || 'N/A'}
                          </Text>
                        </Text>
                      </GridItem>
                      <Text>
                        <Text as="strong">PRONTUÁRIO:</Text>{' '}
                        <Text as="span" textTransform="uppercase">
                          {pacienteProntuario || 'N/A'}
                        </Text>
                      </Text>
                      <Text>
                        <Text as="strong">LEITO/ENF:</Text>{' '}
                        <Text as="span" textTransform="uppercase">
                          {textoLeito}
                        </Text>
                      </Text>
                      <Text>
                        <Text as="strong">NUM. FICHA:</Text>{' '}
                        <Text as="span" textTransform="uppercase">
                          {internacao?.num_ficha || internacaoId}
                        </Text>
                      </Text>
                      {atendimentoId && (
                        <Text>
                          <Text as="strong">NUM. FICHA ATENDIMENTO:</Text>{' '}
                          <Text as="span" textTransform="uppercase">
                            {atendimento.num_ficha || atendimentoId}
                          </Text>
                        </Text>
                      )}
                      {dados.prescricao_id && (
                        <Text>
                          <Text as="strong">PRESCRIÇÃO:</Text>{' '}
                          <Text as="span" textTransform="uppercase">
                            #{dados.prescricao_id}
                            {dados.prescricao?.profissional ? ` - DR(A). ${dados.prescricao.profissional.nome}` : ''}
                          </Text>
                        </Text>
                      )}
                      <Text>
                        <Text as="strong">DATA INTERNAÇÃO:</Text>{' '}
                        <Text as="span" textTransform="uppercase">
                          {dataInternacao ? new Date(dataInternacao).toLocaleDateString('pt-BR') : 'N/A'}
                        </Text>
                      </Text>
                    </Grid>
                  </Box>
                )}

                {!internacaoId && atendimentoId && (
                  <Box mb={6} borderWidth="2px" borderColor="black">
                    <Box
                      bg="gray.100"
                      _print={{ bg: 'gray.100' }}
                      borderBottomWidth="1px"
                      borderColor="black"
                      px={2}
                      py={1}
                      fontSize="0.625rem"
                      fontWeight="bold"
                      textTransform="uppercase"
                      letterSpacing="widest"
                      color="black"
                    >
                      GERADO POR ATENDIMENTO
                    </Box>
                    <Grid templateColumns="repeat(2, 1fr)" rowGap={1} p={2} fontSize="0.6875rem" color="black">
                      <GridItem colSpan={2}>
                        <Text>
                          <Text as="strong">PACIENTE:</Text>{' '}
                          <Text as="span" textTransform="uppercase">
                            {pacienteNome || 'N/A'}
                          </Text>
                        </Text>
                      </GridItem>
                      <Text>
                        <Text as="strong">PRONTUÁRIO:</Text>{' '}
                        <Text as="span" textTransform="uppercase">
                          {pacienteProntuario || 'N/A'}
                        </Text>
                      </Text>
                      <Text>
                        <Text as="strong">NUM. FICHA:</Text>{' '}
                        <Text as="span" textTransform="uppercase">
                          {atendimento.num_ficha || atendimentoId}
                        </Text>
                      </Text>
                      {atendimento?.profissional && (
                        <Text>
                          <Text as="strong">PROFISSIONAL:</Text>{' '}
                          <Text as="span" textTransform="uppercase">
                            {atendimento.profissional.nome}
                          </Text>
                        </Text>
                      )}
                      {atendimento?.especialidade && (
                        <Text>
                          <Text as="strong">ESPECIALIDADE:</Text>{' '}
                          <Text as="span" textTransform="uppercase">
                            {atendimento.especialidade.nome}
                          </Text>
                        </Text>
                      )}
                    </Grid>
                  </Box>
                )}

                {/* Tabela de Itens */}
                <Table.Root size="sm" mb={6} bg="transparent" color="black">
                  <Table.Header>
                    <Table.Row borderBottomWidth="2px" borderColor="black" fontSize="0.625rem" textTransform="uppercase" bg="transparent">
                      <Table.ColumnHeader py={2} px={0} w={8} color="black" fontWeight="bold" borderColor="black">
                        It.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} color="black" fontWeight="bold" borderColor="black">
                        Descrição do Material
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="center" w={12} color="black" fontWeight="bold" borderColor="black">
                        Un.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="right" w={16} color="black" fontWeight="bold" borderColor="black">
                        Qtd
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="right" w={24} color="black" fontWeight="bold" borderColor="black">
                        V. Unit
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="right" w={24} color="black" fontWeight="bold" borderColor="black">
                        V. Total
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body fontSize="0.625rem">
                    {dados.itens.map((item, index) => {
                      const loteDisplay = item.numero_lote_display || item.numero_lote || item.lote?.numero_lote;
                      const quantidade = parseNumber(item.quantidade);
                      const valorUnitario = saidaDePrescricao && quantidade > 0 && item.valor_total != null
                        ? parseNumber(item.valor_total) / quantidade
                        : item.valor_unitario;

                      const nomeDosagem = item.tipo_dosagem_nome || item.tipo_dosagem?.nome;
                      const unidadeArmazenamento = item.produto?.unidade?.sigla || item.unidade || 'UN';
                      const unidadeDispensacao = unidadeArmazenamento;

                      let unidadeExibicao = item.produto_unidade || 'UN';

                      if (saidaDePrescricao) {
                        unidadeExibicao = unidadeDispensacao;
                      } else if (nomeDosagem) {
                        unidadeExibicao = nomeDosagem;
                      } else if (dados.tipo === 'ENTRADA') {
                        unidadeExibicao = unidadeArmazenamento;
                      } else {
                        unidadeExibicao = unidadeDispensacao;
                      }

                      return (
                        <Table.Row key={item.id_temp || index} borderBottomWidth="1px" borderColor="gray.200" bg="transparent">
                          <Table.Cell py={2} px={0} verticalAlign="top" color="black">
                            {index + 1}
                          </Table.Cell>
                          <Table.Cell py={2} px={0} verticalAlign="top" color="black">
                            <Box fontWeight="bold" textTransform="uppercase">
                              {item.produto_nome || item.produto?.nome}
                            </Box>

                            {item.dose_solicitada && nomeDosagem && (
                              <Box fontWeight="bold" textTransform="uppercase" fontSize="0.5625rem" mt={0.5}>
                                * DOSE: {formatarQuantidade(item.dose_solicitada)} {nomeDosagem}
                              </Box>
                            )}

                            {(item.unidade_entrada?.sigla || item.unidade_entrada_sigla) &&
                              item.quantidade_embalagem &&
                              item.fator_conversao_entrada && (
                                <Box fontWeight="semibold" textTransform="uppercase" fontSize="0.5625rem" color="gray.700" mt={0.5}>
                                  EMB: {formatarQuantidade(item.quantidade_embalagem)}{' '}
                                  {item.unidade_entrada?.sigla || item.unidade_entrada_sigla} ×{' '}
                                  {formatarQuantidade(item.fator_conversao_entrada)}
                                </Box>
                              )}

                            <HStack fontSize="0.5rem" color="gray.500" gap={2} mt={0.5}>
                              <Text as="span">Cód: {String(item.produto_id).padStart(5, '0')}</Text>
                              {loteDisplay && (
                                <Text as="span" fontWeight="bold" color="gray.700" borderLeftWidth="1px" borderColor="gray.300" pl={2}>
                                  LOTE: {loteDisplay}
                                </Text>
                              )}
                            </HStack>
                          </Table.Cell>
                          <Table.Cell py={2} px={0} textAlign="center" textTransform="uppercase" verticalAlign="top" color="black">
                            {unidadeExibicao}
                          </Table.Cell>
                          <Table.Cell py={2} px={0} textAlign="right" fontWeight="bold" verticalAlign="top" color="black">
                            {formatarQuantidade(item.quantidade)}
                          </Table.Cell>
                          <Table.Cell py={2} px={0} textAlign="right" verticalAlign="top" color="black">
                            {formatarMoeda(valorUnitario)}
                          </Table.Cell>
                          <Table.Cell py={2} px={0} textAlign="right" fontWeight="bold" verticalAlign="top" color="black">
                            {formatarMoeda(item.valor_total)}
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>

                {/* Rodapé de Totais */}
                <Flex direction="column" align="flex-end" gap={1} borderTopWidth="2px" borderColor="black" pt={4} color="black">
                  <HStack gap={10} fontSize="0.6875rem">
                    <Text>
                      Itens Diferentes: <Text as="strong">{dados.totalItens}</Text>
                    </Text>
                    <Text>
                      Volume Total: <Text as="strong">{formatarQuantidade(volumeTotalSeguro)}</Text>
                    </Text>
                  </HStack>
                  <Text fontSize="lg" fontWeight="black" mt={2}>
                    VALOR TOTAL: {formatarMoeda(valorTotalGeralSeguro)}
                  </Text>
                </Flex>

                {/* Campo de Assinatura */}
                <Box mt={24} textAlign="center" breakInside="avoid" color="black">
                  <Box w={72} borderTopWidth="1px" borderColor="black" mx="auto" mb={1} />
                  <Text fontSize="0.625rem" textTransform="uppercase" fontWeight="bold">
                    Assinatura do Recebedor / Responsável
                  </Text>
                  <Text fontSize="0.5rem" color="gray.400" mt={1}>
                    Impresso em: {new Date().toLocaleString('pt-BR')}
                  </Text>
                </Box>
              </Box>
            </Flex>
          </Box>

          {/* Botões de Ação do Modal (Ocultos na Impressão) */}
          <Flex
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            justify="flex-end"
            align="center"
            gap={2}
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              h="36px"
              px={4}
              bg={swissSurface}
              borderColor={swissBorder}
              color={swissFgSecondary}
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              rounded="sm"
              fontWeight="600"
              fontSize="xs"
              cursor="pointer"
            >
              Fechar sem Imprimir
            </Button>
            <Button
              type="button"
              onClick={() => handlePrint()}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              rounded="sm"
              gap={1.5}
              cursor="pointer"
            >
              <Icon icon="lucide:printer" width={14} height={14} />
              <Text as="span">Imprimir Documento</Text>
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
