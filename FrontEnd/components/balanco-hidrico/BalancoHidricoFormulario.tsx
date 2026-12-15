import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
  RadioGroup,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { balancoHidricoService } from '@/services/balancoHidricoService';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import type { ItemBalancoHidrico, TipoRegistroBalanco } from '@/types/internacao/balancoHidrico';
import type { ViaAdministracao } from '@/types/estoque/medicamento';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  BalancoTabela,
  BalancoTotais,
  tipos,
  type RegistroPendente,
} from './BalancoHidricoRegistros';

const inputStyles = {
  w: 'full',
  rounded: 'sm',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  pl: 9,
  pr: 3,
  h: '38px',
  fontSize: 'sm',
  fontWeight: 'normal',
  textTransform: 'none',
  letterSpacing: 'normal',
  color: 'fg.primary',
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'border.strong',
    outline: 'none',
  },
  _disabled: { opacity: 0.6 },
} as const;

const numericInputStyles = {
  ...inputStyles,
  fontFamily: 'mono',
  fontVariantNumeric: 'tabular-nums',
} as const;

const labelStyles = {
  display: 'block',
  fontSize: '10px',
  fontFamily: 'mono',
  fontWeight: '700',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.08em',
  color: 'fg.muted',
};

const accentColor = { base: 'brand.600', _dark: 'brand.400' };

const tipoSelectorStyles = {
  GANHO: {
    bg: { base: 'brand.50', _dark: 'brand.950/40' },
    borderColor: { base: 'brand.600', _dark: 'brand.400' },
    color: { base: 'brand.700', _dark: 'brand.300' },
  },
  PERDA: {
    bg: { base: 'rose.50', _dark: 'rose.950/40' },
    borderColor: { base: 'rose.600', _dark: 'rose.400' },
    color: { base: 'rose.700', _dark: 'rose.300' },
  },
} as const;

const camposDoItem = [
  'item_id',
  'via_id',
  'volume_ml',
  'peso_g',
  'ocorrencias',
  'observacoes',
];

type Opcoes = { itens: ItemBalancoHidrico[]; vias: ViaAdministracao[] };

function horarioInicial() {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value;
  return {
    data: `${valor('year')}-${valor('month')}-${valor('day')}`,
    hora: `${valor('hour')}:${valor('minute')}`,
  };
}

const texto = (dados: FormData, nome: string) =>
  String(dados.get(nome) ?? '').trim();

export function BalancoHidricoFormulario({
  internacaoId,
  onSaved,
  onCancel,
}: {
  internacaoId: number;
  onSaved: (quantidade: number) => void;
  onCancel: () => void;
}) {
  const tipoId = useId();
  const form = useRef<HTMLFormElement>(null);
  const proximoId = useRef(0);
  const [horario, setHorario] = useState(horarioInicial);
  const [tipo, setTipo] = useState<TipoRegistroBalanco>('GANHO');
  const [lote, setLote] = useState<RegistroPendente[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [revisao, setRevisao] = useState(0);
  const [resultado, setResultado] = useState<{
    chave: string;
    opcoes?: Opcoes;
    erro?: string;
  }>();
  const chave = `${tipo}/${revisao}`;
  const consulta = resultado?.chave === chave ? resultado : undefined;
  const opcoes = consulta?.opcoes;

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      balancoHidricoService.listarItens({
        classificacao: tipo,
        ativo: true,
        signal: controller.signal,
      }),
      viaAdministracaoService.listar(
        0,
        5000,
        undefined,
        true,
        {
          aplica_balanco: true,
          classificacao: tipo,
        },
        controller.signal,
      ),
    ])
      .then(([itens, vias]) => {
        if (!controller.signal.aborted) {
          setResultado({ chave, opcoes: { itens, vias: vias.dados } });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResultado({
            chave,
            erro: getApiErrorMessage(
              error,
              'Não foi possível carregar os itens e as vias de balanço.',
            ),
          });
        }
      });
    return () => controller.abort();
  }, [tipo, chave]);

  function temItemEmPreenchimento() {
    if (!form.current) return false;
    const dados = new FormData(form.current);
    return camposDoItem.some((campo) => texto(dados, campo) !== '');
  }

  function adicionar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dados = new FormData(event.currentTarget);
    const item = opcoes?.itens.find(({ id }) => id === Number(dados.get('item_id')));
    const via = opcoes?.vias.find(({ id }) => id === Number(dados.get('via_id')));
    if (!item || !via) {
      setErro('Informe o item e a via para adicioná-lo ao lote.');
      return;
    }
    const ocorrencias = texto(dados, 'ocorrencias');
    const registro: RegistroPendente = {
      idLocal: proximoId.current++,
      item,
      via,
      dados: {
        tipo_registro: tipo,
        data_registro: horario.data,
        hora_registro: horario.hora,
        item_id: item.id,
        via_id: via.id,
        volume_ml: texto(dados, 'volume_ml') || null,
        peso_g: texto(dados, 'peso_g') || null,
        ocorrencias: ocorrencias === '' ? null : Number(ocorrencias),
        observacoes: texto(dados, 'observacoes') || null,
      },
    };
    setLote((atual) => [...atual, registro]);
    for (const campo of camposDoItem) {
      const input = event.currentTarget.elements.namedItem(campo);
      if (
        input instanceof HTMLInputElement ||
        input instanceof HTMLTextAreaElement ||
        input instanceof HTMLSelectElement
      ) {
        input.value = '';
      }
    }
    setErro('');
    (event.currentTarget.elements.namedItem('item_id') as HTMLSelectElement)?.focus();
  }

  async function salvar() {
    if (salvando || lote.length === 0) return;
    if (temItemEmPreenchimento()) {
      setErro(
        'Há um item em preenchimento. Adicione-o ao lote ou limpe seus campos antes de salvar.',
      );
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      await balancoHidricoService.criarLote(
        internacaoId,
        lote.map(({ dados }) => dados),
      );
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o balanço hídrico.'));
      return;
    } finally {
      setSalvando(false);
    }
    onSaved(lote.length);
  }

  function cancelar() {
    if (salvando) return;
    if (
      (lote.length > 0 || temItemEmPreenchimento()) &&
      !window.confirm('Descartar os itens que ainda não foram salvos?')
    ) {
      return;
    }
    onCancel();
  }

  const totais = { GANHO: 0, PERDA: 0 };
  for (const { dados: registro } of lote) {
    totais[registro.tipo_registro] +=
      Math.round(Number(registro.volume_ml) * 100) +
      Math.round(Number(registro.peso_g) * 100);
  }

  return (
    <Flex
      direction="column"
      flex={1}
      minH={0}
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <Box minH={0} flex={1} overflowY="auto" px={{ base: 4, sm: 6 }} py={5}>
        <Stack gap={4}>
          <chakra.form
            ref={form}
            onSubmit={adicionar}
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
              <Stack gap={4}>
                {/* Cabeçalho Editorial do Formulário */}
                <Flex
                  flexWrap="wrap"
                  align="center"
                  justify="space-between"
                  gap={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  pb={2.5}
                >
                  <Box>
                    <Heading
                      as="h3"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.12em"
                      textTransform="uppercase"
                      color={accentColor}
                    >
                      01 / LANÇAMENTO DE ITEM NO LOTE
                    </Heading>
                    <Text fontSize="xs" color="fg.muted" mt={0.5}>
                      Adicione entradas (ganhos) ou saídas (perdas) para compor o lote de registro
                    </Text>
                  </Box>

                  {lote.length > 0 && (
                    <Badge
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                      bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
                      color={{ base: 'brand.700', _dark: 'brand.300' }}
                      px={2.5}
                      py={1}
                      fontSize="10px"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.06em"
                    >
                      <HStack gap={1.5}>
                        <Box h={1.5} w={1.5} rounded="full" bg={accentColor} />
                        <Text as="span">
                          {lote.length} {lote.length === 1 ? 'item no lote' : 'itens no lote'}
                        </Text>
                      </HStack>
                    </Badge>
                  )}
                </Flex>

                {/* Seletor de Tipo (Entrada / Saída) */}
                <chakra.fieldset border="none" p={0} m={0}>
                  <chakra.legend
                    mb={2}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                  >
                    Tipo de registro
                  </chakra.legend>
                  <SimpleGrid columns={2} gap={3}>
                    {(['GANHO', 'PERDA'] as const).map((opcao) => {
                      const selecionado = tipo === opcao;
                      const config = tipos[opcao];
                      const activeStyle = tipoSelectorStyles[opcao];
                      return (
                        <chakra.label key={opcao} cursor="pointer">
                          <RadioGroup.Root
                            srOnly
                            value={selecionado ? String(opcao) : ''}
                            onValueChange={() => {
                              setTipo(opcao);
                              setRevisao((valor) => valor + 1);
                              setErro('');
                            }}
                            name={tipoId}
                          >
                            <RadioGroup.Item value={String(opcao)}>
                              <RadioGroup.ItemHiddenInput />
                            </RadioGroup.Item>
                          </RadioGroup.Root>
                          <Flex
                            as="span"
                            align="center"
                            justify="center"
                            gap={2}
                            h="38px"
                            rounded="sm"
                            borderWidth="1px"
                            px={3}
                            fontSize="11px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.08em"
                            transition="all 0.15s"
                            bg={selecionado ? activeStyle.bg : 'bg.surface'}
                            borderColor={selecionado ? activeStyle.borderColor : 'border.subtle'}
                            color={selecionado ? activeStyle.color : 'fg.secondary'}
                            _hover={{
                              borderColor: selecionado ? activeStyle.borderColor : 'border.strong',
                              color: selecionado ? activeStyle.color : 'fg.primary',
                            }}
                          >
                            <Icon icon={config.icone} width={15} height={15} />
                            {config.rotulo}
                          </Flex>
                        </chakra.label>
                      );
                    })}
                  </SimpleGrid>
                </chakra.fieldset>

                {/* Linha 1: Data, Hora, Item e Via */}
                <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={3.5}>
                  <chakra.label {...labelStyles}>
                    <Text as="span">
                      Data{' '}
                      <Text as="span" color={accentColor}>
                        *
                      </Text>
                    </Text>
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:calendar" width={15} height={15} />
                      </Box>
                      <Input
                        required
                        type="date"
                        value={horario.data}
                        onChange={(event) =>
                          setHorario({ ...horario, data: event.target.value })
                        }
                        {...numericInputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label {...labelStyles}>
                    <Text as="span">
                      Hora{' '}
                      <Text as="span" color={accentColor}>
                        *
                      </Text>
                    </Text>
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:clock" width={15} height={15} />
                      </Box>
                      <Input
                        required
                        type="time"
                        value={horario.hora}
                        onChange={(event) =>
                          setHorario({ ...horario, hora: event.target.value })
                        }
                        {...numericInputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label {...labelStyles}>
                    <Text as="span">
                      Item{' '}
                      <Text as="span" color={accentColor}>
                        *
                      </Text>
                    </Text>
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:droplet" width={15} height={15} />
                      </Box>
                      {(() => {
                        const _col1 = createListCollection({
                          items: [
                            {
                              value: '',
                              label: String(
                                !consulta
                                  ? 'Carregando itens…'
                                  : opcoes?.itens.length
                                    ? 'Selecione o item'
                                    : 'Nenhum item disponível',
                              ),
                            },
                            ...(opcoes?.itens.map((item) => ({
                              value: String(item.id),
                              label: String(item.descricao),
                            })) ?? []),
                          ],
                        });
                        return (
                          <Select.Root
                            collection={_col1}
                            disabled={!opcoes?.itens.length}
                            name="item_id"
                            positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                key={chave}
                                aria-required="true"
                                {...inputStyles}
                                pr={8}
                                textTransform="none"
                                letterSpacing="normal"
                                fontFamily="inherit"
                              >
                                <Select.ValueText
                                  placeholder={String(
                                    !consulta
                                      ? 'Carregando itens…'
                                      : opcoes?.itens.length
                                        ? 'Selecione o item'
                                        : 'Nenhum item disponível',
                                  )}
                                  truncate
                                />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content
                                  bg="bg.surface"
                                  borderWidth="1px"
                                  borderColor="border.subtle"
                                  rounded="sm"
                                  shadow="lg"
                                  p={1}
                                  minW="var(--reference-width)"
                                  maxW="min(440px, calc(100vw - 24px))"
                                  maxH="260px"
                                  overflowY="auto"
                                  className="custom-scrollbar"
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
                                      <Select.ItemIndicator color={accentColor} />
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

                  <chakra.label {...labelStyles}>
                    <Text as="span">
                      Via{' '}
                      <Text as="span" color={accentColor}>
                        *
                      </Text>
                    </Text>
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:git-branch" width={15} height={15} />
                      </Box>
                      {(() => {
                        const _col2 = createListCollection({
                          items: [
                            {
                              value: '',
                              label: String(
                                !consulta
                                  ? 'Carregando vias…'
                                  : opcoes?.vias.length
                                    ? 'Selecione a via'
                                    : 'Nenhuma via disponível',
                              ),
                            },
                            ...(opcoes?.vias.map((via) => ({
                              value: String(via.id),
                              label: String(via.nome),
                            })) ?? []),
                          ],
                        });
                        return (
                          <Select.Root
                            collection={_col2}
                            disabled={!opcoes?.vias.length}
                            name="via_id"
                            positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                key={chave}
                                aria-required="true"
                                {...inputStyles}
                                pr={8}
                                textTransform="none"
                                letterSpacing="normal"
                                fontFamily="inherit"
                              >
                                <Select.ValueText
                                  placeholder={String(
                                    !consulta
                                      ? 'Carregando vias…'
                                      : opcoes?.vias.length
                                        ? 'Selecione a via'
                                        : 'Nenhuma via disponível',
                                  )}
                                  truncate
                                />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content
                                  bg="bg.surface"
                                  borderWidth="1px"
                                  borderColor="border.subtle"
                                  rounded="sm"
                                  shadow="lg"
                                  p={1}
                                  minW="var(--reference-width)"
                                  maxW="min(440px, calc(100vw - 24px))"
                                  maxH="260px"
                                  overflowY="auto"
                                  className="custom-scrollbar"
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
                                      <Select.ItemIndicator color={accentColor} />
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
                </SimpleGrid>

                {consulta?.erro && (
                  <Flex
                    flexWrap="wrap"
                    align="center"
                    justify="space-between"
                    gap={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                    bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                    px={3.5}
                    py={2.5}
                    fontSize="xs"
                    fontWeight="medium"
                    color={{ base: 'rose.700', _dark: 'rose.400' }}
                  >
                    <HStack as="p" role="alert" gap={2}>
                      <Icon icon="lucide:alert-circle" width={15} height={15} />
                      <Text as="span">{consulta.erro}</Text>
                    </HStack>
                    <Button
                      type="button"
                      variant="plain"
                      size="xs"
                      fontWeight="semibold"
                      textDecoration="underline"
                      color="inherit"
                      onClick={() => setRevisao((valor) => valor + 1)}
                    >
                      Tentar novamente
                    </Button>
                  </Flex>
                )}

                {/* Linha 2: Quantidades (Volume, Peso, Ocorrências) */}
                <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3.5}>
                  <chakra.label {...labelStyles}>
                    Volume (mL)
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:beaker" width={15} height={15} />
                      </Box>
                      <Input
                        name="volume_ml"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="9999999999.99"
                        step="0.01"
                        placeholder="Ex: 250"
                        {...numericInputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label {...labelStyles}>
                    Peso (g)
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:scale" width={15} height={15} />
                      </Box>
                      <Input
                        name="peso_g"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="9999999999.99"
                        step="0.01"
                        placeholder="Ex: 150"
                        {...numericInputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label {...labelStyles}>
                    Ocorrências
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:hash" width={15} height={15} />
                      </Box>
                      <Input
                        name="ocorrencias"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="2147483647"
                        step="1"
                        placeholder="Ex: 1"
                        {...numericInputStyles}
                      />
                    </Box>
                  </chakra.label>
                </SimpleGrid>

                {/* Observações + Botão Adicionar */}
                <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'flex-end' }} gap={3}>
                  <chakra.label {...labelStyles} flex={1}>
                    Observações
                    <Textarea
                      name="observacoes"
                      rows={2}
                      placeholder="Aspecto, coloração ou informações complementares..."
                      mt={1.5}
                      w="full"
                      resize="none"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      px={3}
                      py={2}
                      fontSize="sm"
                      fontFamily="inherit"
                      textTransform="none"
                      letterSpacing="normal"
                      fontWeight="normal"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        borderColor: 'border.strong',
                        outline: 'none',
                      }}
                    />
                  </chakra.label>

                  <Button
                    type="submit"
                    disabled={!opcoes?.itens.length || !opcoes.vias.length}
                    h="36px"
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                    bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
                    px={4}
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'brand.700', _dark: 'brand.300' }}
                    _hover={{ bg: { base: 'brand.100', _dark: 'brand.900/50' } }}
                    flexShrink={0}
                  >
                    <Icon icon="lucide:plus" width={15} height={15} />
                    Adicionar
                  </Button>
                </Flex>
              </Stack>
            </chakra.fieldset>
          </chakra.form>

          {/* Totais do Lote Atual */}
          <Box
            as="section"
            aria-label="Totais do lote atual"
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            p={4}
          >
            <Stack gap={3}>
              <HStack gap={2} borderBottomWidth="1px" borderColor="border.subtle" pb={2}>
                <Box color={accentColor}>
                  <Icon icon="lucide:calculator" width={14} height={14} />
                </Box>
                <Heading
                  as="h3"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.12em"
                  textTransform="uppercase"
                  color={accentColor}
                >
                  02 / TOTAIS DO LOTE ATUAL
                </Heading>
              </HStack>
              <BalancoTotais
                ganhos={totais.GANHO / 100}
                perdas={totais.PERDA / 100}
                saldo={(totais.GANHO - totais.PERDA) / 100}
              />
            </Stack>
          </Box>

          {/* Tabela de Itens Pendentes no Lote */}
          <Box
            as="section"
            aria-label="Itens do lote"
            overflow="hidden"
            rounded="sm"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
          >
            <BalancoTabela
              registros={lote}
              bloqueado={salvando}
              onRemover={(id) =>
                setLote((atual) =>
                  atual.filter((registro) => registro.idLocal !== id),
                )
              }
            />
          </Box>
        </Stack>
      </Box>

      {erro && (
        <Box mx={{ base: 4, sm: 6 }} my={2} flexShrink={0}>
          <HStack
            as="p"
            role="alert"
            gap={2.5}
            rounded="sm"
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
            borderLeftWidth="3px"
            borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
            bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
            px={3.5}
            py={2.5}
            fontSize="xs"
            fontWeight="medium"
            color={{ base: 'rose.700', _dark: 'rose.400' }}
          >
            <Box flexShrink={0}>
              <Icon icon="lucide:alert-circle" width={15} height={15} />
            </Box>
            <Text as="span">{erro}</Text>
          </HStack>
        </Box>
      )}

      <Flex
        as="footer"
        flexShrink={0}
        flexWrap="wrap"
        align="center"
        justify="space-between"
        gap={3}
        borderTopWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        px={{ base: 4, sm: 6 }}
        py={3.5}
      >
        <Text fontSize="11px" color="fg.muted">
          <Text as="span" color={accentColor} fontWeight="700">
            *
          </Text>{' '}
          Campos obrigatórios por item
        </Text>

        <HStack gap={2.5}>
          <Button
            type="button"
            variant="outline"
            disabled={salvando}
            onClick={cancelar}
            h="36px"
            rounded="sm"
            borderColor="border.subtle"
            bg="bg.surface"
            px={4}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={salvando || lote.length === 0}
            onClick={() => void salvar()}
            h="36px"
            rounded="sm"
            bg={{ base: 'brand.600', _dark: 'brand.500' }}
            px={5}
            fontSize="xs"
            fontWeight="semibold"
            color="white"
            _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
          >
            {salvando ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:save" width={15} height={15} />
            )}
            {salvando ? 'Salvando…' : 'Salvar Balanço Hídrico'}
          </Button>
        </HStack>
      </Flex>
    </Flex>
  );
}
