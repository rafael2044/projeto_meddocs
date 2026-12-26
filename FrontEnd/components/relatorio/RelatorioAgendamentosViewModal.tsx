'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useRef, useState } from 'react';
import { Box, Button, Dialog, Flex, Heading, IconButton, Portal, Table, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import type { RelatorioAgendamentos } from '@/types/relatorios/relatorios';
import { baixarPdfAgendamentos, colunasAgendamentos, dataPeriodoBr, linhasAgendamentos, resumoFiltrosAgendamentos } from '@/utils/relatorioAgendamentos';

export function RelatorioAgendamentosViewModal({ isOpen, onClose, dados }: {
  isOpen: boolean; onClose: () => void; dados: RelatorioAgendamentos | null;
}) {
  const { user } = useAuth();
  const documentoRef = useRef<HTMLDivElement>(null);
  const [salvando, setSalvando] = useState(false);
  const imprimir = useReactToPrint({
    contentRef: documentoRef,
    documentTitle: `Relatorio_Agendamentos_${dados?.periodo.inicio}_${dados?.periodo.fim}`,
    pageStyle: '@page { size: A4 landscape; margin: 10mm; } @media print { body { background: white; } thead { display: table-header-group; } tr { break-inside: avoid; } }',
  });
  if (!isOpen || !dados) return null;
  const linhas = linhasAgendamentos(dados);

  async function baixar() {
    if (!dados) return;
    setSalvando(true);
    try {
      await baixarPdfAgendamentos(dados, user?.nome || '');
      toast.success('Relatório salvo em PDF.');
    } catch {
      toast.error('Não foi possível salvar o relatório.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={({ open }) => { if (!open && !salvando) onClose(); }} closeOnInteractOutside={false} closeOnEscape={!salvando}>
      <Portal>
        <Dialog.Backdrop bg="blackAlpha.600" backdropFilter="blur(2px)" zIndex={1500} />
        <Dialog.Positioner zIndex={1500} p={4} display="flex" alignItems="center" justifyContent="center">
          <Dialog.Content w="full" maxW="7xl" maxH="90vh" display="flex" flexDirection="column" overflow="hidden" bg="bg.surface" color="fg.primary" borderWidth="1px" borderColor="border.subtle" borderTopWidth="2.5px" borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }} rounded="md" shadow="xl" style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
            <Flex px={6} py={4} justify="space-between" align="flex-start" gap={3} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
              <Box>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.18em" color={{ base: 'brand.600', _dark: 'brand.400' }}>AGENDA ASSISTENCIAL • MEDDOCS</Text>
                <Dialog.Title asChild><Heading fontSize="xl" fontWeight="700" letterSpacing="-0.02em" lineHeight={1.1} mt={1} style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Relatório de Agendamentos</Heading></Dialog.Title>
                <Dialog.Description fontSize="xs" color="fg.muted" mt={1}>Confira os resultados para imprimir ou salvar em PDF.</Dialog.Description>
              </Box>
              <IconButton aria-label="Fechar relatório" variant="ghost" rounded="sm" h="30px" minW="30px" disabled={salvando} onClick={onClose}><Icon icon="lucide:x" width={16} height={16} /></IconButton>
            </Flex>
            <Box flex={1} minH={0} overflow="auto" p={{ base: 3, md: 6 }} bg="bg.subtle">
              <Box ref={documentoRef} bg="white" color="black" p={6} minW="900px" _print={{ p: 0, minW: 0 }}>
                <CabecalhoInstituicao />

                <Heading as="h1" fontSize="xl" color="black" mb={2}>Relatório de Agendamentos</Heading>
                <Text fontSize="sm" mb={1}>Período: {dataPeriodoBr(dados.periodo.inicio)} a {dataPeriodoBr(dados.periodo.fim)}</Text>
                <Text fontSize="xs" mb={2}>{resumoFiltrosAgendamentos(dados)}</Text>
                <Flex justify="space-between" gap={3} fontSize="xs" mb={4}>
                  <Text fontWeight="700">Total de agendamentos: {dados.total_agendamentos}</Text>
                  <Text>Emitido em {new Date(dados.gerado_em).toLocaleString('pt-BR', { timeZone: dados.fuso_horario })}</Text>
                </Flex>
                <Table.Root size="sm" bg="white" color="black" fontSize="xs">
                  <Table.Header bg="gray.100"><Table.Row bg="gray.100">
                    {colunasAgendamentos.map((titulo) => <Table.ColumnHeader key={titulo} color="black" fontFamily="mono" fontSize="10px" textTransform="uppercase" p={2}>{titulo}</Table.ColumnHeader>)}
                  </Table.Row></Table.Header>
                  <Table.Body>
                    {linhas.map((linha, indice) => <Table.Row key={dados.agendamentos[indice].id} bg="white" breakInside="avoid">
                      {linha.map((valor, coluna) => <Table.Cell key={coluna} p={2} color="black" borderColor="gray.200" fontFamily={coluna === 1 || coluna === 2 ? 'mono' : undefined} fontVariantNumeric="tabular-nums">{valor}</Table.Cell>)}
                    </Table.Row>)}
                    {!linhas.length && <Table.Row bg="white"><Table.Cell colSpan={7} p={4} color="black">Nenhum agendamento encontrado para os filtros informados.</Table.Cell></Table.Row>}
                  </Table.Body>
                </Table.Root>
                <Text mt={4} fontSize="10px">Emitido por: {user?.nome}</Text>
              </Box>
            </Box>
            <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end" gap={2} flexWrap="wrap" flexShrink={0}>
              <Button h="36px" rounded="sm" variant="outline" onClick={onClose} disabled={salvando}>Fechar</Button>
              <Button h="36px" rounded="sm" variant="outline" onClick={() => imprimir()} disabled={salvando}><Icon icon="lucide:printer" width={16} height={16} />Imprimir</Button>
              <Button h="36px" rounded="sm" bg={{ base: 'brand.600', _dark: 'brand.500' }} color="white" _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }} loading={salvando} onClick={() => { void baixar(); }}><Icon icon="lucide:download" width={16} height={16} />Salvar PDF</Button>
            </Flex>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
