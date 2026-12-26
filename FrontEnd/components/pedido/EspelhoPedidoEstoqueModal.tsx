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
import { PedidoEstoque } from '@/types/estoque/estoque';
import { Icon } from '@iconify/react';

interface EspelhoPedidoEstoqueModalProps {
  isOpen: boolean;
  onClose: () => void;
  pedido: PedidoEstoque | null;
}

export function EspelhoPedidoEstoqueModal({ isOpen, onClose, pedido }: EspelhoPedidoEstoqueModalProps) {
  const componentRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Pedido_Estoque_${pedido?.codigo_pedido || new Date().getTime()}`,
  });

  const parseQtdClean = (val: any) => {
    if (!val && val !== 0) return 0;
    if (typeof val === 'number') return val;
    return Number(String(val).replace(',', '.'));
  };

  const formatarQuantidade = (valor: number | string | undefined) => {
    if (valor === undefined || valor === null) return '0';
    return parseQtdClean(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  };

  if (!isOpen || !pedido) return null;

  const internacao = pedido.internacao;
  const atendimento = pedido.atendimento;
  const paciente = internacao?.paciente || atendimento?.paciente;
  const textoLeito = internacao?.leito?.numero
    ? `${internacao.leito.numero} ${internacao.setor?.nome ? `- ${internacao.setor.nome}` : ''}`
    : 'N/A';

  const getDescricaoLocal = () => {
    if (pedido.setor) return pedido.setor.nome;
    if (pedido.internacao) {
      const nome = pedido.internacao.paciente?.nome || 'N/A';
      const prontuario = pedido.internacao.paciente?.numero_prontuario || 'N/A';
      const ficha = pedido.internacao?.num_ficha || pedido.internacao.id;
      const enf = pedido.internacao.setor?.nome || 'N/A';
      const leito = pedido.internacao.leito?.numero || 'N/A';
      return `INTERNAÇÃO: ${nome} (PRONT: ${prontuario}) - NUM. FICHA: ${ficha} - ENF: ${enf} / LEITO: ${leito}`;
    }
    if (pedido.atendimento || pedido.atendimento_id) {
      const nome = pedido.atendimento?.paciente?.nome || 'N/A';
      const prontuario = pedido.atendimento?.paciente?.numero_prontuario || 'N/A';
      const ficha = pedido.atendimento?.num_ficha || pedido.atendimento_id;
      return `ATENDIMENTO: ${nome} (PRONT: ${prontuario}) - NUM. FICHA: ${ficha}`;
    }
    return 'SETOR / DESTINO';
  };

  const textoOrigem = pedido.estoque_origem?.nome || 'ALMOXARIFADO DE ORIGEM';
  const textoDestino = getDescricaoLocal();
  const totalSolicitado = pedido.itens.reduce((acc, i) => acc + parseQtdClean(i.quantidade_solicitada), 0);
  const totalDevolvido = pedido.itens.reduce((acc, i) => acc + parseQtdClean(i.quantidade_devolvida), 0);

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
        inset={0}
        zIndex={100}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          rounded="md"
          shadow="xl"
          w="full"
          maxW="4xl"
          maxH="95vh"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Cabeçalho Editorial (Oculto na Impressão) */}
          <Flex
            px={6}
            py={4.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            justify="space-between"
            align="flex-start"
            gap={4}
            flexShrink={0}
            css={{ '@media print': { display: 'none' } }}
          >
            <Box minW={0}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={1}
              >
                ESPELHO DE REQUISIÇÃO • ESTOQUE
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Imprimir Pedido
              </Heading>
              <Text
                fontSize="xs"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                color="fg.muted"
                mt={0.5}
              >
                {pedido.codigo_pedido}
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
              color="fg.muted"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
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
            bg="bg.subtle"
            css={{ '@media print': { padding: 0, background: 'white' } }}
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
                borderColor="gray.200"
              >
                <CabecalhoInstituicao />

                {/* Topo do Espelho */}
                <Box textAlign="center" borderBottomWidth="2px" borderColor="black" pb={4} mb={6}>
                  <Heading as="h1" fontSize="2xl" fontWeight="bold" textTransform="uppercase" letterSpacing="tight" mb={1} color="black">
                    Requisição de Materiais / Pedido
                  </Heading>
                  <Text fontSize="sm" fontWeight="medium" textTransform="uppercase" mb={1} letterSpacing="widest" color="black">
                    Código: {pedido.codigo_pedido}
                  </Text>
                  <Text fontSize="0.625rem" color="black">
                    Documento de Solicitação Interna - {process.env.NEXT_PUBLIC_APP_NAME || 'SISTEMA DE GESTÃO'}
                  </Text>
                  <Text fontSize="0.625rem" mt={1} color="black">
                    Data da Solicitação: {new Date(pedido.criado_em).toLocaleString('pt-BR')}
                  </Text>
                </Box>

                {/* Informações de Origem/Destino */}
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
                    <strong>Status Atual:</strong>{' '}
                    <Box as="span" textTransform="uppercase">{pedido.status}</Box>
                  </Text>
                  <Text>
                    <strong>Solicitante:</strong>{' '}
                    <Box as="span" textTransform="uppercase">{pedido.usuario?.nome || 'N/A'}</Box>
                  </Text>
                  <GridItem colSpan={2}>
                    <Text>
                      <strong>Origem Solicitada:</strong>{' '}
                      <Box as="span" textTransform="uppercase">{textoOrigem}</Box>
                    </Text>
                  </GridItem>
                  <GridItem colSpan={2}>
                    <Text>
                      <strong>Destino:</strong>{' '}
                      <Box as="span" textTransform="uppercase">{textoDestino}</Box>
                    </Text>
                  </GridItem>
                </Grid>

                {internacao && (
                  <Box mb={6} borderWidth="2px" borderColor="black">
                    <Box
                      bg="gray.100"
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
                      GERADO POR INTERNAÇÃO
                    </Box>
                    <Grid templateColumns="repeat(2, 1fr)" rowGap={1} p={2} fontSize="0.6875rem" color="black">
                      <GridItem colSpan={2}>
                        <Text>
                          <strong>PACIENTE:</strong>{' '}
                          <Box as="span" textTransform="uppercase">{paciente?.nome || 'N/A'}</Box>
                        </Text>
                      </GridItem>
                      <Text>
                        <strong>PRONTUÁRIO:</strong>{' '}
                        <Box as="span" textTransform="uppercase">{paciente?.numero_prontuario || 'N/A'}</Box>
                      </Text>
                      <Text>
                        <strong>LEITO/ENF:</strong>{' '}
                        <Box as="span" textTransform="uppercase">{textoLeito}</Box>
                      </Text>
                      <Text>
                        <strong>NUM. FICHA:</strong>{' '}
                        <Box as="span" textTransform="uppercase">{internacao.num_ficha || internacao.id}</Box>
                      </Text>
                      {pedido.prescricao_id && (
                        <Text>
                          <strong>PRESCRIÇÃO:</strong>{' '}
                          <Box as="span" textTransform="uppercase">
                            #{pedido.prescricao_id}
                            {pedido.prescricao?.profissional ? ` - DR(A). ${pedido.prescricao.profissional.nome}` : ''}
                          </Box>
                        </Text>
                      )}
                    </Grid>
                  </Box>
                )}

                {!internacao && (pedido.atendimento_id || pedido.atendimento) && (
                  <Box mb={6} borderWidth="2px" borderColor="black">
                    <Box
                      bg="gray.100"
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
                          <strong>PACIENTE:</strong>{' '}
                          <Box as="span" textTransform="uppercase">{atendimento?.paciente?.nome || 'N/A'}</Box>
                        </Text>
                      </GridItem>
                      <Text>
                        <strong>PRONTUÁRIO:</strong>{' '}
                        <Box as="span" textTransform="uppercase">{atendimento?.paciente?.numero_prontuario || 'N/A'}</Box>
                      </Text>
                      <Text>
                        <strong>NUM. FICHA:</strong>{' '}
                        <Box as="span" textTransform="uppercase">{pedido.atendimento?.num_ficha || pedido.atendimento_id}</Box>
                      </Text>
                      {atendimento?.profissional && (
                        <Text>
                          <strong>PROFISSIONAL:</strong>{' '}
                          <Box as="span" textTransform="uppercase">{atendimento.profissional.nome}</Box>
                        </Text>
                      )}
                      {atendimento?.especialidade && (
                        <Text>
                          <strong>ESPECIALIDADE:</strong>{' '}
                          <Box as="span" textTransform="uppercase">{atendimento.especialidade.nome}</Box>
                        </Text>
                      )}
                    </Grid>
                  </Box>
                )}

                {pedido.observacao && (
                  <Box mb={6} p={3} borderWidth="1px" borderColor="gray.300" rounded="sm" bg="gray.50" fontSize="0.625rem" fontStyle="italic" color="black">
                    <strong>Observações:</strong> {pedido.observacao}
                  </Box>
                )}

                {/* Tabela de Itens */}
                <Table.Root size="sm" mb={6} bg="white" color="black">
                  <Table.Header>
                    <Table.Row borderBottomWidth="2px" borderColor="black" bg="transparent">
                      <Table.ColumnHeader py={2} px={0} w={8} fontSize="0.625rem" textTransform="uppercase" color="black" borderColor="black">
                        It.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} fontSize="0.625rem" textTransform="uppercase" color="black" borderColor="black">
                        Descrição do Material
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="center" w={12} fontSize="0.625rem" textTransform="uppercase" color="black" borderColor="black">
                        Un.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="right" w={24} fontSize="0.625rem" textTransform="uppercase" color="black" borderColor="black">
                        Qtd Solicitada
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="right" w={24} fontSize="0.625rem" textTransform="uppercase" color="black" borderColor="black">
                        Qtd Atendida
                      </Table.ColumnHeader>
                      <Table.ColumnHeader py={2} px={0} textAlign="right" w={24} fontSize="0.625rem" textTransform="uppercase" color="black" borderColor="black">
                        Qtd Devolvida
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body fontSize="0.625rem">
                    {pedido.itens.map((item, index) => (
                      <Table.Row key={item.id} borderBottomWidth="1px" borderColor="gray.200" bg="transparent">
                        <Table.Cell py={2} px={0} verticalAlign="top" color="black" borderColor="gray.200">
                          {index + 1}
                        </Table.Cell>
                        <Table.Cell py={2} px={0} verticalAlign="top" color="black" borderColor="gray.200">
                          <Box fontWeight="bold" textTransform="uppercase">
                            {item.produto?.nome}
                          </Box>
                          {item.dose_solicitada && item.tipo_dosagem && (
                            <Box fontWeight="bold" textTransform="uppercase" fontSize="0.5625rem" mt={0.5}>
                              * DOSE: {formatarQuantidade(item.dose_solicitada)} {item.tipo_dosagem.nome}
                            </Box>
                          )}
                          <Box fontSize="0.5rem" color="gray.500" mt={0.5}>
                            Cód: {String(item.produto_id).padStart(5, '0')}
                          </Box>
                        </Table.Cell>
                        <Table.Cell py={2} px={0} textAlign="center" textTransform="uppercase" verticalAlign="top" color="black" borderColor="gray.200">
                          {item.produto?.unidade?.sigla}
                        </Table.Cell>
                        <Table.Cell py={2} px={0} textAlign="right" fontWeight="bold" verticalAlign="top" color="black" borderColor="gray.200">
                          {formatarQuantidade(item.quantidade_solicitada)}
                        </Table.Cell>
                        <Table.Cell py={2} px={0} textAlign="right" borderLeftWidth="1px" borderLeftColor="gray.100" verticalAlign="top" color="black" borderColor="gray.200">
                          {Number(item.quantidade_atendida || 0) > 0 ? formatarQuantidade(item.quantidade_atendida) : '___'}
                        </Table.Cell>
                        <Table.Cell py={2} px={0} textAlign="right" borderLeftWidth="1px" borderLeftColor="gray.100" verticalAlign="top" color="black" borderColor="gray.200">
                          {Number(item.quantidade_devolvida || 0) > 0 ? formatarQuantidade(item.quantidade_devolvida) : '—'}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>

                {/* Rodapé de Totais */}
                <Flex direction="column" align="flex-end" gap={1} borderTopWidth="2px" borderColor="black" pt={4} color="black">
                  <HStack gap={10} fontSize="0.6875rem">
                    <Text>
                      Itens Solicitados: <strong>{pedido.itens.length}</strong>
                    </Text>
                    <Text>
                      Volume Total Solicitado: <strong>{formatarQuantidade(totalSolicitado)}</strong>
                    </Text>
                    {totalDevolvido > 0 && (
                      <Text>
                        Volume Devolvido: <strong>{formatarQuantidade(totalDevolvido)}</strong>
                      </Text>
                    )}
                  </HStack>
                </Flex>

                {/* Campo de Assinatura */}
                <Grid
                  mt={24}
                  templateColumns="repeat(2, 1fr)"
                  gap={12}
                  textAlign="center"
                  color="black"
                  css={{ breakInside: 'avoid' }}
                >
                  <Box>
                    <Box borderTopWidth="1px" borderColor="black" mx="auto" mb={1} />
                    <Text fontSize="0.625rem" textTransform="uppercase" fontWeight="bold">
                      Assinatura Solicitante
                    </Text>
                  </Box>
                  <Box>
                    <Box borderTopWidth="1px" borderColor="black" mx="auto" mb={1} />
                    <Text fontSize="0.625rem" textTransform="uppercase" fontWeight="bold">
                      Assinatura Responsável Entrega
                    </Text>
                  </Box>
                </Grid>

                <Text textAlign="center" fontSize="0.5rem" color="gray.400" mt={12}>
                  Impresso em: {new Date().toLocaleString('pt-BR')}
                </Text>
              </Box>
            </Flex>
          </Box>

          {/* Rodapé Editorial (Oculto na Impressão) */}
          <Flex
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            justify="space-between"
            align="center"
            gap={3}
            flexShrink={0}
            css={{ '@media print': { display: 'none' } }}
          >
            <Text
              fontSize="11px"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              color="fg.muted"
            >
              {pedido.itens.length} {pedido.itens.length === 1 ? 'item' : 'itens'} • Formato A4
            </Text>
            <HStack gap={2}>
              <Button
                type="button"
                variant="outline"
                h="36px"
                px={4}
                rounded="sm"
                bg="bg.surface"
                borderColor="border.subtle"
                fontSize="xs"
                fontWeight="600"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
                onClick={onClose}
              >
                Fechar
              </Button>
              <Button
                type="button"
                h="36px"
                px={5}
                rounded="sm"
                bg={{ base: 'brand.600', _dark: 'brand.500' }}
                _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                color="white"
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                gap={1.5}
                cursor="pointer"
                onClick={() => handlePrint()}
              >
                <Icon icon="lucide:printer" width={15} height={15} />
                Imprimir Pedido
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
