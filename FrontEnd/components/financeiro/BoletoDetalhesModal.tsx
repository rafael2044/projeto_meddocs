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
  chakra,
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
    <Box
      position="fixed"
      inset={0}
      zIndex={205}
      display="flex"
      alignItems="center"
      justifyContent="center"
      bg="blackAlpha.600"
      p={4}
      backdropFilter="blur(4px)"
      role="dialog"
      aria-modal="true"
      aria-label="Detalhes do boleto"
    >
      <Flex
        direction="column"
        maxH="94vh"
        w="full"
        maxW="3xl"
        overflow="hidden"
        rounded="2xl"
        bg="bg.surface"
        shadow="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        <Flex
          as="header"
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={5}
        >
          <Flex align="center" gap={3}>
            <Flex
              align="center"
              justify="center"
              rounded="lg"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              p={2}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:barcode" width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" size="lg" fontWeight="bold" color="fg.primary">
                Detalhes do boleto
              </Heading>
              <Text
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                color="fg.muted"
              >
                Documento {boleto.numero_documento}
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Fechar"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <Box flex={1} overflowY="auto" p={6}>
          <Stack gap={6}>
            <Box as="section">
              <Flex mb={4} align="center" justify="space-between">
                <Text
                  as="h3"
                  fontSize="10px"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="0.2em"
                  color="fg.muted"
                >
                  Informações do documento
                </Text>
                <Badge
                  colorPalette={statusColorPalette[boleto.status]}
                  variant="subtle"
                  rounded="lg"
                  px={2.5}
                  py={1}
                  fontSize="10px"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="wide"
                >
                  {boleto.status}
                </Badge>
              </Flex>

              <SimpleGrid
                columns={{ base: 1, sm: 2, md: 3 }}
                columnGap={6}
                rowGap={5}
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                p={5}
              >
                <Info label="Número do documento" value={boleto.numero_documento} />
                <Info label="Nosso número" value={boleto.nosso_numero} />
                <Info
                  label="Nota fiscal vinculada"
                  value={boleto.nota_fiscal_id ? `#${boleto.nota_fiscal_id}` : 'Boleto avulso'}
                />
                <Info label="Beneficiário" value={boleto.beneficiario_nome} />
                <Info label="CNPJ/CPF" value={boleto.beneficiario_cnpj_cpf} />
                <Info label="Emissão" value={date(boleto.data_emissao)} />
                <Info label="Vencimento" value={date(boleto.data_vencimento)} />
                <Info label="Valor" value={currency(boleto.valor)} strong />
                <Info label="Código de barras" value={boleto.codigo_barras} />
                <Info label="Data do pagamento" value={date(boleto.data_pagamento)} />
                <Info
                  label="Valor pago"
                  value={boleto.valor_pago == null ? 'Não informado' : currency(boleto.valor_pago)}
                  strong
                />
                <Box gridColumn={{ sm: 'span 2', md: 'span 3' }}>
                  <Info label="Observações" value={boleto.observacoes} />
                </Box>
              </SimpleGrid>
            </Box>

            <Box as="section">
              <Text
                as="h3"
                mb={4}
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="0.2em"
                color="fg.muted"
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

        <Flex
          as="footer"
          direction={{ base: 'column-reverse', sm: 'row' }}
          justify="flex-end"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={5}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px={5}
            py={2.5}
            fontSize="10px"
            fontWeight="black"
            textTransform="uppercase"
            letterSpacing="widest"
            color="fg.secondary"
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Box>
  );
}

function Info({ label, value, strong = false }: { label: string; value?: string; strong?: boolean }) {
  return (
    <Box minW={0}>
      <Text
        fontSize="10px"
        fontWeight="black"
        textTransform="uppercase"
        letterSpacing="wider"
        color="fg.muted"
      >
        {label}
      </Text>
      <Text
        mt={1}
        wordBreak="break-word"
        fontSize="sm"
        fontWeight={strong ? 'bold' : 'normal'}
        color={strong ? 'fg.primary' : 'fg.secondary'}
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
      rounded="xl"
      borderWidth="1px"
      borderStyle={name ? 'solid' : 'dashed'}
      borderColor="border.subtle"
      p={4}
    >
      <Flex align="flex-start" gap={3}>
        <Flex
          align="center"
          justify="center"
          rounded="lg"
          bg="bg.subtle"
          p={2}
          color={{ base: 'blue.600', _dark: 'blue.400' }}
        >
          <Icon icon={icon} width={20} height={20} />
        </Flex>
        <Box minW={0} flex={1}>
          <Text fontSize="sm" fontWeight="bold" color="fg.primary">
            {title}
          </Text>
          <Text mt={0.5} truncate fontSize="xs" color="fg.muted">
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
              variant="subtle"
              colorPalette="blue"
              onClick={onOpen}
              disabled={disabled}
              rounded="lg"
              px={3}
              py={2}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="wide"
            >
              <Icon icon="lucide:external-link" width={16} height={16} />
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
              rounded="lg"
              borderColor="border.subtle"
              color="fg.secondary"
            >
              <Icon icon="lucide:download" width={16} height={16} />
            </IconButton>
          </>
        )}
        <Can permission="boleto:atualizar">
          <chakra.label
            display="flex"
            flex={1}
            cursor={disabled ? 'not-allowed' : 'pointer'}
            alignItems="center"
            justifyContent="center"
            gap={1.5}
            rounded="lg"
            bg={{ base: 'slate.900', _dark: 'slate.700' }}
            px={3}
            py={2}
            fontSize="10px"
            fontWeight="black"
            textTransform="uppercase"
            letterSpacing="wide"
            color="white"
            transition="background 0.15s"
            opacity={disabled ? 0.5 : 1}
            pointerEvents={disabled ? 'none' : 'auto'}
            _hover={{ bg: { base: 'slate.700', _dark: 'slate.600' } }}
          >
            {uploading ? <Spinner size="xs" /> : <Icon icon="lucide:upload" width={16} height={16} />}
            {uploading ? 'Salvando...' : name ? 'Substituir' : 'Adicionar'}
            <chakra.input
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={onChange}
              disabled={disabled}
              position="absolute"
              w="1px"
              h="1px"
              p={0}
              m="-1px"
              overflow="hidden"
              clipPath="inset(50%)"
              whiteSpace="nowrap"
              borderWidth={0}
            />
          </chakra.label>
        </Can>
      </Flex>
    </Box>
  );
}
