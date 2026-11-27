'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  chakra,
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
    borderColor: 'blue.500',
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
          maxW="2xl"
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
                  Novo boleto
                </Heading>
                <Text
                  fontSize="xs"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="widest"
                  color="fg.muted"
                >
                  Cobrança e conta a pagar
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
              <Box
                mb={5}
                rounded="xl"
                bg={{ base: 'red.50', _dark: 'red.950' }}
                p={3}
                fontSize="sm"
                fontWeight="bold"
                color={{ base: 'red.600', _dark: 'red.300' }}
              >
                {error}
              </Box>
            )}

            <chakra.form id="boleto-form" onSubmit={submit}>
              <Stack gap={7}>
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
                    1. Documento e vínculo
                  </Text>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    {!notaFiscalId && (
                      <Box as="label" gridColumn={{ sm: 'span 2' }}>
                        <Text as="span" {...labelStyles}>
                          Nota fiscal (opcional)
                        </Text>
                        <NativeSelect.Root>
                          <NativeSelect.Field name="nota_fiscal_id" h="42px" {...fieldStyles}>
                            <option value="">Boleto sem nota fiscal</option>
                            {notas.map((item) => (
                              <option key={item.id} value={item.id}>
                                NF {item.numero}
                                {item.serie ? ` · Série ${item.serie}` : ''} — {item.emitente_nome}
                              </option>
                            ))}
                          </NativeSelect.Field>
                          <NativeSelect.Indicator />
                        </NativeSelect.Root>
                      </Box>
                    )}

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Número do documento *
                      </Text>
                      <Input required name="numero_documento" {...fieldStyles} />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Nosso número (opcional)
                      </Text>
                      <Input name="nosso_numero" {...fieldStyles} />
                    </Box>

                    <Box as="label" gridColumn={{ sm: 'span 2' }}>
                      <Flex
                        mb={1.5}
                        align="center"
                        justify="space-between"
                        fontSize="10px"
                        fontWeight="black"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        <Text as="span">Beneficiário cadastrado (opcional)</Text>
                        <Can permission="beneficiario_financeiro:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setNovoBeneficiario(true)}
                            display="inline-flex"
                            alignItems="center"
                            gap={1}
                            fontSize="8px"
                            fontWeight="black"
                            textTransform="uppercase"
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            cursor="pointer"
                            bg="transparent"
                            border="none"
                            p={0}
                          >
                            <Icon icon="lucide:plus" width={12} height={12} />
                            Novo
                          </chakra.button>
                        </Can>
                      </Flex>
                      <NativeSelect.Root>
                        <NativeSelect.Field
                          value={beneficiarioId}
                          onChange={(event) => {
                            const id = event.target.value;
                            setBeneficiarioId(id);
                            const item = beneficiarios.find((x) => x.id === Number(id));
                            if (item) {
                              setBeneficiarioNome(item.nome);
                              setBeneficiarioDocumento(item.documento || '');
                            }
                          }}
                          h="42px"
                          {...fieldStyles}
                        >
                          <option value="">Beneficiário avulso / fornecedor da nota</option>
                          {beneficiarios.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.nome}
                              {item.documento ? ` — ${item.documento}` : ''}
                            </option>
                          ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Beneficiário *
                      </Text>
                      <Input
                        required
                        value={beneficiarioNome}
                        onChange={(event) => setBeneficiarioNome(event.target.value)}
                        {...fieldStyles}
                      />
                      {notaFiscal && !beneficiarioId && (
                        <Text as="span" mt={1} display="block" fontSize="xs" color="fg.muted">
                          Preenchido pelo fornecedor da nota; altere se necessário.
                        </Text>
                      )}
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        CNPJ/CPF (opcional)
                      </Text>
                      <Input
                        value={beneficiarioDocumento}
                        onChange={(event) => setBeneficiarioDocumento(event.target.value)}
                        {...fieldStyles}
                      />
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
                    2. Cobrança
                  </Text>
                  <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Emissão (opcional)
                      </Text>
                      <Input name="data_emissao" type="date" {...fieldStyles} />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Vencimento *
                      </Text>
                      <Input required name="data_vencimento" type="date" {...fieldStyles} />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Valor *
                      </Text>
                      <Input required name="valor" type="number" min="0.01" step="0.01" {...fieldStyles} />
                    </Box>

                    <Box as="label" gridColumn={{ sm: 'span 3' }}>
                      <Text as="span" {...labelStyles}>
                        Código de barras (opcional)
                      </Text>
                      <Input name="codigo_barras" {...fieldStyles} />
                    </Box>
                  </SimpleGrid>
                </Box>

                <Box
                  as="section"
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'blue.900' }}
                  bg={{ base: 'blue.50', _dark: 'blue.950' }}
                  p={5}
                >
                  <chakra.label display="flex" cursor="pointer" alignItems="flex-start" gap={3}>
                    <chakra.input
                      type="checkbox"
                      checked={gerarConta}
                      onChange={(event) => setGerarConta(event.target.checked)}
                      mt={1}
                      w={4}
                      h={4}
                      rounded="sm"
                      accentColor="blue.600"
                    />
                    <Box>
                      <Text display="block" fontSize="sm" fontWeight="bold" color="fg.primary">
                        Gerar conta a pagar automaticamente
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        O pagamento do boleto e da conta ficará sincronizado.
                      </Text>
                    </Box>
                  </chakra.label>

                  {gerarConta && (
                    <SimpleGrid
                      columns={{ base: 1, sm: 3 }}
                      gap={4}
                      mt={5}
                      borderTopWidth="1px"
                      borderColor={{ base: 'blue.200', _dark: 'blue.900' }}
                      pt={5}
                    >
                      <Box as="label">
                        <Text as="span" {...labelStyles}>
                          Categoria *
                        </Text>
                        <NativeSelect.Root>
                          <NativeSelect.Field
                            aria-required="true"
                            name="categoria_despesa_id"
                            h="42px"
                            {...fieldStyles}
                          >
                            <option value="">Selecione...</option>
                            {aux.categorias.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.nome}
                              </option>
                            ))}
                          </NativeSelect.Field>
                          <NativeSelect.Indicator />
                        </NativeSelect.Root>
                      </Box>

                      <Box as="label">
                        <Text as="span" {...labelStyles}>
                          Centro de custo *
                        </Text>
                        <NativeSelect.Root>
                          <NativeSelect.Field
                            aria-required="true"
                            name="centro_custo_id"
                            h="42px"
                            {...fieldStyles}
                          >
                            <option value="">Selecione...</option>
                            {aux.centros_custo.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.nome}
                              </option>
                            ))}
                          </NativeSelect.Field>
                          <NativeSelect.Indicator />
                        </NativeSelect.Root>
                      </Box>

                      <Box as="label">
                        <Text as="span" {...labelStyles}>
                          Competência *
                        </Text>
                        <Input required name="competencia" type="month" {...fieldStyles} />
                      </Box>
                    </SimpleGrid>
                  )}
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
                    3. Complementos
                  </Text>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Anexo (opcional)
                      </Text>
                      <Input
                        name="arquivo"
                        type="file"
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        {...fieldStyles}
                      />
                    </Box>

                    <Box as="label">
                      <Text as="span" {...labelStyles}>
                        Observações (opcional)
                      </Text>
                      <Textarea name="observacoes" rows={3} {...fieldStyles} />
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
              color="fg.secondary"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="boleto-form"
              colorPalette="blue"
              disabled={saving}
              rounded="xl"
              px={8}
              py={2.5}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
            >
              {saving ? 'Salvando...' : 'Cadastrar boleto'}
            </Button>
          </Flex>
        </Flex>
      </Box>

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
