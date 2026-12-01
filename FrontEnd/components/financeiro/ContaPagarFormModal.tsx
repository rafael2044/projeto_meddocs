'use client';

import { FormEvent, ReactNode, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { CadastroAuxiliarModal } from '@/components/financeiro/CadastroAuxiliarModal';
import { BeneficiarioFinanceiroFormModal } from '@/components/financeiro/BeneficiarioFinanceiroFormModal';
import { beneficiarioFinanceiroService } from '@/services/beneficiarioFinanceiroService';
import { contaPagarService } from '@/services/contaPagarService';
import { fornecedorService } from '@/services/fornecedorService';
import { boletoService, notaFiscalService } from '@/services/financeiroDocumentoService';
import { profissionalService } from '@/services/profissionalService';
import {
  AuxiliaresFinanceiros,
  ContaPagar,
  ContaPagarCreate,
  ContaPagarUpdate,
  TipoBeneficiario,
} from '@/types/financeiro/contaPagar';
import { BeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';
import { Fornecedor } from '@/types/estoque/fornecedor';
import { Boleto, NotaFiscal } from '@/types/financeiro/financeiroDocumento';
import { Profissional } from '@/types/accounts/profissional';
import { getApiErrorMessage } from '@/utils/apiError';

interface Props {
  open: boolean;
  conta?: ContaPagar | null;
  onClose: () => void;
  onSaved: () => void;
}
interface RateioForm {
  centro_custo_id: string;
  percentual: string;
}

const fieldStyles = {
  w: 'full',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.input',
  bg: 'bg.surface',
  color: 'fg.primary',
  px: 3,
  py: 2.5,
  fontSize: 'sm',
  outline: 'none',
  _focus: {
    borderColor: 'brand.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 15%, transparent)',
  },
} as const;

const tipos: { value: TipoBeneficiario; label: string }[] = [
  { value: 'FORNECEDOR', label: 'Fornecedor' },
  { value: 'PROFISSIONAL', label: 'Profissional' },
  { value: 'FUNCIONARIO', label: 'Funcionário' },
  { value: 'ORGAO_PUBLICO', label: 'Órgão público' },
  { value: 'OUTRO', label: 'Outro beneficiário' },
];

export function ContaPagarFormModal({ open, conta, onClose, onSaved }: Props) {
  const [aux, setAux] = useState<AuxiliaresFinanceiros>({ categorias: [], centros_custo: [] });
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [beneficiarios, setBeneficiarios] = useState<BeneficiarioFinanceiro[]>([]);
  const [notas, setNotas] = useState<NotaFiscal[]>([]);
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [tipo, setTipo] = useState<TipoBeneficiario>('OUTRO');
  const [categoriaId, setCategoriaId] = useState('');
  const [rateios, setRateios] = useState<RateioForm[]>([{ centro_custo_id: '', percentual: '100' }]);
  const [parcelas, setParcelas] = useState(1);
  const [novaCategoria, setNovaCategoria] = useState(false);
  const [novoCentro, setNovoCentro] = useState(false);
  const [novoBeneficiario, setNovoBeneficiario] = useState(false);
  const [beneficiarioId, setBeneficiarioId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([
      contaPagarService.auxiliaries(),
      fornecedorService.lists(0, 500, undefined, undefined, true),
      profissionalService.listar(0, 100),
      beneficiarioFinanceiroService.list().catch(() => []),
      notaFiscalService.list({ limit: 500 }),
      boletoService.list({ limit: 500 }),
    ])
      .then(([a, f, p, bf, n, b]) => {
        setAux(a);
        setFornecedores(f.dados);
        setProfissionais(p.dados);
        setBeneficiarios(bf);
        setNotas(n.dados);
        setBoletos(b.dados);
        setTipo(conta?.tipo_beneficiario || 'OUTRO');
        setBeneficiarioId(conta?.beneficiario_id ? String(conta.beneficiario_id) : '');
        setCategoriaId(conta ? String(conta.categoria_id) : '');
        setRateios(
          conta?.rateios?.length
            ? conta.rateios.map((item) => ({
                centro_custo_id: String(item.centro_custo_id),
                percentual: String(item.percentual),
              }))
            : [{ centro_custo_id: '', percentual: '100' }],
        );
        setParcelas(1);
      })
      .catch((error) =>
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar os dados do formulário.')),
      );
  }, [open, conta]);

  if (!open) return null;

  const atualizarRateio = (index: number, campo: keyof RateioForm, valor: string) =>
    setRateios((atual) => atual.map((item, i) => (i === index ? { ...item, [campo]: valor } : item)));
  const totalRateio = rateios.reduce((soma, item) => soma + Number(item.percentual || 0), 0);
  const beneficiariosDoTipo = beneficiarios.filter((item) =>
    tipo === 'FUNCIONARIO'
      ? item.tipo === 'FUNCIONARIO'
      : tipo === 'ORGAO_PUBLICO'
        ? item.tipo === 'ORGAO_PUBLICO'
        : ['PRESTADOR', 'CONCESSIONARIA', 'OUTRO'].includes(item.tipo),
  );
  const beneficiarioSelecionado = beneficiarios.find((item) => item.id === Number(beneficiarioId));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const number = (key: string) => Number(f.get(key) || 0);
    const optional = (key: string) => String(f.get(key) || '') || undefined;

    if (tipo === 'FORNECEDOR' && !number('fornecedor_id')) {
      toast.error('Selecione o fornecedor.');
      return;
    }
    if (tipo === 'PROFISSIONAL' && !number('profissional_id')) {
      toast.error('Selecione o profissional.');
      return;
    }
    if (!categoriaId) {
      toast.error('Selecione a categoria.');
      return;
    }
    if (Math.abs(totalRateio - 100) > 0.0001) {
      toast.error('A soma dos rateios deve ser 100%.');
      return;
    }
    if (rateios.some((item) => !item.centro_custo_id)) {
      toast.error('Selecione o centro de custo de todos os rateios.');
      return;
    }

    setSaving(true);
    const payload: ContaPagarCreate = {
      descricao: String(f.get('descricao')),
      tipo_beneficiario: tipo,
      fornecedor_id: tipo === 'FORNECEDOR' ? number('fornecedor_id') || undefined : undefined,
      profissional_id: tipo === 'PROFISSIONAL' ? number('profissional_id') || undefined : undefined,
      beneficiario_id: ['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo)
        ? Number(beneficiarioId) || undefined
        : undefined,
      beneficiario_nome: ['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo)
        ? optional('beneficiario_nome')
        : undefined,
      beneficiario_documento: ['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo)
        ? optional('beneficiario_documento')
        : undefined,
      categoria_id: Number(categoriaId),
      centro_custo_id: Number(rateios[0].centro_custo_id),
      nota_fiscal_id: number('nota_fiscal_id') || undefined,
      boleto_id: parcelas === 1 ? number('boleto_id') || undefined : undefined,
      numero_documento: optional('numero_documento'),
      competencia: `${String(f.get('competencia'))}-01`,
      data_emissao: optional('data_emissao'),
      data_vencimento: String(f.get('data_vencimento')),
      valor_original: number('valor_original'),
      desconto: number('desconto'),
      juros: number('juros'),
      multa: number('multa'),
      status: 'PENDENTE',
      observacoes: optional('observacoes'),
      quantidade_parcelas: parcelas,
      intervalo_meses: number('intervalo_meses') || 1,
      rateios: rateios.map((item) => ({
        centro_custo_id: Number(item.centro_custo_id),
        percentual: Number(item.percentual),
      })),
    };
    try {
      if (conta) {
        const { quantidade_parcelas, intervalo_meses, status: statusInicial, ...camposEditaveis } = payload;
        void quantidade_parcelas;
        void intervalo_meses;
        void statusInicial;
        const updatePayload: ContaPagarUpdate = {
          ...camposEditaveis,
          fornecedor_id: tipo === 'FORNECEDOR' ? number('fornecedor_id') || null : null,
          profissional_id: tipo === 'PROFISSIONAL' ? number('profissional_id') || null : null,
          beneficiario_id: ['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo)
            ? Number(beneficiarioId) || null
            : null,
          nota_fiscal_id: number('nota_fiscal_id') || null,
          boleto_id: conta.pagamentos.some((p) => !p.estornado)
            ? conta.boleto_id || null
            : number('boleto_id') || null,
        };
        await contaPagarService.update(conta.id, updatePayload);
      } else {
        await contaPagarService.create(payload);
      }
      toast.success(conta ? 'Conta atualizada!' : parcelas > 1 ? `${parcelas} parcelas geradas!` : 'Conta cadastrada!');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao cadastrar conta.'));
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
          maxW="4xl"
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
            <Box>
              <Heading as="h2" size="lg" fontWeight="bold" color="fg.primary">
                {conta ? 'Editar conta a pagar' : 'Nova conta a pagar'}
              </Heading>
              <Text
                fontSize="xs"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                color="fg.muted"
              >
                {conta ? 'Atualize os dados da obrigação' : 'Despesa única ou parcelada'}
              </Text>
            </Box>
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

          <Box overflowY="auto" p={6}>
            <chakra.form key={conta?.id || 'nova'} id="conta-form" onSubmit={submit}>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Field label="Descrição *">
                  <Input required name="descricao" defaultValue={conta?.descricao} {...fieldStyles} />
                </Field>

                <Field label="Número do documento (opcional)">
                  <Input name="numero_documento" defaultValue={conta?.numero_documento} {...fieldStyles} />
                </Field>

                <Field label="Tipo de beneficiário *">
                  {(() => {
                    const _col1 = createListCollection({ items: [...tipos.map((item) => ({ value: String(item.value), label: String(item.label) }))] });
                    return (
                      <Select.Root collection={_col1} value={String((tipo) ?? '') !== '' ? [String(tipo)] : []} onValueChange={(details) => setTipo((details.value[0] ?? '') as TipoBeneficiario)} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" h="42px" {...fieldStyles}>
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
                </Field>

                {tipo === 'FORNECEDOR' && (
                  <Field label="Fornecedor *">
                    {(() => {
                      const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...fornecedores.map((x) => ({ value: String(x.id), label: String(x.razao_social) }))] });
                      return (
                        <Select.Root collection={_col2} name="fornecedor_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                  </Field>
                )}

                {tipo === 'PROFISSIONAL' && (
                  <Field label="Profissional *">
                    {(() => {
                      const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...profissionais.map((x) => ({ value: String(x.id), label: `${x.nome}— ${x.cpf}` }))] });
                      return (
                        <Select.Root collection={_col3} name="profissional_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                                {_col3.items.map((item) => (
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
                  </Field>
                )}

                {['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo) && (
                  <>
                    <Field label="Beneficiário cadastrado (opcional)">
                      <Flex mb={1} justify="flex-end">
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
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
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
                      {(() => {
                        const _col4 = createListCollection({ items: [{ value: '', label: "Lançamento avulso" }, ...beneficiariosDoTipo.map((item) => ({ value: String(item.id), label: `${item.nome}${item.documento ? ` — ${item.documento}` : ''}` }))] });
                        return (
                          <Select.Root collection={_col4} value={[String((beneficiarioId) ?? '')]} onValueChange={(details) => setBeneficiarioId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger h="42px" {...fieldStyles}>
                                <Select.ValueText placeholder="Lançamento avulso" truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col4.items.map((item) => (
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
                    </Field>
                    <Box display={{ base: 'none', sm: 'block' }} />
                    <Field label="Nome do beneficiário *">
                      <Input
                        key={`nome-${beneficiarioId}`}
                        required
                        name="beneficiario_nome"
                        defaultValue={beneficiarioSelecionado?.nome || conta?.beneficiario_nome}
                        {...fieldStyles}
                      />
                    </Field>
                    <Field label="CPF/CNPJ (opcional)">
                      <Input
                        key={`doc-${beneficiarioId}`}
                        name="beneficiario_documento"
                        defaultValue={beneficiarioSelecionado?.documento || conta?.beneficiario_documento}
                        {...fieldStyles}
                      />
                    </Field>
                  </>
                )}

                <Field label="Categoria *">
                  <Flex mb={1} justify="flex-end">
                    <chakra.button
                      type="button"
                      onClick={() => setNovaCategoria(true)}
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
                    const _col5 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...aux.categorias.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
                    return (
                      <Select.Root collection={_col5} value={[String((categoriaId) ?? '')]} onValueChange={(details) => setCategoriaId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                              {_col5.items.map((item) => (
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
                </Field>

                <Box
                  gridColumn={{ sm: 'span 2' }}
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  p={4}
                >
                  <Flex mb={3} align="center" justify="space-between" gap={2} flexWrap="wrap">
                    <Box>
                      <Text fontSize="xs" fontWeight="black" textTransform="uppercase" color="fg.primary">
                        Rateio por centro de custo
                      </Text>
                      <Text
                        fontSize="10px"
                        fontWeight="bold"
                        color={
                          Math.abs(totalRateio - 100) < 0.0001
                            ? { base: 'emerald.600', _dark: 'emerald.400' }
                            : { base: 'amber.600', _dark: 'amber.400' }
                        }
                      >
                        Total: {totalRateio.toLocaleString('pt-BR')}%
                      </Text>
                    </Box>
                    <Flex gap={2}>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => setNovoCentro(true)}
                        rounded="lg"
                        px={3}
                        py={2}
                        fontSize="9px"
                        fontWeight="black"
                        textTransform="uppercase"
                        borderColor="border.subtle"
                        color="fg.secondary"
                      >
                        <Icon icon="lucide:plus" width={12} height={12} />
                        Centro
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        variant="subtle"
                        colorPalette="brand"
                        onClick={() =>
                          setRateios((atual) => [...atual, { centro_custo_id: '', percentual: '0' }])
                        }
                        rounded="lg"
                        px={3}
                        py={2}
                        fontSize="9px"
                        fontWeight="black"
                        textTransform="uppercase"
                      >
                        <Icon icon="lucide:split" width={12} height={12} />
                        Ratear
                      </Button>
                    </Flex>
                  </Flex>

                  <Stack gap={2}>
                    {rateios.map((item, index) => (
                      <Grid key={index} templateColumns="1fr 8rem auto" gap={2} alignItems="center">
                        {(() => {
                          const _col6 = createListCollection({ items: [{ value: '', label: "Centro de custo..." }, ...aux.centros_custo.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
                          return (
                            <Select.Root collection={_col6} value={[String((item.centro_custo_id) ?? '')]} onValueChange={(details) => atualizarRateio(index, 'centro_custo_id', (details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" h="42px" {...fieldStyles}>
                                  <Select.ValueText placeholder="Centro de custo..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col6.items.map((item) => (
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

                        <Box position="relative">
                          <Input
                            required
                            type="number"
                            min="0.0001"
                            max="100"
                            step="0.0001"
                            value={item.percentual}
                            onChange={(e) => atualizarRateio(index, 'percentual', e.target.value)}
                            {...fieldStyles}
                            pr={7}
                          />
                          <Text
                            as="span"
                            position="absolute"
                            right={3}
                            top="50%"
                            transform="translateY(-50%)"
                            fontSize="sm"
                            color="fg.muted"
                            pointerEvents="none"
                          >
                            %
                          </Text>
                        </Box>

                        <IconButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          colorPalette="red"
                          disabled={rateios.length === 1}
                          onClick={() => setRateios((atual) => atual.filter((_, i) => i !== index))}
                          aria-label="Remover rateio"
                        >
                          <Icon icon="lucide:trash-2" width={16} height={16} />
                        </IconButton>
                      </Grid>
                    ))}
                  </Stack>
                </Box>

                <Field label="Nota fiscal (opcional)">
                  {(() => {
                    const _col7 = createListCollection({ items: [{ value: '', label: "Sem nota fiscal" }, ...notas.map((x) => ({ value: String(x.id), label: `NF ${x.numero}${x.serie ? ` · Série ${x.serie}` : ''}— ${x.emitente_nome}` }))] });
                    return (
                      <Select.Root collection={_col7} name="nota_fiscal_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="42px" {...fieldStyles}>
                            <Select.ValueText placeholder="Sem nota fiscal" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col7.items.map((item) => (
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
                </Field>

                <Field label={parcelas > 1 ? 'Boleto (indisponível para várias parcelas)' : 'Boleto (opcional)'}>
                  {(() => {
                    const _col8 = createListCollection({ items: [{ value: '', label: "Sem boleto" }, ...boletos.map((x) => ({ value: String(x.id), label: `${x.numero_documento}— ${x.beneficiario_nome}` }))] });
                    return (
                      <Select.Root collection={_col8} disabled={parcelas > 1 || Boolean(conta?.pagamentos.some((p) => !p.estornado))} name="boleto_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="42px" {...fieldStyles}>
                            <Select.ValueText placeholder="Sem boleto" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col8.items.map((item) => (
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
                </Field>

                <Field label={parcelas > 1 ? 'Competência da primeira parcela *' : 'Competência *'}>
                  <Input
                    required
                    name="competencia"
                    type="month"
                    defaultValue={conta?.competencia?.slice(0, 7)}
                    {...fieldStyles}
                  />
                </Field>

                <Field label="Emissão (opcional)">
                  <Input name="data_emissao" type="date" defaultValue={conta?.data_emissao} {...fieldStyles} />
                </Field>

                <Field label="Primeiro vencimento *">
                  <Input required name="data_vencimento" type="date" defaultValue={conta?.data_vencimento} {...fieldStyles} />
                </Field>

                {!conta && (
                  <>
                    <Field label="Quantidade de parcelas *">
                      <Input
                        required
                        value={parcelas}
                        onChange={(e) => setParcelas(Number(e.target.value))}
                        type="number"
                        min="1"
                        max="120"
                        {...fieldStyles}
                      />
                    </Field>
                    <Field label="Intervalo entre parcelas (meses) *">
                      <Input
                        required
                        name="intervalo_meses"
                        type="number"
                        min="1"
                        max="24"
                        defaultValue="1"
                        {...fieldStyles}
                      />
                    </Field>
                  </>
                )}

                {(
                  [
                    ['valor_original', 'Valor total *'],
                    ['desconto', 'Desconto total'],
                    ['juros', 'Juros totais'],
                    ['multa', 'Acréscimos/multa totais'],
                  ] as const
                ).map(([name, labelText]) => (
                  <Field key={name} label={labelText}>
                    <Input
                      required={name === 'valor_original'}
                      defaultValue={
                        conta
                          ? conta[name as keyof Pick<ContaPagar, 'valor_original' | 'desconto' | 'juros' | 'multa'>]
                          : name === 'valor_original'
                            ? undefined
                            : 0
                      }
                      name={name}
                      type="number"
                      min="0"
                      step="0.01"
                      {...fieldStyles}
                    />
                  </Field>
                ))}

                <Box gridColumn={{ sm: 'span 2' }}>
                  <Field label="Observações (opcional)">
                    <Textarea name="observacoes" rows={3} defaultValue={conta?.observacoes} {...fieldStyles} />
                  </Field>
                </Box>
              </SimpleGrid>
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
              px={5}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              color="fg.secondary"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="conta-form"
              colorPalette="brand"
              disabled={saving}
              rounded="xl"
              px={6}
              py={2.5}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
            >
              {saving ? 'Salvando...' : conta ? 'Salvar alterações' : 'Cadastrar conta'}
            </Button>
          </Flex>
        </Flex>
      </Box>

      <CadastroAuxiliarModal
        open={novaCategoria}
        title="Categoria de despesa"
        onClose={() => setNovaCategoria(false)}
        onSave={async (nome) => {
          const item = await contaPagarService.createCategory(nome);
          setAux((atual) => ({
            ...atual,
            categorias: [...atual.categorias, item].sort((a, b) => a.nome.localeCompare(b.nome)),
          }));
          setCategoriaId(String(item.id));
          return item;
        }}
      />
      <CadastroAuxiliarModal
        open={novoCentro}
        title="Centro de custo"
        onClose={() => setNovoCentro(false)}
        onSave={async (nome) => {
          const item = await contaPagarService.createCostCenter(nome);
          setAux((atual) => ({
            ...atual,
            centros_custo: [...atual.centros_custo, item].sort((a, b) => a.nome.localeCompare(b.nome)),
          }));
          return item;
        }}
      />
      <BeneficiarioFinanceiroFormModal
        open={novoBeneficiario}
        onClose={() => setNovoBeneficiario(false)}
        onSaved={(item) => {
          setBeneficiarios((atual) => [...atual, item].sort((a, b) => a.nome.localeCompare(b.nome)));
          setTipo(
            item.tipo === 'FUNCIONARIO'
              ? 'FUNCIONARIO'
              : item.tipo === 'ORGAO_PUBLICO'
                ? 'ORGAO_PUBLICO'
                : 'OUTRO',
          );
          setBeneficiarioId(String(item.id));
        }}
      />
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box as="label" display="block">
      <Text
        as="span"
        mb={1.5}
        ml={1}
        display="block"
        fontSize="10px"
        fontWeight="black"
        textTransform="uppercase"
        letterSpacing="wider"
        color="fg.muted"
      >
        {label}
      </Text>
      {children}
    </Box>
  );
}
