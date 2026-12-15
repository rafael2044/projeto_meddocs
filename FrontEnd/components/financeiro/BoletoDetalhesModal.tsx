'use client';

import { ChangeEvent, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  FileUpload,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { boletoService } from '@/services/financeiroDocumentoService';
import { Boleto, StatusBoleto } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';

const statusColorPalette: Record<StatusBoleto, 'amber' | 'emerald' | 'red' | 'slate'> = {
  PENDENTE: 'amber',
  PAGO: 'emerald',
  VENCIDO: 'red',
  CANCELADO: 'slate',
};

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

const currency = (value?: number) =>
  value == null
    ? 'Não informado'
    : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const date = (value?: string) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR') : 'Não informado';

export function BoletoDetalhesModal({
  boleto,
  onClose,
  onUpdated,
}: {
  boleto: Boleto | null;
  onClose: () => void;
  onUpdated?: (boleto: Boleto) => void;
}) {
  const [uploading, setUploading] = useState<'boleto' | 'comprovante' | null>(null);
  if (!boleto) return null;

  async function openAttachment(receipt = false) {
    try {
      if (receipt) await boletoService.previewReceipt(boleto!.id);
      else await boletoService.preview(boleto!.id);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível abrir o arquivo.'));
    }
  }

  async function replaceAttachment(event: ChangeEvent<HTMLInputElement>, receipt = false) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(receipt ? 'comprovante' : 'boleto');
    try {
      const updated = receipt
        ? await boletoService.uploadReceipt(boleto!.id, file)
        : await boletoService.upload(boleto!.id, file);
      onUpdated?.(updated);
      toast.success(receipt ? 'Comprovante atualizado!' : 'Anexo do boleto atualizado!');
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          receipt ? 'Não foi possível salvar o comprovante.' : 'Não foi possível salvar o anexo do boleto.',
        ),
      );
    } finally {
      setUploading(null);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={205}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      role="dialog"
      aria-modal="true"
      aria-label="Detalhes do boleto"
    >
      <Flex
        direction="column"
        maxH="92vh"
        w="full"
        maxW="3xl"
        overflow="hidden"
        rounded="md"
        bg={swissSurface}
        shadow="xl"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          as="header"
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
              FINANCEIRO • DOCUMENTO BANCÁRIO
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
              Detalhes do boleto
            </Heading>
            <Text
              fontSize="xs"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              color={swissFgMuted}
              mt={0.5}
            >
              Documento {boleto.numero_documento}
            </Text>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            onClick={onClose}
            aria-label="Fechar"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={6}>
            <Box as="section">
              <Flex mb={3} align="center" justify="space-between" gap={3}>
                <Text
                  as="h3"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.14em"
                  color={swissFgMuted}
                >
                  Informações do documento
                </Text>
                <Badge
                  colorPalette={statusColorPalette[boleto.status]}
                  variant="subtle"
                  rounded="sm"
                  px={2.5}
                  py={0.5}
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                >
                  {boleto.status}
                </Badge>
              </Flex>

              <SimpleGrid
                columns={{ base: 1, sm: 2, md: 3 }}
                columnGap={6}
                rowGap={4}
                rounded="sm"
                borderWidth="1px"
                borderColor={swissBorder}
                bg={swissSubtle}
                p={5}
              >
                <Info label="Número do documento" value={boleto.numero_documento} mono />
                <Info label="Nosso número" value={boleto.nosso_numero} mono />
                <Info
                  label="Nota fiscal vinculada"
                  value={boleto.nota_fiscal_id ? `#${boleto.nota_fiscal_id}` : 'Boleto avulso'}
                  mono={Boolean(boleto.nota_fiscal_id)}
                />
                <Info label="Beneficiário" value={boleto.beneficiario_nome} />
                <Info label="CNPJ/CPF" value={boleto.beneficiario_cnpj_cpf} mono />
                <Info label="Emissão" value={date(boleto.data_emissao)} mono />
                <Info label="Vencimento" value={date(boleto.data_vencimento)} mono />
                <Info label="Valor" value={currency(boleto.valor)} strong mono />
                <Info label="Código de barras" value={boleto.codigo_barras} mono />
                <Info label="Data do pagamento" value={date(boleto.data_pagamento)} mono />
                <Info
                  label="Valor pago"
                  value={boleto.valor_pago == null ? 'Não informado' : currency(boleto.valor_pago)}
                  strong
                  mono
                />
                <Box gridColumn={{ sm: 'span 2', md: 'span 3' }}>
                  <Info label="Observações" value={boleto.observacoes} />
                </Box>
              </SimpleGrid>
            </Box>

            <Box as="section">
              <Text
                as="h3"
                mb={3}
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.14em"
                color={swissFgMuted}
              >
                Arquivos anexados
              </Text>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                <Attachment
                  title="Arquivo do boleto"
                  name={boleto.anexo_nome_original}
                  icon="lucide:file-text"
                  onOpen={() => openAttachment(false)}
                  onDownload={
                    boleto.anexo_nome_original
                      ? () => boletoService.download(boleto.id, boleto.anexo_nome_original!)
                      : undefined
                  }
                  onChange={(event) => replaceAttachment(event, false)}
                  uploading={uploading === 'boleto'}
                  disabled={uploading !== null}
                />
                <Attachment
                  title="Comprovante de pagamento"
                  name={boleto.comprovante_nome_original}
                  icon="lucide:file-check-2"
                  onOpen={() => openAttachment(true)}
                  onDownload={
                    boleto.comprovante_nome_original
                      ? () => boletoService.downloadReceipt(boleto.id, boleto.comprovante_nome_original!)
                      : undefined
                  }
                  onChange={(event) => replaceAttachment(event, true)}
                  uploading={uploading === 'comprovante'}
                  disabled={uploading !== null}
                />
              </SimpleGrid>
            </Box>
          </Stack>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          as="footer"
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify="flex-end"
          gap={2}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            h="36px"
            px={4}
            rounded="sm"
            bg={swissSurface}
            borderColor={swissBorder}
            fontSize="xs"
            fontWeight="600"
            color={swissFgSecondary}
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

function Info({
  label,
  value,
  strong = false,
  mono = false,
}: {
  label: string;
  value?: string;
  strong?: boolean;
  mono?: boolean;
}) {
  return (
    <Box minW={0}>
      <Text
        fontSize="10px"
        fontFamily="mono"
        fontWeight="700"
        textTransform="uppercase"
        letterSpacing="0.1em"
        color={swissFgMuted}
      >
        {label}
      </Text>
      <Text
        mt={1}
        wordBreak="break-word"
        fontSize="sm"
        fontFamily={mono ? 'mono' : undefined}
        fontVariantNumeric={mono ? 'tabular-nums' : undefined}
        fontWeight={strong ? '700' : '400'}
        color={strong ? swissFgPrimary : swissFgSecondary}
      >
        {value || 'Não informado'}
      </Text>
    </Box>
  );
}

function Attachment({
  title,
  name,
  icon,
  onOpen,
  onDownload,
  onChange,
  uploading,
  disabled,
}: {
  title: string;
  name?: string;
  icon: string;
  onOpen: () => void;
  onDownload?: () => void;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  uploading: boolean;
  disabled: boolean;
}) {
  return (
    <Box
      rounded="sm"
      borderWidth="1px"
      borderStyle={name ? 'solid' : 'dashed'}
      borderColor={swissBorder}
      bg={swissSubtle}
      p={4}
    >
      <Flex align="flex-start" gap={3}>
        <Flex
          align="center"
          justify="center"
          rounded="sm"
          bg={swissSurface}
          borderWidth="1px"
          borderColor={swissBorder}
          p={2}
          color={swissAccent}
          flexShrink={0}
        >
          <Icon icon={icon} width={18} height={18} />
        </Flex>
        <Box minW={0} flex={1}>
          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
            {title}
          </Text>
          <Text mt={0.5} truncate fontSize="xs" fontFamily="mono" color={swissFgMuted}>
            {name || 'Nenhum arquivo anexado'}
          </Text>
        </Box>
      </Flex>

      <Flex mt={4} flexWrap="wrap" gap={2}>
        {name && (
          <>
            <Button
              type="button"
              size="sm"
              flex={1}
              variant="outline"
              onClick={onOpen}
              disabled={disabled}
              h="32px"
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              px={3}
              fontSize="xs"
              fontWeight="600"
              color={swissFgPrimary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong }}
              gap={1.5}
            >
              <Icon icon="lucide:external-link" width={14} height={14} />
              Visualizar
            </Button>
            <IconButton
              type="button"
              size="sm"
              variant="outline"
              onClick={onDownload}
              disabled={disabled}
              title="Baixar arquivo"
              aria-label="Baixar arquivo"
              h="32px"
              w="32px"
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              <Icon icon="lucide:download" width={14} height={14} />
            </IconButton>
          </>
        )}
        <Can permission="boleto:atualizar">
          <FileUpload.Root
            maxFiles={1}
            accept={['application/pdf', 'image/jpeg', 'image/png', 'image/webp']}
            disabled={disabled}
            flex={1}
          >
            <FileUpload.HiddenInput onChange={onChange} />
            <FileUpload.Trigger asChild>
              <Button
                type="button"
                size="sm"
                w="full"
                h="32px"
                rounded="sm"
                bg={swissInk}
                px={3}
                fontSize="xs"
                fontWeight="600"
                color="white"
                disabled={disabled}
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                gap={1.5}
              >
                {uploading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:upload" width={14} height={14} />}
                {uploading ? 'Salvando...' : name ? 'Substituir' : 'Adicionar'}
              </Button>
            </FileUpload.Trigger>
          </FileUpload.Root>
        </Can>
      </Flex>
    </Box>
  );
}
