'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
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
import { Can } from '@/components/Can';
import { BeneficiarioFinanceiroFormModal } from '@/components/financeiro/BeneficiarioFinanceiroFormModal';
import { beneficiarioFinanceiroService } from '@/services/beneficiarioFinanceiroService';
import { boletoService, notaFiscalService } from '@/services/financeiroDocumentoService';
import { contaPagarService } from '@/services/contaPagarService';
import { AuxiliaresFinanceiros } from '@/types/financeiro/contaPagar';
import { BeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';
import { NotaFiscal } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';
import { removerMascara } from '@/utils/masks';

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

export function BoletoFormModal({
  open,
  onClose,
  onSaved,
  notaFiscalId,
  notaFiscal,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  notaFiscalId?: number;
  notaFiscal?: NotaFiscal;
}) {
  const [notas, setNotas] = useState<NotaFiscal[]>([]);
  const [aux, setAux] = useState<AuxiliaresFinanceiros>({ categorias: [], centros_custo: [] });
  const [beneficiarios, setBeneficiarios] = useState<BeneficiarioFinanceiro[]>([]);
  const [beneficiarioId, setBeneficiarioId] = useState('');
  const [beneficiarioNome, setBeneficiarioNome] = useState('');
  const [beneficiarioDocumento, setBeneficiarioDocumento] = useState('');
  const [novoBeneficiario, setNovoBeneficiario] = useState(false);
  const [gerarConta, setGerarConta] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const requests: Promise<unknown>[] = [
      contaPagarService.auxiliaries().then(setAux),
      beneficiarioFinanceiroService
        .list()
        .then(setBeneficiarios)
        .catch(() => setBeneficiarios([])),
    ];
    if (!notaFiscalId) {
      requests.push(notaFiscalService.list({ limit: 500 }).then((response) => setNotas(response.dados)));
    }
    Promise.all(requests)
      .then(() => {
        setBeneficiarioId('');
        setBeneficiarioNome(notaFiscal?.fornecedor?.razao_social || notaFiscal?.emitente_nome || '');
        setBeneficiarioDocumento(notaFiscal?.fornecedor?.cnpj || notaFiscal?.emitente_cnpj_cpf || '');
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Não foi possível carregar os dados financeiros.')));
  }, [open, notaFiscalId, notaFiscal]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const number = (key: string) => Number(form.get(key) || 0);

    if (gerarConta && (!number('categoria_despesa_id') || !number('centro_custo_id'))) {
      setError('Selecione a categoria e o centro de custo para gerar a conta a pagar.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const boleto = await boletoService.create({
        nota_fiscal_id: notaFiscalId || number('nota_fiscal_id') || undefined,
        beneficiario_id: Number(beneficiarioId) || undefined,
        numero_documento: String(form.get('numero_documento')),
        nosso_numero: String(form.get('nosso_numero') || '') || undefined,
        beneficiario_nome: beneficiarioNome,
        beneficiario_cnpj_cpf: removerMascara(beneficiarioDocumento) || undefined,
        data_emissao: String(form.get('data_emissao') || '') || undefined,
        data_vencimento: String(form.get('data_vencimento')),
        valor: number('valor'),
        codigo_barras: String(form.get('codigo_barras') || '') || undefined,
        status: 'PENDENTE',
        juros: 0,
        multa: 0,
        desconto: 0,
        observacoes: String(form.get('observacoes') || '') || undefined,
        gerar_conta_pagar: gerarConta,
        categoria_despesa_id: gerarConta ? number('categoria_despesa_id') : undefined,
        centro_custo_id: gerarConta ? number('centro_custo_id') : undefined,
        competencia: gerarConta ? `${String(form.get('competencia'))}-01` : undefined,
      });
      const file = form.get('arquivo');
      if (file instanceof File && file.size) await boletoService.upload(boleto.id, file);
      toast.success(gerarConta ? 'Boleto e conta a pagar cadastrados!' : 'Boleto cadastrado!');
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao cadastrar boleto.'));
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
          maxW="2xl"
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
                FINANCEIRO • MEDDOCS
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
                Novo Boleto
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Cadastro de cobrança bancária e vínculo com contas a pagar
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

            <chakra.form id="boleto-form" onSubmit={submit}>
              <Stack gap={6}>
                <Box as="section">
                  <SectionTitle icon="lucide:file-text" title="01 / Documento e vínculo" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    {!notaFiscalId && (
                      <Box as="label" gridColumn={{ sm: 'span 2' }}>
                        <Text as="span" {...labelStyles}>
                          Nota fiscal (opcional)
                        </Text>
                        {(() => {
                          const _col1 = createListCollection({
                            items: [
                              { value: '', label: 'Boleto sem nota fiscal' },
                              ...notas.map((item) => ({
                                value: String(item.id),
                                label: `NF ${item.numero}${item.serie ? ` · Série ${item.serie}` : ''} — ${item.emitente_nome}`,
                              })),
                            ],
                          });
                          return (
                            <Select.Root
                              collection={_col1}
                              name="nota_fiscal_id"
                              positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                            >
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger
                                  h="38px"
                                  rounded="sm"
                                  borderColor={swissBorder}
                                  bg={swissSurface}
                                  color={swissFgPrimary}
                                  fontSize="sm"
                                >
                                  <Select.ValueText placeholder="Boleto sem nota fiscal" truncate />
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
                    )}

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Número do documento <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      <Input
                        required
                        name="numero_documento"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Nosso número (opcional)
                      </Text>
                      <Input
                        name="nosso_numero"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label" gridColumn={{ sm: 'span 2' }}>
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
                          Beneficiário cadastrado (opcional)
                        </Text>
                        <Can permission="beneficiario_financeiro:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setNovoBeneficiario(true)}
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
                        </Can>
                      </Flex>
                      {(() => {
                        const _col2 = createListCollection({
                          items: [
                            { value: '', label: 'Beneficiário avulso / fornecedor da nota' },
                            ...beneficiarios.map((item) => ({
                              value: String(item.id),
                              label: `${item.nome}${item.documento ? ` — ${item.documento}` : ''}`,
                            })),
                          ],
                        });
                        return (
                          <Select.Root
                            collection={_col2}
                            value={[String(beneficiarioId ?? '')]}
                            onValueChange={(details) => {
                              const id = details.value[0] ?? '';
                              setBeneficiarioId(id);
                              const item = beneficiarios.find((x) => x.id === Number(id));
                              if (item) {
                                setBeneficiarioNome(item.nome);
                                setBeneficiarioDocumento(item.documento || '');
                              }
                            }}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                h="38px"
                                rounded="sm"
                                borderColor={swissBorder}
                                bg={swissSurface}
                                color={swissFgPrimary}
                                fontSize="sm"
                              >
                                <Select.ValueText placeholder="Beneficiário avulso / fornecedor da nota" truncate />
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
                        Beneficiário <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      <Input
                        required
                        value={beneficiarioNome}
                        onChange={(event) => setBeneficiarioNome(event.target.value)}
                        {...inputStyles}
                      />
                      {notaFiscal && !beneficiarioId && (
                        <Text as="span" mt={1} display="block" fontSize="xs" color={swissFgMuted}>
                          Preenchido pelo fornecedor da nota; altere se necessário.
                        </Text>
                      )}
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        CNPJ / CPF (opcional)
                      </Text>
                      <Input
                        value={beneficiarioDocumento}
                        onChange={(event) => setBeneficiarioDocumento(event.target.value)}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>
                  </SimpleGrid>
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:barcode" title="02 / Cobrança" />
                  <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Emissão (opcional)
                      </Text>
                      <Input
                        name="data_emissao"
                        type="date"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Vencimento <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      <Input
                        required
                        name="data_vencimento"
                        type="date"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Valor <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      <Input
                        required
                        name="valor"
                        type="number"
                        min="0.01"
                        step="0.01"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>

                    <Box as="label" gridColumn={{ sm: 'span 3' }}>
                      <Text as="span" {...labelStyles}>
                        Código de barras (opcional)
                      </Text>
                      <Input
                        name="codigo_barras"
                        placeholder="Linha digitável ou código de barras"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>
                  </SimpleGrid>
                </Box>

                {/* Sub-card: Gerar conta a pagar */}
                <Box
                  as="section"
                  p={4}
                  rounded="sm"
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  borderLeftWidth={gerarConta ? '3px' : '1px'}
                  borderLeftColor={gerarConta ? swissAccent : swissBorder}
                >
                  <chakra.label display="flex" cursor="pointer" alignItems="flex-start" gap={3}>
                    <Checkbox.Root
                      colorPalette="brand"
                      size="sm"
                      as="span"
                      checked={Boolean(gerarConta)}
                      onCheckedChange={(details) => setGerarConta(Boolean(details.checked))}
                      mt={0.5}
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control cursor="pointer" />
                    </Checkbox.Root>
                    <Box>
                      <Text display="block" fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        Gerar conta a pagar automaticamente
                      </Text>
                      <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                        O pagamento do boleto e da conta ficará sincronizado.
                      </Text>
                    </Box>
                  </chakra.label>

                  {gerarConta && (
                    <SimpleGrid
                      columns={{ base: 1, sm: 3 }}
                      gap={4}
                      mt={4}
                      pt={4}
                      borderTopWidth="1px"
                      borderColor={swissBorder}
                    >
                      <Box as="label">
                        <Text as="span" {...labelStyles}>
                          Categoria <Box as="span" color={swissAccent}>*</Box>
                        </Text>
                        {(() => {
                          const _col3 = createListCollection({
                            items: [
                              { value: '', label: 'Selecione...' },
                              ...aux.categorias.map((item) => ({
                                value: String(item.id),
                                label: String(item.nome),
                              })),
                            ],
                          });
                          return (
                            <Select.Root
                              collection={_col3}
                              name="categoria_despesa_id"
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
                                    {_col3.items.map((item) => (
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
                          Centro de custo <Box as="span" color={swissAccent}>*</Box>
                        </Text>
                        {(() => {
                          const _col4 = createListCollection({
                            items: [
                              { value: '', label: 'Selecione...' },
                              ...aux.centros_custo.map((item) => ({
                                value: String(item.id),
                                label: String(item.nome),
                              })),
                            ],
                          });
                          return (
                            <Select.Root
                              collection={_col4}
                              name="centro_custo_id"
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
                                    {_col4.items.map((item) => (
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
                          Competência <Box as="span" color={swissAccent}>*</Box>
                        </Text>
                        <Input
                          required
                          name="competencia"
                          type="month"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          {...inputStyles}
                        />
                      </Box>
                    </SimpleGrid>
                  )}
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:paperclip" title="03 / Complementos" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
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

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Observações (opcional)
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
                form="boleto-form"
                disabled={saving}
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
                {saving ? 'Salvando...' : 'Cadastrar boleto'}
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>

      <BeneficiarioFinanceiroFormModal
        open={novoBeneficiario}
        onClose={() => setNovoBeneficiario(false)}
        onSaved={(item) => {
          setBeneficiarios((atual) => [...atual, item].sort((a, b) => a.nome.localeCompare(b.nome)));
          setBeneficiarioId(String(item.id));
          setBeneficiarioNome(item.nome);
          setBeneficiarioDocumento(item.documento || '');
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
