'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Box,
  Button,
  FileUpload,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { CadastroAuxiliarModal } from '@/components/financeiro/CadastroAuxiliarModal';
import { configuracaoService } from '@/services/configuracaoService';
import { fornecedorService } from '@/services/fornecedorService';
import { notaFiscalService } from '@/services/financeiroDocumentoService';
import { ConfiguracaoClinica } from '@/types/core/configuracao';
import { Fornecedor } from '@/types/estoque/fornecedor';
import { NotaFiscal, TipoMaterialNota } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCNPJ } from '@/utils/masks';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  onCreated?: (nota: NotaFiscal) => void;
}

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

const inputStyles = {
  w: 'full',
  h: '38px',
  rounded: 'sm',
  borderWidth: '1px',
  borderColor: swissBorder,
  bg: swissSurface,
  color: swissFgPrimary,
  px: 3,
  fontSize: 'sm',
  outline: 'none',
  _focus: {
    borderColor: swissBorderStrong,
    boxShadow: 'none',
  },
} as const;

const labelStyles = {
  mb: 1.5,
  display: 'block',
  fontSize: '10px',
  fontFamily: 'mono',
  fontWeight: '700',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.1em',
  color: swissFgMuted,
} as const;

export function NotaFiscalFormModal({ open, onClose, onSaved, onCreated }: Props) {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [tipos, setTipos] = useState<TipoMaterialNota[]>([]);
  const [clinica, setClinica] = useState<ConfiguracaoClinica | null>(null);
  const [fornecedorId, setFornecedorId] = useState('');
  const [tipoId, setTipoId] = useState('');
  const [novoTipo, setNovoTipo] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([
      fornecedorService.lists(0, 500, undefined, undefined, true),
      notaFiscalService.listMaterialTypes(),
      configuracaoService.obterClinica(),
    ])
      .then(([fornecedoresResponse, tiposResponse, clinicaResponse]) => {
        setFornecedores(fornecedoresResponse.dados);
        setTipos(tiposResponse);
        setClinica(clinicaResponse);
        setError('');
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Não foi possível carregar os dados do formulário.')));
  }, [open]);

  if (!open) return null;
  const fornecedor = fornecedores.find((item) => item.id === Number(fornecedorId));
  const clinicaConfigurada = Boolean(clinica?.razao_social && clinica?.cnpj);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clinicaConfigurada || !clinica) {
      setError('Cadastre a razão social e o CNPJ da clínica em Configurações antes de incluir uma nota fiscal.');
      return;
    }
    if (!fornecedorId || !fornecedor) {
      setError('Selecione o fornecedor.');
      return;
    }
    if (!tipoId) {
      setError('Selecione o tipo de material.');
      return;
    }

    setSaving(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const number = (key: string) => Number(form.get(key) || 0);

    try {
      let nota = await notaFiscalService.create({
        numero: String(form.get('numero')),
        serie: String(form.get('serie') || '') || undefined,
        fornecedor_id: Number(fornecedorId),
        emitente_nome: fornecedor.razao_social,
        emitente_cnpj_cpf: fornecedor.cnpj,
        destinatario_nome: clinica.razao_social,
        destinatario_cnpj_cpf: clinica.cnpj,
        tipo_material_id: Number(tipoId),
        chave_acesso: String(form.get('chave_acesso') || '') || undefined,
        data_emissao: String(form.get('data_emissao')),
        valor_produtos: number('valor_produtos'),
        valor_total: number('valor_total'),
        valor_desconto: number('valor_desconto'),
        valor_impostos: number('valor_impostos'),
        valor_frete: 0,
        status: 'PENDENTE',
        observacoes: String(form.get('observacoes') || '') || undefined,
      });
      const file = form.get('arquivo');
      if (file instanceof File && file.size) nota = await notaFiscalService.upload(nota.id, file);
      toast.success('Nota fiscal cadastrada!');
      onCreated?.(nota);
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao cadastrar nota fiscal.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={200}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
      >
        <Flex
          bg={swissSurface}
          borderWidth="1px"
          borderColor={swissBorder}
          borderTopWidth="2.5px"
          borderTopColor={swissAccent}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="3xl"
          direction="column"
          overflow="hidden"
          maxH="90vh"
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
                DOCUMENTOS FISCAIS • MEDDOCS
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
                Nova Nota Fiscal
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Documento de entrada, participantes e composição de valores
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
            {error && (
              <HStack
                role="alert"
                mb={5}
                px={3.5}
                py={2.5}
                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                rounded="sm"
                fontSize="xs"
                gap={2.5}
              >
                <Box flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                </Box>
                <Text fontWeight="medium">{error}</Text>
              </HStack>
            )}

            {!clinicaConfigurada && clinica && (
              <HStack
                mb={5}
                px={3.5}
                py={2.5}
                align="flex-start"
                bg={{ base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.12)' }}
                color={{ base: 'amber.800', _dark: 'amber.200' }}
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'rgba(245, 158, 11, 0.3)' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'amber.600', _dark: 'amber.400' }}
                rounded="sm"
                fontSize="xs"
                gap={2.5}
              >
                <Box mt={0.5} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:hospital" width={15} height={15} />
                </Box>
                <Text>
                  Os dados do destinatário ainda não estão configurados. Acesse{' '}
                  <Text as="b" fontWeight="700">
                    Configurações → Dados da Clínica
                  </Text>
                  .
                </Text>
              </HStack>
            )}

            <chakra.form id="nota-form" onSubmit={submit}>
              <Stack gap={6}>
                <Box as="section">
                  <SectionTitle icon="lucide:building-2" title="01 / Participantes" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Fornecedor <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      {(() => {
                        const _col1 = createListCollection({
                          items: [
                            { value: '', label: 'Selecione...' },
                            ...fornecedores.map((item) => ({
                              value: String(item.id),
                              label: String(item.razao_social),
                            })),
                          ],
                        });
                        return (
                          <Select.Root
                            collection={_col1}
                            value={[String(fornecedorId ?? '')]}
                            onValueChange={(details) => setFornecedorId(details.value[0] ?? '')}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                aria-required="true"
                                h="38px"
                                rounded="sm"
                                borderColor={swissBorder}
                                bg={swissSurface}
                                color={swissFgPrimary}
                                fontSize="sm"
                              >
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content
                                  bg={swissSurface}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  rounded="md"
                                  shadow="lg"
                                  p={1}
                                  maxH="240px"
                                  overflowY="auto"
                                >
                                  {_col1.items.map((item) => (
                                    <Select.Item
                                      key={item.value}
                                      item={item}
                                      rounded="sm"
                                      px={2.5}
                                      py={2}
                                      fontSize="sm"
                                      cursor="pointer"
                                      _highlighted={{
                                        bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                        color: { base: 'brand.700', _dark: 'brand.200' },
                                      }}
                                    >
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={swissAccent} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        );
                      })()}
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        CNPJ do fornecedor
                      </Text>
                      <Input
                        readOnly
                        value={fornecedor ? maskCNPJ(fornecedor.cnpj) : ''}
                        placeholder="—"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                        bg={swissSubtle}
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Destinatário
                      </Text>
                      <Input
                        readOnly
                        value={clinica?.razao_social || 'Configure os dados da clínica'}
                        {...inputStyles}
                        bg={swissSubtle}
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        CNPJ do destinatário
                      </Text>
                      <Input
                        readOnly
                        value={clinica?.cnpj ? maskCNPJ(clinica.cnpj) : 'Não configurado'}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                        bg={swissSubtle}
                      />
                    </Box>
                  </SimpleGrid>
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:file-text" title="02 / Dados fiscais" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Número da nota <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      <Input
                        required
                        name="numero"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Série (opcional)
                      </Text>
                      <Input
                        name="serie"
                        maxLength={10}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label">
                      <Flex mb={1.5} align="center" justify="space-between">
                        <Text
                          as="span"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                        >
                          Tipo de material <Box as="span" color={swissAccent}>*</Box>
                        </Text>
                        <chakra.button
                          type="button"
                          onClick={() => setNovoTipo(true)}
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.08em"
                          textTransform="uppercase"
                          color={swissAccent}
                          cursor="pointer"
                          bg="transparent"
                          border="none"
                          p={0}
                          _hover={{ textDecoration: 'underline' }}
                        >
                          <Icon icon="lucide:plus" width={11} height={11} />
                          Novo
                        </chakra.button>
                      </Flex>
                      {(() => {
                        const _col2 = createListCollection({
                          items: [
                            { value: '', label: 'Selecione...' },
                            ...tipos.map((item) => ({
                              value: String(item.id),
                              label: String(item.nome),
                            })),
                          ],
                        });
                        return (
                          <Select.Root
                            collection={_col2}
                            value={[String(tipoId ?? '')]}
                            onValueChange={(details) => setTipoId(details.value[0] ?? '')}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                aria-required="true"
                                h="38px"
                                rounded="sm"
                                borderColor={swissBorder}
                                bg={swissSurface}
                                color={swissFgPrimary}
                                fontSize="sm"
                              >
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content
                                  bg={swissSurface}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  rounded="md"
                                  shadow="lg"
                                  p={1}
                                  maxH="240px"
                                  overflowY="auto"
                                >
                                  {_col2.items.map((item) => (
                                    <Select.Item
                                      key={item.value}
                                      item={item}
                                      rounded="sm"
                                      px={2.5}
                                      py={2}
                                      fontSize="sm"
                                      cursor="pointer"
                                      _highlighted={{
                                        bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                        color: { base: 'brand.700', _dark: 'brand.200' },
                                      }}
                                    >
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={swissAccent} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        );
                      })()}
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Data de emissão <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      <Input
                        required
                        name="data_emissao"
                        type="date"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label" gridColumn={{ sm: 'span 2' }}>
                      <Text as="span" {...labelStyles}>
                        Chave de acesso (opcional)
                      </Text>
                      <Input
                        name="chave_acesso"
                        inputMode="numeric"
                        maxLength={44}
                        placeholder="44 dígitos da NF-e"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>
                  </SimpleGrid>
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:circle-dollar-sign" title="03 / Valores" />
                  <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
                    {(
                      [
                        ['valor_produtos', 'Valor', true],
                        ['valor_total', 'Valor total', true],
                        ['valor_desconto', 'Desconto', false],
                        ['valor_impostos', 'Imposto', false],
                      ] as const
                    ).map(([name, title, required]) => (
                      <Box as="label" key={name}>
                        <Text as="span" {...labelStyles}>
                          {title}{' '}
                          {required ? (
                            <Box as="span" color={swissAccent}>*</Box>
                          ) : (
                            '(opc.)'
                          )}
                        </Text>
                        <Input
                          required={required}
                          name={name}
                          type="number"
                          min="0"
                          step="0.01"
                          defaultValue={required ? undefined : 0}
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          {...inputStyles}
                        />
                      </Box>
                    ))}
                  </SimpleGrid>
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:paperclip" title="04 / Informações complementares" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Descrição (opcional)
                      </Text>
                      <Textarea
                        name="observacoes"
                        rows={3}
                        w="full"
                        rounded="sm"
                        borderWidth="1px"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        color={swissFgPrimary}
                        px={3}
                        py={2}
                        fontSize="sm"
                        outline="none"
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                      />
                    </Box>
                    <Box>
                      <Text as="span" {...labelStyles}>
                        Anexo (opcional)
                      </Text>
                      <FileUpload.Root
                        name="arquivo"
                        maxFiles={1}
                        accept={['application/pdf', 'image/jpeg', 'image/png', 'image/webp']}
                      >
                        <FileUpload.HiddenInput />
                        <FileUpload.Trigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            w="full"
                            h="38px"
                            justifyContent="flex-start"
                            rounded="sm"
                            borderColor={swissBorder}
                            bg={swissSubtle}
                            color={swissFgPrimary}
                            fontWeight="500"
                            fontSize="xs"
                            cursor="pointer"
                            _hover={{ borderColor: swissBorderStrong, bg: swissSurface }}
                          >
                            <Icon icon="lucide:upload" width={14} height={14} />
                            Selecionar arquivo (PDF ou imagem)
                          </Button>
                        </FileUpload.Trigger>
                        <FileUpload.List showSize clearable />
                      </FileUpload.Root>
                    </Box>
                  </SimpleGrid>
                </Box>
              </Stack>
            </chakra.form>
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
            justify="space-between"
            gap={3}
            flexShrink={0}
          >
            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
              * Campos obrigatórios
            </Text>
            <HStack gap={2}>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={saving}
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
                Cancelar
              </Button>
              <Button
                type="submit"
                form="nota-form"
                disabled={saving || !clinicaConfigurada}
                h="36px"
                px={5}
                bg={swissInk}
                _hover={{ bg: swissInkHover }}
                color="white"
                rounded="sm"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                gap={1.5}
                cursor="pointer"
              >
                {saving ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
                Cadastrar nota
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>

      <CadastroAuxiliarModal
        open={novoTipo}
        title="Tipo de material"
        onClose={() => setNovoTipo(false)}
        onSave={async (nome) => {
          const item = await notaFiscalService.createMaterialType(nome);
          setTipos((current) => [...current, item].sort((a, b) => a.nome.localeCompare(b.nome)));
          setTipoId(String(item.id));
          return item;
        }}
      />
    </>
  );
}

function SectionTitle({ icon, title }: { icon: string; title: string }) {
  return (
    <Flex
      as="h3"
      mb={3.5}
      pb={2}
      borderBottomWidth="1px"
      borderColor={swissBorder}
      align="center"
      gap={2}
      fontSize="10px"
      fontFamily="mono"
      fontWeight="700"
      textTransform="uppercase"
      letterSpacing="0.16em"
      color={swissFgMuted}
    >
      <Box as="span" color={swissAccent} display="inline-flex">
        <Icon icon={icon} width={13} height={13} />
      </Box>
      {title}
    </Flex>
  );
}
