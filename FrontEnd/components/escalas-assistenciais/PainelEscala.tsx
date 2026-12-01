import {
  useEffect,
  useId,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react';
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
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can, useCan } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import {
  escalaAssistencialService,
  type PontuacoesEscala,
  type RegistroEscala,
  type ScoreEscala,
  type TipoEscala,
} from '@/services/escalaAssistencialService';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';
import { classificarBraden, type CampoEscala } from './escalas';
import { alertaParametroNews, classificarNews } from './news';

const limite = 15;
const dataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

const inputStyles = {
  display: 'block',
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
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
} as const;

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

type Valores<T extends TipoEscala> = Partial<PontuacoesEscala<T>>;

const iconesCampos: Record<string, string> = {
  abertura_ocular: 'lucide:eye',
  resposta_verbal: 'lucide:message-square',
  resposta_motora: 'lucide:hand',
  reatividade_pupilar: 'lucide:sun',
  percepcao_sensorial: 'lucide:sparkles',
  umidade: 'lucide:droplets',
  atividade: 'lucide:footprints',
  mobilidade: 'lucide:move',
  nutricao: 'lucide:utensils',
  friccao_cisalhamento: 'lucide:layers',
  frequencia_respiratoria: 'lucide:wind',
  frequencia_cardiaca: 'lucide:heart-pulse',
  pressao_sistolica: 'lucide:gauge',
  temperatura: 'lucide:thermometer',
  nivel_consciencia: 'lucide:brain',
};

type NivelSemantica = 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';

function estiloSemantica(nivel: NivelSemantica) {
  switch (nivel) {
    case 'emerald':
      return {
        bg: { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.3)' },
        color: { base: 'emerald.700', _dark: 'emerald.300' },
        borderColor: { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' },
        dotBg: 'emerald.500',
      };
    case 'sky':
      return {
        bg: { base: 'sky.50', _dark: 'rgba(12, 74, 110, 0.3)' },
        color: { base: 'sky.700', _dark: 'sky.300' },
        borderColor: { base: 'sky.200', _dark: 'rgba(7, 89, 133, 0.6)' },
        dotBg: 'sky.500',
      };
    case 'amber':
      return {
        bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.3)' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        borderColor: { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' },
        dotBg: 'amber.500',
      };
    case 'rose':
      return {
        bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' },
        color: { base: 'rose.700', _dark: 'rose.300' },
        borderColor: { base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' },
        dotBg: 'rose.500',
      };
    default:
      return {
        bg: { base: 'slate.100', _dark: 'slate.800' },
        color: { base: 'slate.700', _dark: 'slate.300' },
        borderColor: { base: 'slate.200', _dark: 'slate.700' },
        dotBg: 'slate.400',
      };
  }
}

function semanticaScore(escala: TipoEscala, score: ScoreEscala | undefined, parametroTres = false): {
  nivel: NivelSemantica;
  descricao: string;
} {
  if (score === undefined) {
    return { nivel: 'slate', descricao: 'Preencha todos os domínios' };
  }
  if (score === 'NT') {
    return { nivel: 'slate', descricao: 'Não testável' };
  }
  if (escala === 'glasgow') {
    if (score <= 8) return { nivel: 'rose', descricao: 'Comprometimento grave (≤ 8)' };
    if (score <= 12) return { nivel: 'amber', descricao: 'Comprometimento moderado (9–12)' };
    return { nivel: 'emerald', descricao: 'Comprometimento leve / alerta (≥ 13)' };
  }
  if (escala === 'news') return classificarNews(score, parametroTres);
  // Braden
  if (score <= 12) return { nivel: 'rose', descricao: classificarBraden(score) };
  if (score <= 14) return { nivel: 'amber', descricao: classificarBraden(score) };
  if (score <= 18) return { nivel: 'sky', descricao: classificarBraden(score) };
  return { nivel: 'emerald', descricao: classificarBraden(score) };
}

function pontuacaoCampo<C extends string>(campo: CampoEscala<C>, valor: unknown) {
  if (valor === undefined) return;
  const numero = Number(valor);
  if (campo.medida) {
    const escala = campo.medida.passo === 1 ? 1 : 10;
    if (numero < 0 || numero > campo.medida.maximo || !Number.isInteger(numero * escala)) return;
  } else if (!campo.opcoes.some(([opcao]) => opcao === numero)) {
    return;
  }
  return campo.pontuar ? campo.pontuar(numero) : numero;
}

export function PainelEscala<T extends TipoEscala>({
  escala,
  campos,
  calcularScore,
  valores,
  setValores,
  internacaoId,
  ativa,
  salvando,
  setSalvando,
}: {
  escala: T;
  campos: CampoEscala<keyof PontuacoesEscala<T> & string>[];
  calcularScore: (valores: PontuacoesEscala<T>) => ScoreEscala;
  valores: Valores<T>;
  setValores: Dispatch<SetStateAction<Valores<T>>>;
  internacaoId: number;
  ativa: boolean;
  salvando: boolean;
  setSalvando: (salvando: boolean) => void;
}) {
  const formId = useId();
  const podeConsultar = useCan({ permission: 'escala_assistencial:ler' });
  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);
  const [erroSalvar, setErroSalvar] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [resultado, setResultado] = useState<{
    chave: string;
    dados?: PaginatedResponse<RegistroEscala<T>>;
    erro?: string;
  }>();
  const chave = `${internacaoId}/${escala}/${pagina}/${revisao}`;
  const historico = podeConsultar && resultado?.chave === chave ? resultado : undefined;
  const qtdPreenchidos = campos.filter((campo) => pontuacaoCampo(campo, valores[campo.chave]) !== undefined).length;
  const completo = qtdPreenchidos === campos.length;
  const pontuacoes = completo ? (valores as PontuacoesEscala<T>) : undefined;
  const score = pontuacoes ? calcularScore(pontuacoes) : undefined;
  const comTresPontos = (obter: (chave: keyof PontuacoesEscala<T> & string) => unknown) =>
    escala === 'news' && campos.some((campo) => pontuacaoCampo(campo, obter(campo.chave)) === 3);
  const parametroTres = comTresPontos((campo) => valores[campo]);

  function alterarCampo(chave: keyof PontuacoesEscala<T> & string, valor: number | undefined) {
    setValores((anterior) => ({ ...anterior, [chave]: valor }));
    setErroSalvar('');
    setMensagem('');
  }

  useEffect(() => {
    if (!podeConsultar) return;
    const controller = new AbortController();
    void escalaAssistencialService
      .listar(internacaoId, escala, (pagina - 1) * limite, limite, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setResultado({ chave, dados });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResultado({
            chave,
            erro: getApiErrorMessage(error, 'Não foi possível carregar o histórico.'),
          });
        }
      });
    return () => controller.abort();
  }, [internacaoId, escala, pagina, chave, podeConsultar]);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pontuacoes || !ativa || salvando) return;
    setSalvando(true);
    setErroSalvar('');
    setMensagem('');
    try {
      await escalaAssistencialService.criar(internacaoId, escala, pontuacoes);
      setValores({});
      setPagina(1);
      setRevisao((valor) => valor + 1);
      setMensagem('Avaliação salva.');
    } catch (error) {
      setErroSalvar(getApiErrorMessage(error, 'Não foi possível salvar a avaliação.'));
    } finally {
      setSalvando(false);
    }
  }

  const registros = historico?.dados?.dados ?? [];
  const ultimaAvaliacao = pagina === 1 ? registros[0] : undefined;
  const infoScoreAtual = semanticaScore(escala, score, parametroTres);
  const coresScoreAtual = estiloSemantica(infoScoreAtual.nivel);

  return (
    <>
      <Box minH={0} flex={1} overflowY="auto" px={{ base: 4, sm: 6 }} py={5}>
        <Stack gap={5}>
          {escala === 'news' && (
            <Text
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' }}
              bg={{ base: 'amber.50', _dark: 'rgba(69, 26, 3, 0.3)' }}
              px={3.5}
              py={2.5}
              fontSize="xs"
              color={{ base: 'amber.800', _dark: 'amber.200' }}
            >
              <Text as="strong" fontWeight="bold">NEWS — protocolo local.</Text> A pontuação usa cinco parâmetros, sem SpO₂ ou oxigênio suplementar, e adota a regra local de consciência. Para aplicar o NEWS2 oficial, consulte o protocolo clínico da unidade.
            </Text>
          )}

          {/* Card de Destaque da Última Avaliação Registrada */}
          {ultimaAvaliacao && (
            <Box
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
              p={4}
            >
              <Flex flexWrap="wrap" align="center" justify="space-between" gap={3}>
                <Flex align="center" gap={3} minW={0}>
                  <Flex
                    h={10}
                    w={10}
                    flexShrink={0}
                    align="center"
                    justify="center"
                    rounded="xl"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    shadow="xs"
                  >
                    <Icon
                      icon={escala === 'glasgow' ? 'lucide:brain' : 'lucide:shield-alert'}
                      width={20}
                      height={20}
                    />
                  </Flex>
                  <Box minW={0}>
                    <Flex flexWrap="wrap" align="center" gap={2}>
                      <Text as="span" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Última avaliação registrada
                      </Text>
                      <HStack
                        as="span"
                        display="inline-flex"
                        gap={1}
                        rounded="md"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        px={2}
                        py={0.5}
                        fontSize="2xs"
                        fontWeight="medium"
                        color="fg.secondary"
                      >
                        <Box color="slate.400">
                          <Icon icon="lucide:clock" width={12} height={12} />
                        </Box>
                        <Text as="span">{dataHora.format(new Date(ultimaAvaliacao.data_hora_registro))}</Text>
                      </HStack>
                    </Flex>
                    <Text mt={0.5} truncate fontSize="xs" color="fg.muted">
                      Profissional:{' '}
                      <Text as="span" fontWeight="semibold" color="fg.secondary">
                        {ultimaAvaliacao.usuario.nome}
                      </Text>
                    </Text>
                  </Box>
                </Flex>

                {(() => {
                  const infoUltima = semanticaScore(escala, ultimaAvaliacao.score_total, comTresPontos((campo) => ultimaAvaliacao[campo]));
                  const estiloUltima = estiloSemantica(infoUltima.nivel);
                  return (
                    <HStack gap={2.5}>
                      <Box textAlign="right">
                        <Text display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted">
                          Score anterior
                        </Text>
                        <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                          {infoUltima.descricao}
                        </Text>
                      </Box>
                      <Flex
                        as="span"
                        display="inline-flex"
                        align="center"
                        gap={1.5}
                        rounded="xl"
                        borderWidth="1px"
                        px={3}
                        py={1.5}
                        fontSize="sm"
                        fontWeight="bold"
                        fontVariantNumeric="tabular-nums"
                        bg={estiloUltima.bg}
                        color={estiloUltima.color}
                        borderColor={estiloUltima.borderColor}
                      >
                        <Box h={2} w={2} rounded="full" bg={estiloUltima.dotBg} />
                        {ultimaAvaliacao.score_total}
                      </Flex>
                    </HStack>
                  );
                })()}
              </Flex>
            </Box>
          )}

          {/* Formulário de Nova Avaliação */}
          {ativa && (
            <Can permission="escala_assistencial:criar">
              <chakra.form
                id={formId}
                onSubmit={salvar}
                rounded="2xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                p={5}
              >
                <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
                  <Stack gap={4}>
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
                          <Icon icon="lucide:clipboard-pen" width={16} height={16} />
                        </Flex>
                        <Box>
                          <chakra.legend fontSize="xs" fontWeight="bold" color="fg.primary">
                            Nova avaliação
                          </chakra.legend>
                          <Text fontSize="2xs" color="fg.muted">
                            {escala === 'glasgow'
                              ? 'Selecione a melhor resposta em cada parâmetro neurológico'
                              : escala === 'news'
                                ? 'Informe os valores medidos e selecione o nível de consciência.'
                                : 'Avalie cada domínio para calcular o risco de lesão por pressão'}
                          </Text>
                        </Box>
                      </HStack>

                      <Badge
                        colorPalette={completo ? 'emerald' : 'slate'}
                        variant="subtle"
                        rounded="full"
                        px={2.5}
                        py={0.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        fontVariantNumeric="tabular-nums"
                        textTransform="none"
                      >
                        <HStack gap={1.5}>
                          <Box h={1.5} w={1.5} rounded="full" bg={completo ? 'emerald.500' : 'slate.400'} />
                          <Text as="span">
                            {qtdPreenchidos} de {campos.length} preenchidos
                          </Text>
                        </HStack>
                      </Badge>
                    </Flex>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      {campos.map((campo) => {
                        const { chave, rotulo, opcoes, medida } = campo;
                        const valorAtual = valores[chave];
                        const pontos = pontuacaoCampo(campo, valorAtual);
                        const naoTestavel = escala !== 'news' && pontos === 99;
                        const invalido = valorAtual !== undefined && pontos === undefined;
                        const iconeCampo = iconesCampos[chave] || 'lucide:check-circle-2';
                        const isSubtraido = chave === 'reatividade_pupilar';

                        return (
                          <chakra.label
                            key={chave}
                            display="block"
                            minW={0}
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.secondary"
                          >
                            <Flex as="span" align="center" justify="space-between" gap={2}>
                              <Text as="span">{rotulo}</Text>
                              {pontos !== undefined && (
                                <Badge
                                  colorPalette={naoTestavel ? 'slate' : isSubtraido ? 'amber' : 'blue'}
                                  variant="subtle"
                                  rounded="md"
                                  px={1.5}
                                  py={0.5}
                                  fontSize="2xs"
                                  fontWeight="bold"
                                  fontVariantNumeric="tabular-nums"
                                  textTransform="none"
                                >
                                  {naoTestavel
                                    ? 'NT'
                                    : isSubtraido
                                      ? `−${pontos} pt`
                                      : `+${pontos} pt`}
                                </Badge>
                              )}
                            </Flex>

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
                                <Icon icon={iconeCampo} width={16} height={16} />
                              </Box>
                              {medida ? (
                                <Input
                                  type="number"
                                  required
                                  min={0}
                                  max={medida.maximo}
                                  step={medida.passo}
                                  inputMode={medida.passo === 1 ? 'numeric' : 'decimal'}
                                  aria-invalid={invalido}
                                  value={valorAtual === undefined ? '' : Number(valorAtual)}
                                  onChange={(event) => {
                                    const numero = event.target.valueAsNumber;
                                    alterarCampo(chave, Number.isFinite(numero) ? numero : undefined);
                                  }}
                                  {...inputStyles}
                                />
                              ) : (
                                (() => {
                                  const _col1 = createListCollection({ items: [{ value: '', label: "Selecione" }, ...opcoes.map(([valor, texto]) => ({ value: String(valor), label: `${valor}- ${texto}` }))] });
                                  return (
                                    <Select.Root collection={_col1} value={[String((valorAtual === undefined ? '' : Number(valorAtual)) ?? '')]} onValueChange={(details) => {
                                      const valor = (details.value[0] ?? '');
                                      alterarCampo(chave, valor === '' ? undefined : Number(valor));
                                    }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                      <Select.HiddenSelect />
                                      <Select.Control>
                                        <Select.Trigger aria-required="true" {...inputStyles}>
                                          <Select.ValueText placeholder="Selecione" truncate />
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
                                })()
                              )}
                            </Box>
                            {invalido && medida && (
                              <Text as="span" mt={1} display="block" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                                {medida.passo === 1 ? 'Informe um inteiro válido.' : 'Informe uma temperatura válida com até uma casa decimal.'}
                              </Text>
                            )}
                          </chakra.label>
                        );
                      })}
                    </SimpleGrid>
                  </Stack>
                </chakra.fieldset>
              </chakra.form>
            </Can>
          )}

          {mensagem && (
            <HStack
              as="p"
              role="status"
              gap={2}
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' }}
              bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.3)' }}
              px={3.5}
              py={2.5}
              fontSize="xs"
              fontWeight="semibold"
              color={{ base: 'emerald.700', _dark: 'emerald.300' }}
            >
              <Box flexShrink={0}>
                <Icon icon="lucide:check-circle-2" width={16} height={16} />
              </Box>
              <Text as="span">{mensagem}</Text>
            </HStack>
          )}

          {/* Histórico de Avaliações */}
          {podeConsultar ? (
            <Box as="section">
              <Stack gap={2.5}>
                <Flex flexWrap="wrap" align="center" justify="space-between" gap={2}>
                  <HStack as="h3" gap={2} fontSize="xs" fontWeight="bold" color="fg.secondary">
                    <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                      <Icon icon="lucide:history" width={16} height={16} />
                    </Box>
                    <Text as="span">Histórico de avaliações</Text>
                  </HStack>
                  {historico?.dados && (
                    <Text fontSize="2xs" fontWeight="medium" color="fg.muted">
                      {historico.dados.total}{' '}
                      {historico.dados.total === 1 ? 'registro' : 'registros'}
                    </Text>
                  )}
                </Flex>

                <Box
                  overflow="hidden"
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  shadow="xs"
                >
                  {!historico ? (
                    <TableSkeleton rows={3} cols={4} />
                  ) : historico.erro ? (
                    <Stack gap={3} p={5}>
                      <HStack
                        as="p"
                        role="alert"
                        gap={2.5}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                        bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' }}
                        px={4}
                        py={3}
                        fontSize="sm"
                        fontWeight="medium"
                        color={{ base: 'rose.700', _dark: 'rose.300' }}
                      >
                        <Box flexShrink={0}>
                          <Icon icon="lucide:alert-circle" width={20} height={20} />
                        </Box>
                        <Text as="span">{historico.erro}</Text>
                      </HStack>
                      <Box>
                        <Button
                          type="button"
                          onClick={() => setRevisao((valor) => valor + 1)}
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
                          <Icon icon="lucide:rotate-ccw" width={16} height={16} />
                          Tentar novamente
                        </Button>
                      </Box>
                    </Stack>
                  ) : historico.dados?.dados.length ? (
                    <>
                      <Box overflowX="auto">
                        <Table.Root size="sm" w="full" textAlign="left">
                          <Table.Header
                            position="sticky"
                            top={0}
                            zIndex={10}
                            borderBottomWidth="1px"
                            borderColor="border.subtle"
                            bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                            backdropFilter="blur(4px)"
                          >
                            <Table.Row bg="transparent">
                              {['Data e hora', 'Registrado por', 'Pontuação', 'Ações'].map(
                                (coluna) => (
                                  <Table.ColumnHeader
                                    key={coluna}
                                    whiteSpace="nowrap"
                                    px={4}
                                    py={3.5}
                                    fontSize="xs"
                                    fontWeight="semibold"
                                    color="fg.muted"
                                    textTransform="none"
                                  >
                                    {coluna}
                                  </Table.ColumnHeader>
                                ),
                              )}
                            </Table.Row>
                          </Table.Header>
                          <Table.Body>
                            {historico.dados.dados.map((registro) => {
                              const infoReg = semanticaScore(escala, registro.score_total, comTresPontos((campo) => registro[campo]));
                              const estiloReg = estiloSemantica(infoReg.nivel);

                              return (
                                <Table.Row
                                  key={registro.id}
                                  borderBottomWidth="1px"
                                  borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.6)' }}
                                  transition="background 0.15s"
                                  _hover={{ bg: { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                                >
                                  <Table.Cell
                                    whiteSpace="nowrap"
                                    px={4}
                                    py={3.5}
                                    verticalAlign="top"
                                    fontWeight="medium"
                                    fontVariantNumeric="tabular-nums"
                                    color="fg.primary"
                                  >
                                    <HStack gap={1.5} display="inline-flex">
                                      <Box color="slate.400" flexShrink={0}>
                                        <Icon icon="lucide:clock" width={14} height={14} />
                                      </Box>
                                      <Text as="span">{dataHora.format(new Date(registro.data_hora_registro))}</Text>
                                    </HStack>
                                  </Table.Cell>
                                  <Table.Cell px={4} py={3.5} verticalAlign="top" fontWeight="medium" color="fg.secondary">
                                    {registro.usuario.nome}
                                  </Table.Cell>
                                  <Table.Cell px={4} py={3.5} verticalAlign="top">
                                    <Flex flexWrap="wrap" align="center" gap={2}>
                                      <Flex
                                        as="span"
                                        display="inline-flex"
                                        align="center"
                                        gap={1.5}
                                        rounded="lg"
                                        borderWidth="1px"
                                        px={2.5}
                                        py={1}
                                        fontSize="xs"
                                        fontWeight="semibold"
                                        fontVariantNumeric="tabular-nums"
                                        bg={estiloReg.bg}
                                        color={estiloReg.color}
                                        borderColor={estiloReg.borderColor}
                                      >
                                        <Box h={1.5} w={1.5} rounded="full" bg={estiloReg.dotBg} />
                                        {registro.score_total}
                                      </Flex>
                                      {escala === 'braden' &&
                                        typeof registro.score_total === 'number' && (
                                          <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                                            {classificarBraden(registro.score_total)}
                                          </Text>
                                        )}
                                    </Flex>
                                  </Table.Cell>
                                  <Table.Cell px={4} py={3.5} verticalAlign="top">
                                    <chakra.details fontSize="xs">
                                      <chakra.summary
                                        display="inline-flex"
                                        cursor="pointer"
                                        listStyleType="none"
                                        alignItems="center"
                                        gap={1.5}
                                        rounded="lg"
                                        borderWidth="1px"
                                        borderColor="border.subtle"
                                        bg={{ base: 'white', _dark: 'slate.800' }}
                                        px={2.5}
                                        py={1}
                                        fontWeight="semibold"
                                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                                        transition="all 0.15s"
                                        _hover={{
                                          borderColor: 'blue.300',
                                          bg: { base: 'rgba(239, 246, 255, 0.5)', _dark: 'slate.700' },
                                        }}
                                      >
                                        <Icon icon="lucide:list-checks" width={14} height={14} />
                                        Ver respostas
                                      </chakra.summary>
                                      <SimpleGrid
                                        as="dl"
                                        mt={2.5}
                                        gap={2}
                                        rounded="xl"
                                        borderWidth="1px"
                                        borderColor="border.subtle"
                                        bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                                        p={3}
                                        columns={{ base: 1, sm: 2 }}
                                      >
                                        {campos.map(({ chave, rotulo, opcoes, medida }) => {
                                          const valor = Number(registro[chave]);
                                          return (
                                            <Box
                                              key={chave}
                                              rounded="lg"
                                              borderWidth="1px"
                                              borderColor="border.subtle"
                                              bg="bg.surface"
                                              px={2.5}
                                              py={1.5}
                                            >
                                              <Box as="dt" fontSize="2xs" fontWeight="semibold" color="fg.muted">
                                                {rotulo}
                                              </Box>
                                              <Box as="dd" mt={0.5} fontSize="xs" fontWeight="bold" color="fg.primary">
                                                {medida
                                                  ? `${decimal.format(valor)} ${medida.unidade}`
                                                  : `${valor} - ${opcoes.find(([opcao]) => opcao === valor)?.[1] ?? ''}`}
                                              </Box>
                                            </Box>
                                          );
                                        })}
                                      </SimpleGrid>
                                    </chakra.details>
                                  </Table.Cell>
                                </Table.Row>
                              );
                            })}
                          </Table.Body>
                        </Table.Root>
                      </Box>

                      {historico.dados.total_paginas > 1 && (
                        <Box
                          px={5}
                          py={3.5}
                          bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
                          borderTopWidth="1px"
                          borderColor="border.subtle"
                          flexShrink={0}
                          mt="auto"
                        >
                          <Pagination
                            paginaAtual={pagina}
                            totalPaginas={historico.dados.total_paginas}
                            totalRegistros={historico.dados.total}
                            onPageChange={setPagina}
                          />
                        </Box>
                      )}
                    </>
                  ) : (
                    <EmptyState
                      title="Nenhuma avaliação registrada"
                      description="As avaliações desta escala aparecerão aqui."
                      icon={<Icon icon="lucide:clipboard-list" width={28} height={28} />}
                    />
                  )}
                </Box>
              </Stack>
            </Box>
          ) : (
            <Text fontSize="xs" color="fg.muted">
              A consulta do histórico requer permissão de leitura das escalas.
            </Text>
          )}
        </Stack>
      </Box>

      {ativa && (
        <Can permission="escala_assistencial:criar">
          <Box
            as="footer"
            flexShrink={0}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
            px={{ base: 4, sm: 6 }}
            py={4}
          >
            {erroSalvar && (
              <HStack
                as="p"
                role="alert"
                mb={3}
                gap={2}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' }}
                px={3.5}
                py={2}
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'rose.700', _dark: 'rose.300' }}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erroSalvar}</Text>
              </HStack>
            )}

            <Flex flexWrap="wrap" align="center" justify="space-between" gap={4}>
              <Flex aria-live="polite" flexWrap="wrap" align="center" gap={3}>
                <HStack
                  gap={2.5}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  px={3.5}
                  py={2}
                  shadow="xs"
                >
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Pontuação total {escala === 'glasgow' && '(GCS-P)'}
                  </Text>
                  <Text as="strong" fontSize="lg" fontWeight="bold" fontVariantNumeric="tabular-nums" color="fg.primary">
                    {score ?? '—'}
                  </Text>
                </HStack>

                {score === 'NT' && (
                  <Badge
                    colorPalette="slate"
                    variant="subtle"
                    rounded="full"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    px={3}
                    py={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    textTransform="none"
                  >
                    Não testável
                  </Badge>
                )}

                {typeof score === 'number' && (
                  <Flex
                    as="span"
                    display="inline-flex"
                    align="center"
                    gap={1.5}
                    rounded="full"
                    borderWidth="1px"
                    px={3}
                    py={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={coresScoreAtual.bg}
                    color={coresScoreAtual.color}
                    borderColor={coresScoreAtual.borderColor}
                  >
                    <Box h={2} w={2} rounded="full" bg={coresScoreAtual.dotBg} />
                    {infoScoreAtual.descricao}
                  </Flex>
                )}
                {escala === 'news' && parametroTres && (score === undefined || (typeof score === 'number' && score >= 7)) && (
                  <Text as="span" fontSize="xs" fontWeight="semibold" color={{ base: 'amber.800', _dark: 'amber.300' }}>
                    {alertaParametroNews} (parâmetro com 3 pontos)
                  </Text>
                )}
              </Flex>

              <Button
                type="submit"
                form={formId}
                disabled={salvando || !completo}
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
                {salvando ? 'Salvando…' : 'Salvar avaliação'}
              </Button>
            </Flex>
          </Box>
        </Can>
      )}
    </>
  );
}
