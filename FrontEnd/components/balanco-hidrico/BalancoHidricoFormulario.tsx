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
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: { base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' },
  bg: { base: 'white', _dark: 'slate.900' },
  pl: 10,
  pr: 3.5,
  py: 2.5,
  h: 'auto',
  fontSize: 'sm',
  fontWeight: 'normal',
  color: 'fg.primary',
  _placeholder: { color: 'slate.400' },
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
  _disabled: { opacity: 0.6 },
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
    <>
      <Box minH={0} flex={1} overflowY="auto" px={{ base: 4, sm: 6 }} py={5}>
        <Stack gap={5}>
          <chakra.form
            ref={form}
            onSubmit={adicionar}
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
            p={5}
          >
            <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
              <Stack gap={4}>
                {/* Cabeçalho da seção do formulário */}
                <Flex
                  flexWrap="wrap"
                  align="center"
                  justify="space-between"
                  gap={2}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  pb={3}
                >
                  <HStack gap={2.5}>
                    <Flex
                      h={7}
                      w={7}
                      align="center"
                      justify="center"
                      rounded="lg"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Icon icon="lucide:plus-circle" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Lançamento de Item no Lote
                      </Heading>
                      <Text fontSize="2xs" color="fg.muted">
                        Adicione entradas (ganhos) ou saídas (perdas) para compor o lote de registro
                      </Text>
                    </Box>
                  </HStack>

                  {lote.length > 0 && (
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      textTransform="none"
                    >
                      <HStack gap={1.5}>
                        <Box h={1.5} w={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                        <Text as="span">
                          {lote.length} {lote.length === 1 ? 'item no lote' : 'itens no lote'}
                        </Text>
                      </HStack>
                    </Badge>
                  )}
                </Flex>

                {/* Seletor de Tipo (Entrada / Saída) */}
                <chakra.fieldset border="none" p={0} m={0}>
                  <chakra.legend mb={2} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Tipo de registro
                  </chakra.legend>
                  <SimpleGrid columns={2} gap={3}>
                    {(['GANHO', 'PERDA'] as const).map((opcao) => {
                      const selecionado = tipo === opcao;
                      const config = tipos[opcao];
                      return (
                        <chakra.label key={opcao} cursor="pointer">
                          <RadioGroup.Root srOnly value={selecionado ? String(opcao) : ''} onValueChange={() => {
                              setTipo(opcao);
                              setRevisao((valor) => valor + 1);
                              setErro('');
                            }} name={tipoId}><RadioGroup.Item value={String(opcao)}><RadioGroup.ItemHiddenInput /></RadioGroup.Item></RadioGroup.Root>
                          <Flex
                            as="span"
                            align="center"
                            justify="center"
                            gap={2.5}
                            rounded="xl"
                            borderWidth="1px"
                            p={3}
                            fontSize="xs"
                            fontWeight="bold"
                            transition="all 0.15s"
                            bg={selecionado ? config.checkedBg : { base: 'white', _dark: 'slate.900' }}
                            borderColor={selecionado ? config.checkedBorderColor : 'border.subtle'}
                            color={selecionado ? config.checkedColor : 'fg.secondary'}
                            shadow={selecionado ? 'xs' : 'none'}
                            _hover={{
                              borderColor: selecionado ? config.checkedBorderColor : 'border.strong',
                            }}
                          >
                            <Icon icon={config.icone} width={16} height={16} />
                            {config.rotulo}
                          </Flex>
                        </chakra.label>
                      );
                    })}
                  </SimpleGrid>
                </chakra.fieldset>

                {/* Linha 1: Data, Hora, Item e Via */}
                <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={3.5}>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Data
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="slate.400"
                        zIndex={1}
                      >
                        <Icon icon="lucide:calendar" width={16} height={16} />
                      </Box>
                      <Input
                        required
                        type="date"
                        value={horario.data}
                        onChange={(event) =>
                          setHorario({ ...horario, data: event.target.value })
                        }
                        {...inputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Hora
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="slate.400"
                        zIndex={1}
                      >
                        <Icon icon="lucide:clock" width={16} height={16} />
                      </Box>
                      <Input
                        required
                        type="time"
                        value={horario.hora}
                        onChange={(event) =>
                          setHorario({ ...horario, hora: event.target.value })
                        }
                        {...inputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Item
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="slate.400"
                        zIndex={1}
                      >
                        <Icon icon="lucide:droplet" width={16} height={16} />
                      </Box>
                      {(() => {
                        const _col1 = createListCollection({ items: [{ value: '', label: String(!consulta
                              ? 'Carregando itens…'
                              : opcoes?.itens.length
                                ? 'Selecione o item'
                                : 'Nenhum item disponível') }, ...(opcoes?.itens.map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? [])] });
                        return (
                          <Select.Root collection={_col1} disabled={!opcoes?.itens.length} name="item_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger key={chave} aria-required="true" {...inputStyles}>
                                <Select.ValueText placeholder={String(!consulta
                              ? 'Carregando itens…'
                              : opcoes?.itens.length
                                ? 'Selecione o item'
                                : 'Nenhum item disponível')} truncate />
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

                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Via
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="slate.400"
                        zIndex={1}
                      >
                        <Icon icon="lucide:git-branch" width={16} height={16} />
                      </Box>
                      {(() => {
                        const _col2 = createListCollection({ items: [{ value: '', label: String(!consulta
                              ? 'Carregando vias…'
                              : opcoes?.vias.length
                                ? 'Selecione a via'
                                : 'Nenhuma via disponível') }, ...(opcoes?.vias.map((via) => ({ value: String(via.id), label: String(via.nome) })) ?? [])] });
                        return (
                          <Select.Root collection={_col2} disabled={!opcoes?.vias.length} name="via_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger key={chave} aria-required="true" {...inputStyles}>
                                <Select.ValueText placeholder={String(!consulta
                              ? 'Carregando vias…'
                              : opcoes?.vias.length
                                ? 'Selecione a via'
                                : 'Nenhuma via disponível')} truncate />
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
                  </chakra.label>
                </SimpleGrid>

                {consulta?.erro && (
                  <Flex
                    flexWrap="wrap"
                    align="center"
                    justify="space-between"
                    gap={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                    bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' }}
                    px={3.5}
                    py={2.5}
                    fontSize="xs"
                    fontWeight="medium"
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                  >
                    <HStack as="p" role="alert" gap={2}>
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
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
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Volume (mL)
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="slate.400"
                        zIndex={1}
                      >
                        <Icon icon="lucide:beaker" width={16} height={16} />
                      </Box>
                      <Input
                        name="volume_ml"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="9999999999.99"
                        step="0.01"
                        placeholder="Ex: 250"
                        {...inputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Peso (g)
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="slate.400"
                        zIndex={1}
                      >
                        <Icon icon="lucide:scale" width={16} height={16} />
                      </Box>
                      <Input
                        name="peso_g"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="9999999999.99"
                        step="0.01"
                        placeholder="Ex: 150"
                        {...inputStyles}
                      />
                    </Box>
                  </chakra.label>

                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Ocorrências
                    <Box position="relative" mt={1.5}>
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="slate.400"
                        zIndex={1}
                      >
                        <Icon icon="lucide:hash" width={16} height={16} />
                      </Box>
                      <Input
                        name="ocorrencias"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="2147483647"
                        step="1"
                        placeholder="Ex: 1"
                        {...inputStyles}
                      />
                    </Box>
                  </chakra.label>
                </SimpleGrid>

                {/* Observações + Botão Adicionar */}
                <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'flex-end' }} gap={3}>
                  <chakra.label
                    display="block"
                    flex={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                  >
                    Observações
                    <Textarea
                      name="observacoes"
                      rows={2}
                      placeholder="Aspecto, coloração ou informações complementares..."
                      mt={1.5}
                      w="full"
                      resize="none"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={{ base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' }}
                      bg={{ base: 'white', _dark: 'slate.900' }}
                      px={3.5}
                      py={2}
                      fontSize="sm"
                      fontWeight="normal"
                      color="fg.primary"
                      _placeholder={{ color: 'slate.400' }}
                      _focus={{
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                        outline: 'none',
                      }}
                    />
                  </chakra.label>

                  <Button
                    type="submit"
                    disabled={!opcoes?.itens.length || !opcoes.vias.length}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                    bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.5)' }}
                    px={5}
                    py={2.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'blue.700', _dark: 'blue.300' }}
                    _hover={{ bg: { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' } }}
                    flexShrink={0}
                  >
                    <Icon icon="lucide:plus" width={16} height={16} />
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
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
            p={4}
          >
            <Stack gap={2.5}>
              <HStack gap={2}>
                <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  <Icon icon="lucide:calculator" width={16} height={16} />
                </Box>
                <Heading as="h3" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Totais do lote atual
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
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            shadow="xs"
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
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
            bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' }}
            px={3.5}
            py={2.5}
            fontSize="sm"
            fontWeight="medium"
            color={{ base: 'rose.700', _dark: 'rose.300' }}
          >
            <Box flexShrink={0}>
              <Icon icon="lucide:alert-circle" width={16} height={16} />
            </Box>
            <Text as="span">{erro}</Text>
          </HStack>
        </Box>
      )}

      <Flex
        as="footer"
        flexShrink={0}
        flexWrap="wrap"
        justify="flex-end"
        gap={3}
        borderTopWidth="1px"
        borderColor="border.subtle"
        bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
        px={{ base: 4, sm: 6 }}
        py={4}
      >
        <Button
          type="button"
          variant="outline"
          disabled={salvando}
          onClick={cancelar}
          rounded="xl"
          borderColor="border.subtle"
          bg={{ base: 'white', _dark: 'slate.800' }}
          px={4}
          py={2.5}
          fontSize="xs"
          fontWeight="semibold"
          color="fg.secondary"
          _hover={{ bg: { base: 'slate.100', _dark: 'slate.700' } }}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          disabled={salvando || lote.length === 0}
          onClick={() => void salvar()}
          rounded="xl"
          bg="blue.600"
          px={5}
          py={2.5}
          fontSize="xs"
          fontWeight="semibold"
          color="white"
          shadow="sm"
          _hover={{ bg: 'blue.700' }}
        >
          {salvando ? (
            <Spinner size="xs" color="white" />
          ) : (
            <Icon icon="lucide:save" width={16} height={16} />
          )}
          {salvando ? 'Salvando…' : 'Salvar Balanço Hídrico'}
        </Button>
      </Flex>
    </>
  );
}
