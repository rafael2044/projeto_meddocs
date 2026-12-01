'use client';

import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Stack,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
  FileUpload,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { BoletoFormModal } from '@/components/financeiro/BoletoFormModal';
import { BoletoDetalhesModal } from '@/components/financeiro/BoletoDetalhesModal';
import { boletoService, notaFiscalService } from '@/services/financeiroDocumentoService';
import { Boleto, NotaFiscal, StatusBoleto, StatusNotaFiscal } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';

const boletoStatusPalette: Record<StatusBoleto, string> = {
  PENDENTE: 'amber',
  PAGO: 'emerald',
  VENCIDO: 'red',
  CANCELADO: 'slate',
};

export default function NotaFiscalDetalhePage() {
  const id = Number(useParams().id);
  const router = useRouter();
  const [nota, setNota] = useState<NotaFiscal>();
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<Boleto | null>(null);
  const [updating, setUpdating] = useState(false);
  const [downloadingAttachment, setDownloadingAttachment] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);

  const load = useCallback(async () => setNota(await notaFiscalService.get(id)), [id]);

  useEffect(() => {
    let active = true;
    notaFiscalService.get(id).then((data) => {
      if (active) setNota(data);
    });
    return () => {
      active = false;
    };
  }, [id]);

  async function changeStatus(status: StatusNotaFiscal) {
    setUpdating(true);
    try {
      setNota(await notaFiscalService.update(id, { status }));
      toast.success('Status da nota atualizado!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao atualizar status.'));
    } finally {
      setUpdating(false);
    }
  }

  async function cancelNote() {
    if (
      !window.confirm(
        `Cancelar a nota fiscal ${nota?.numero}? Boletos e contas a pagar sem pagamentos também serão cancelados.`,
      )
    ) {
      return;
    }
    setUpdating(true);
    try {
      setNota(await notaFiscalService.cancel(id));
      toast.success('Nota fiscal cancelada!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível cancelar a nota fiscal.'));
    } finally {
      setUpdating(false);
    }
  }

  async function deleteNote() {
    if (!window.confirm(`Excluir definitivamente a nota fiscal ${nota?.numero}?`)) return;
    setUpdating(true);
    try {
      await notaFiscalService.remove(id);
      toast.success('Nota fiscal excluída!');
      router.push('/notas-fiscais');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir a nota fiscal.'));
    } finally {
      setUpdating(false);
    }
  }

  async function downloadAttachment() {
    if (!nota?.anexo_nome_original) return;
    setDownloadingAttachment(true);
    try {
      await notaFiscalService.download(nota.id, nota.anexo_nome_original);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível baixar o anexo da nota fiscal.'));
    } finally {
      setDownloadingAttachment(false);
    }
  }

  async function uploadAttachment(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploadingAttachment(true);
    try {
      setNota(await notaFiscalService.upload(nota!.id, file));
      toast.success(
        nota?.anexo_nome_original ? 'Anexo da nota fiscal substituído!' : 'Anexo adicionado à nota fiscal!',
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o anexo da nota fiscal.'));
    } finally {
      setUploadingAttachment(false);
    }
  }

  if (!nota) {
    return (
      <HStack gap={2.5} p={8} fontSize="sm" fontWeight="medium" color="fg.muted">
        <Box as="span" display="inline-flex" color="blue.600" animation="spin 1s linear infinite">
          <Icon icon="lucide:loader-circle" width={16} height={16} />
        </Box>
        <Text as="span">Carregando nota fiscal...</Text>
      </HStack>
    );
  }

  return (
    <ProtectedRoute permission="nota_fiscal:pagina">
      <Flex h="calc(100vh - 5.5rem)" minH={0} direction="column" gap={4} color="fg.primary">
        <Flex
          as="header"
          flexShrink={0}
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ lg: 'center' }}
          gap={4}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.50', _dark: 'blue.950' }}
              borderWidth="1px"
              borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:receipt-text" width={20} height={20} />
            </Flex>
            <Box>
              <Text fontSize="xs" fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                Nota fiscal
              </Text>
              <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                NF {nota.numero}
                {nota.serie ? ` · Série ${nota.serie}` : ''}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                {nota.emitente_nome}
              </Text>
            </Box>
          </HStack>

          <Flex direction={{ base: 'column', sm: 'row' }} wrap={{ sm: 'wrap' }} gap={2}>
            {nota.anexo_nome_original && (
              <Button
                type="button"
                variant="outline"
                onClick={downloadAttachment}
                disabled={downloadingAttachment}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                px={4}
                py={2.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                gap={2}
              >
                <Box
                  as="span"
                  display="inline-flex"
                  animation={downloadingAttachment ? 'spin 1s linear infinite' : undefined}
                >
                  <Icon icon={downloadingAttachment ? 'lucide:loader-circle' : 'lucide:download'} width={16} height={16} />
                </Box>
                {downloadingAttachment ? 'Baixando...' : 'Baixar anexo'}
              </Button>
            )}
            {!['PAGA', 'CANCELADA'].includes(nota.status) && (
              <Can permission="nota_fiscal:atualizar">
                <Button
                  type="button"
                  variant="subtle"
                  colorPalette="amber"
                  onClick={() => void cancelNote()}
                  disabled={updating}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                  px={4}
                  py={2.5}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  gap={2}
                >
                  <Icon icon="lucide:ban" width={16} height={16} />
                  Cancelar
                </Button>
              </Can>
            )}
            {nota.status === 'CANCELADA' && (
              <Can permission="nota_fiscal:excluir">
                <Button
                  type="button"
                  variant="subtle"
                  colorPalette="red"
                  onClick={() => void deleteNote()}
                  disabled={updating}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  px={4}
                  py={2.5}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  gap={2}
                >
                  <Icon icon="lucide:trash-2" width={16} height={16} />
                  Excluir
                </Button>
              </Can>
            )}
            <Can permission="boleto:criar">
              <Button
                type="button"
                onClick={() => setOpen(true)}
                colorPalette="blue"
                rounded="xl"
                px={5}
                py={2.5}
                h="auto"
                fontSize="sm"
                fontWeight="semibold"
                shadow="sm"
                gap={2}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Novo boleto
              </Button>
            </Can>
          </Flex>
        </Flex>

        <Box as="main" flex="1" overflowY="auto" pr={0.5}>
          <Stack gap={5}>
            <Grid
              as="section"
              gap={5}
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              p={5}
              shadow="xs"
              templateColumns={{ base: '1fr', md: 'repeat(4, 1fr)' }}
            >
              <chakra.label display="block">
                <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Status
                </Text>
                <Box mt={1.5}>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: "PENDENTE", label: "Pendente" }, { value: "RECEBIDA", label: "Recebida" }, { value: "PAGA", label: "Paga" }, ...(nota.status === 'CANCELADA' ? [{ value: "CANCELADA", label: "Cancelada" }] : [])] });
                    return (
                      <Select.Root collection={_col1} value={String((nota.status) ?? '') !== '' ? [String(nota.status)] : []} onValueChange={(details) => changeStatus((details.value[0] ?? '') as StatusNotaFiscal)} disabled={updating || nota.status === 'CANCELADA'} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" fontWeight="semibold" cursor="pointer">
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
                </Box>
              </chakra.label>
              <Info label="Emissão" value={new Date(`${nota.data_emissao}T00:00:00`).toLocaleDateString('pt-BR')} />
              <Info label="Tipo de material" value={nota.tipo_material?.nome || 'Não informado'} />
              <Info
                label="Valor total"
                value={Number(nota.valor_total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                strong
              />
              <Info label="Destinatário" value={nota.destinatario_nome || 'Não informado'} />
              <GridItem colSpan={{ base: 1, md: 3 }}>
                <Info label="Descrição" value={nota.observacoes || 'Sem descrição'} />
              </GridItem>
            </Grid>

            <Box
              as="section"
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              p={5}
              shadow="xs"
            >
              <HStack mb={4} gap={3}>
                <Flex
                  w={9}
                  h={9}
                  rounded="xl"
                  bg={{ base: 'blue.50', _dark: 'blue.950' }}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                  align="center"
                  justify="center"
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:paperclip" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
                    Anexo da nota fiscal
                  </Heading>
                  <Text fontSize="xs" color="fg.muted">
                    Documento original associado a esta nota
                  </Text>
                </Box>
              </HStack>

              <Flex
                direction={{ base: 'column', sm: 'row' }}
                justify="space-between"
                align={{ sm: 'center' }}
                gap={4}
                rounded="xl"
                borderWidth="1px"
                borderStyle={nota.anexo_nome_original ? 'solid' : 'dashed'}
                borderColor="border.subtle"
                bg={nota.anexo_nome_original ? 'bg.subtle' : 'transparent'}
                p={4}
              >
                <HStack minW={0} gap={3}>
                  <Flex
                    w={10}
                    h={10}
                    rounded="xl"
                    bg={{ base: 'blue.50', _dark: 'blue.950' }}
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                    align="center"
                    justify="center"
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    flexShrink={0}
                  >
                    <Icon icon={nota.anexo_nome_original ? 'lucide:file-text' : 'lucide:file-plus-2'} width={20} height={20} />
                  </Flex>
                  <Box minW={0}>
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      {nota.anexo_nome_original ? 'Arquivo anexado' : 'Sem anexo'}
                    </Text>
                    <Text truncate fontSize="sm" fontWeight="semibold" color="fg.primary" title={nota.anexo_nome_original}>
                      {nota.anexo_nome_original || 'Adicione o documento original da nota fiscal'}
                    </Text>
                  </Box>
                </HStack>

                <Flex direction={{ base: 'column', sm: 'row' }} gap={2}>
                  {nota.anexo_nome_original && (
                    <Button
                      type="button"
                      variant="outline"
                      flexShrink={0}
                      onClick={downloadAttachment}
                      disabled={downloadingAttachment || uploadingAttachment}
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      px={4}
                      py={2}
                      h="auto"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      gap={2}
                    >
                      <Box
                        as="span"
                        display="inline-flex"
                        animation={downloadingAttachment ? 'spin 1s linear infinite' : undefined}
                      >
                        <Icon
                          icon={downloadingAttachment ? 'lucide:loader-circle' : 'lucide:download'}
                          width={16}
                          height={16}
                        />
                      </Box>
                      {downloadingAttachment ? 'Baixando...' : 'Baixar'}
                    </Button>
                  )}
                  <Can permission="nota_fiscal:atualizar">
                    <FileUpload.Root
                      maxFiles={1}
                      accept={['application/pdf', 'image/jpeg', 'image/png', 'image/webp']}
                      disabled={uploadingAttachment}
                      w="auto"
                    >
                      <FileUpload.HiddenInput onChange={uploadAttachment} />
                      <FileUpload.Trigger asChild>
                        <Button
                          type="button"
                          size="sm"
                          flexShrink={0}
                          rounded="xl"
                          colorPalette="blue"
                          px={4}
                          fontSize="xs"
                          fontWeight="semibold"
                          shadow="xs"
                          disabled={uploadingAttachment}
                        >
                          <Box
                            as="span"
                            display="inline-flex"
                            animation={uploadingAttachment ? 'spin 1s linear infinite' : undefined}
                          >
                            <Icon
                              icon={uploadingAttachment ? 'lucide:loader-circle' : 'lucide:upload'}
                              width={16}
                              height={16}
                            />
                          </Box>
                          {uploadingAttachment ? 'Salvando...' : nota.anexo_nome_original ? 'Substituir' : 'Adicionar anexo'}
                        </Button>
                      </FileUpload.Trigger>
                    </FileUpload.Root>
                  </Can>
                </Flex>
              </Flex>
            </Box>

            <Box
              as="section"
              overflow="hidden"
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              shadow="xs"
            >
              <Flex
                align="center"
                justify="space-between"
                borderBottomWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={5}
                py={4}
              >
                <Box>
                  <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
                    Boletos relacionados
                  </Heading>
                  <Text fontSize="xs" color="fg.muted">
                    {nota.boletos?.length || 0} boleto(s) vinculado(s) à nota
                  </Text>
                </Box>
                <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  <Icon icon="lucide:barcode" width={20} height={20} />
                </Box>
              </Flex>

              {nota.boletos?.length ? (
                <Box overflowX="auto">
                  <Table.Root size="sm" whiteSpace="nowrap">
                    <Table.Header bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                      <Table.Row bg="transparent">
                        {['Documento', 'Beneficiário', 'Vencimento', 'Valor', 'Pago', 'Status', 'Ações'].map((label) => (
                          <Table.ColumnHeader
                            key={label}
                            px={5}
                            py={3.5}
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.muted"
                            textTransform="none"
                          >
                            {label}
                          </Table.ColumnHeader>
                        ))}
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {nota.boletos.map((boleto) => {
                        const palette = boletoStatusPalette[boleto.status];
                        return (
                          <Table.Row
                            key={boleto.id}
                            transition="background 0.15s"
                            _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}
                          >
                            <Table.Cell
                              px={5}
                              py={3.5}
                              fontSize="sm"
                              fontWeight="semibold"
                              color="fg.primary"
                              fontVariantNumeric="tabular-nums"
                              borderColor="border.subtle"
                            >
                              {boleto.numero_documento}
                            </Table.Cell>
                            <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" borderColor="border.subtle">
                              {boleto.beneficiario_nome}
                            </Table.Cell>
                            <Table.Cell
                              px={5}
                              py={3.5}
                              fontSize="sm"
                              color="fg.secondary"
                              fontVariantNumeric="tabular-nums"
                              borderColor="border.subtle"
                            >
                              {new Date(`${boleto.data_vencimento}T00:00:00`).toLocaleDateString('pt-BR')}
                            </Table.Cell>
                            <Table.Cell
                              px={5}
                              py={3.5}
                              fontSize="sm"
                              fontWeight="semibold"
                              color="fg.primary"
                              fontVariantNumeric="tabular-nums"
                              borderColor="border.subtle"
                            >
                              {Number(boleto.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </Table.Cell>
                            <Table.Cell
                              px={5}
                              py={3.5}
                              fontSize="sm"
                              fontWeight="semibold"
                              fontVariantNumeric="tabular-nums"
                              color={
                                Number(boleto.valor_pago) > 0
                                  ? { base: 'emerald.600', _dark: 'emerald.400' }
                                  : 'fg.muted'
                              }
                              borderColor="border.subtle"
                            >
                              {Number(boleto.valor_pago) > 0
                                ? Number(boleto.valor_pago).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                                : '—'}
                            </Table.Cell>
                            <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                              <Badge
                                colorPalette={palette}
                                variant="subtle"
                                rounded="full"
                                px={2.5}
                                py={0.5}
                                fontSize="xs"
                                fontWeight="semibold"
                                borderWidth="1px"
                                borderColor={{ base: `${palette}.200`, _dark: `${palette}.800` }}
                              >
                                {boleto.status}
                              </Badge>
                            </Table.Cell>
                            <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                              <HStack gap={1}>
                                <IconButton
                                  type="button"
                                  onClick={() => setViewing(boleto)}
                                  title="Visualizar boleto"
                                  aria-label={`Visualizar boleto ${boleto.numero_documento}`}
                                  variant="ghost"
                                  colorPalette="blue"
                                  size="sm"
                                  rounded="lg"
                                >
                                  <Icon icon="lucide:eye" width={16} height={16} />
                                </IconButton>
                                {boleto.anexo_nome_original && (
                                  <IconButton
                                    type="button"
                                    onClick={() => boletoService.download(boleto.id, boleto.anexo_nome_original!)}
                                    title="Baixar boleto"
                                    aria-label="Baixar boleto"
                                    variant="ghost"
                                    colorPalette="blue"
                                    size="sm"
                                    rounded="lg"
                                  >
                                    <Icon icon="lucide:paperclip" width={16} height={16} />
                                  </IconButton>
                                )}
                                {boleto.comprovante_nome_original && (
                                  <IconButton
                                    type="button"
                                    onClick={() =>
                                      boletoService.downloadReceipt(boleto.id, boleto.comprovante_nome_original!)
                                    }
                                    title="Baixar comprovante"
                                    aria-label="Baixar comprovante"
                                    variant="ghost"
                                    colorPalette="emerald"
                                    size="sm"
                                    rounded="lg"
                                  >
                                    <Icon icon="lucide:file-check-2" width={16} height={16} />
                                  </IconButton>
                                )}
                              </HStack>
                            </Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table.Body>
                  </Table.Root>
                </Box>
              ) : (
                <Box p={12} textAlign="center">
                  <Flex justify="center" mb={3} color="fg.muted" opacity={0.5}>
                    <Icon icon="lucide:barcode" width={32} height={32} />
                  </Flex>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.muted">
                    Nenhum boleto cadastrado nesta nota fiscal.
                  </Text>
                </Box>
              )}
            </Box>
          </Stack>
        </Box>
      </Flex>

      <BoletoFormModal open={open} onClose={() => setOpen(false)} onSaved={load} notaFiscalId={id} notaFiscal={nota} />
      <BoletoDetalhesModal
        boleto={viewing}
        onClose={() => setViewing(null)}
        onUpdated={(updated) => {
          setViewing(updated);
          load();
        }}
      />
    </ProtectedRoute>
  );
}

function Info({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <Box>
      <Text fontSize="xs" fontWeight="medium" color="fg.muted">
        {label}
      </Text>
      <Text
        mt={1}
        fontSize="sm"
        fontVariantNumeric="tabular-nums"
        fontWeight={strong ? 'bold' : 'medium'}
        color={strong ? 'fg.primary' : 'fg.secondary'}
      >
        {value}
      </Text>
    </Box>
  );
}
