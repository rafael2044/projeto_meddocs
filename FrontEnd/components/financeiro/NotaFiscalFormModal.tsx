'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
  FileUpload,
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

const fieldStyles = {
  w: 'full',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.input',
  bg: 'bg.surface',
  color: 'fg.primary',
  px: 4,
  py: 2.5,
  fontSize: 'sm',
  outline: 'none',
  transition: 'all 0.15s',
  _focus: {
    borderColor: 'brand.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
  },
} as const;

const labelStyles = {
  mb: 1.5,
  ml: 1,
  display: 'block',
  fontSize: '10px',
  fontWeight: 'black',
  textTransform: 'uppercase' as const,
  color: 'fg.muted',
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
      <Box
        position="fixed"
        inset={0}
        zIndex={200}
        display="flex"
        alignItems="center"
        justifyContent="center"
        bg="blackAlpha.600"
        p={4}
        backdropFilter="blur(4px)"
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
                bg={{ base: 'brand.100', _dark: 'brand.950' }}
                p={2}
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                <Icon icon="lucide:receipt-text" width={24} height={24} />
              </Flex>
              <Box>
                <Heading as="h2" size="lg" fontWeight="bold" color="fg.primary">
                  Nova Nota Fiscal
                </Heading>
                <Text
                  mt={0.5}
                  fontSize="xs"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="widest"
                  color="fg.muted"
                >
                  Documento de entrada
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
              <Icon icon="lucide:x" width={24} height={24} />
            </IconButton>
          </Flex>

          <Box overflowY="auto" p={6}>
            {error && (
              <Flex
                mb={5}
                gap={2}
                align="flex-start"
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.900' }}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                p={4}
                fontSize="sm"
                fontWeight="bold"
                color={{ base: 'red.600', _dark: 'red.300' }}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:circle-alert" width={20} height={20} />
                </Box>
                <Text>{error}</Text>
              </Flex>
            )}

            {!clinicaConfigurada && clinica && (
              <Flex
                mb={5}
                gap={3}
                align="flex-start"
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'amber.900' }}
                bg={{ base: 'amber.50', _dark: 'amber.950' }}
                p={4}
                fontSize="sm"
                color={{ base: 'amber.800', _dark: 'amber.200' }}
              >
                <Box mt={0.5} flexShrink={0}>
                  <Icon icon="lucide:hospital" width={20} height={20} />
                </Box>
                <Text>
                  Os dados do destinatário ainda não estão configurados. Acesse{' '}
                  <Text as="b" fontWeight="bold">
                    Configurações → Dados da Clínica
                  </Text>
                  .
                </Text>
              </Flex>
            )}

            <chakra.form id="nota-form" onSubmit={submit}>
              <Stack gap={7}>
                <Box as="section">
                  <SectionTitle icon="lucide:building-2" title="1. Participantes" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Fornecedor *
                      </Text>
                      {(() => {
                        const _col1 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...fornecedores.map((item) => ({ value: String(item.id), label: String(item.razao_social) }))] });
                        return (
                          <Select.Root collection={_col1} value={[String((fornecedorId) ?? '')]} onValueChange={(details) => setFornecedorId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger aria-required="true" h="42px" {...fieldStyles}>
                                <Select.ValueText placeholder="Selecione..." truncate />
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

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        CNPJ do fornecedor
                      </Text>
                      <Input
                        readOnly
                        value={fornecedor ? maskCNPJ(fornecedor.cnpj) : ''}
                        {...fieldStyles}
                        bg="bg.subtle"
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Destinatário
                      </Text>
                      <Input
                        readOnly
                        value={clinica?.razao_social || 'Configure os dados da clínica'}
                        {...fieldStyles}
                        bg="bg.subtle"
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        CNPJ do destinatário
                      </Text>
                      <Input
                        readOnly
                        value={clinica?.cnpj ? maskCNPJ(clinica.cnpj) : 'Não configurado'}
                        {...fieldStyles}
                        bg="bg.subtle"
                      />
                    </Box>
                  </SimpleGrid>
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:file-text" title="2. Dados fiscais" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Número da nota *
                      </Text>
                      <Input required name="numero" {...fieldStyles} />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Série (opcional)
                      </Text>
                      <Input name="serie" maxLength={10} {...fieldStyles} />
                    </Box>

                    <Box as="label">
                      <Flex
                        mb={1.5}
                        align="center"
                        justify="space-between"
                        fontSize="10px"
                        fontWeight="black"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        <Text as="span">Tipo de material *</Text>
                        <chakra.button
                          type="button"
                          onClick={() => setNovoTipo(true)}
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                          fontSize="8px"
                          fontWeight="black"
                          textTransform="uppercase"
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          cursor="pointer"
                          bg="transparent"
                          border="none"
                          p={0}
                        >
                          <Icon icon="lucide:plus" width={12} height={12} />
                          Novo
                        </chakra.button>
                      </Flex>
                      {(() => {
                        const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...tipos.map((item) => ({ value: String(item.id), label: String(item.nome) }))] });
                        return (
                          <Select.Root collection={_col2} value={[String((tipoId) ?? '')]} onValueChange={(details) => setTipoId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger aria-required="true" h="42px" {...fieldStyles}>
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col2.items.map((item) => (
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

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Data de emissão *
                      </Text>
                      <Input required name="data_emissao" type="date" {...fieldStyles} />
                    </Box>

                    <Box as="label" gridColumn={{ sm: 'span 2' }}>
                      <Text as="span" {...labelStyles}>
                        Chave de acesso (opcional)
                      </Text>
                      <Input name="chave_acesso" inputMode="numeric" maxLength={44} {...fieldStyles} />
                    </Box>
                  </SimpleGrid>
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:circle-dollar-sign" title="3. Valores" />
                  <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
                    {(
                      [
                        ['valor_produtos', 'Valor *', true],
                        ['valor_total', 'Valor total *', true],
                        ['valor_desconto', 'Desconto', false],
                        ['valor_impostos', 'Imposto', false],
                      ] as const
                    ).map(([name, title, required]) => (
                      <Box as="label" key={name}>
                        <Text as="span" {...labelStyles}>
                          {title}
                          {!required && ' (opcional)'}
                        </Text>
                        <Input
                          required={required}
                          name={name}
                          type="number"
                          min="0"
                          step="0.01"
                          defaultValue={required ? undefined : 0}
                          {...fieldStyles}
                        />
                      </Box>
                    ))}
                  </SimpleGrid>
                </Box>

                <Box as="section">
                  <SectionTitle icon="lucide:paperclip" title="4. Informações complementares" />
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Descrição (opcional)
                      </Text>
                      <Textarea name="observacoes" rows={3} {...fieldStyles} />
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
                            justifyContent="flex-start"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                            fontWeight="medium"
                          >
                            <Icon icon="lucide:upload" width={15} height={15} />
                            Selecionar arquivo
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

          <Flex
            as="footer"
            justify="flex-end"
            align="center"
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
              px={6}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
              color="fg.secondary"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="nota-form"
              colorPalette="brand"
              disabled={saving || !clinicaConfigurada}
              rounded="xl"
              px={8}
              py={2.5}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="0.2em"
            >
              {saving ? <Spinner size="xs" /> : <Icon icon="lucide:check" width={16} height={16} />}
              Cadastrar nota
            </Button>
          </Flex>
        </Flex>
      </Box>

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
      mb={4}
      align="center"
      gap={2}
      fontSize="10px"
      fontWeight="black"
      textTransform="uppercase"
      letterSpacing="0.2em"
      color="fg.muted"
    >
      <Icon icon={icon} width={14} height={14} />
      {title}
    </Flex>
  );
}
