import { Fragment, useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { sinalVitalService } from '@/services/sinalVitalService';
import { getApiErrorMessage } from '@/utils/apiError';

const medidas = [
  {
    campo: 'temperatura',
    rotulo: 'Temperatura (°C)',
    icone: 'lucide:thermometer',
    placeholder: 'Ex: 36.5',
    referencia: 'Ref: 36,0 a 37,2 °C',
    max: 999.99,
    step: 0.01,
  },
  {
    campo: 'frequencia_cardiaca',
    rotulo: 'Frequência cardíaca (bpm)',
    icone: 'lucide:heart-pulse',
    placeholder: 'Ex: 78',
    referencia: 'Ref: 60 a 100 bpm',
  },
  {
    campo: 'pas',
    rotulo: 'PAS (mmHg)',
    icone: 'lucide:arrow-up-circle',
    placeholder: 'Ex: 120',
    referencia: 'Sistólica (90–139 mmHg)',
  },
  {
    campo: 'pad',
    rotulo: 'PAD (mmHg)',
    icone: 'lucide:arrow-down-circle',
    placeholder: 'Ex: 80',
    referencia: 'Diastólica (60–89 mmHg)',
  },
  {
    campo: 'frequencia_respiratoria',
    rotulo: 'Frequência respiratória (irpm)',
    icone: 'lucide:activity',
    placeholder: 'Ex: 16',
    referencia: 'Ref: 12 a 20 irpm',
  },
  {
    campo: 'saturacao_o2',
    rotulo: 'Saturação de O₂ (%)',
    icone: 'lucide:wind',
    placeholder: 'Ex: 98',
    referencia: 'Ref: 95 a 100%',
    max: 100,
  },
  {
    campo: 'glicemia',
    rotulo: 'Glicemia (mg/dL)',
    icone: 'lucide:droplet',
    placeholder: 'Ex: 95',
    referencia: 'Jejum: 70 a 99 mg/dL',
  },
  {
    campo: 'escala_dor',
    rotulo: 'Escala de dor (0 a 10)',
    icone: 'lucide:smile-plus',
    placeholder: '0 a 10',
    referencia: '0 = Sem dor • 10 = Dor máxima',
    max: 10,
  },
] as const;

const inputStyles = {
  w: 'full',
  pl: 9,
  pr: 3,
  h: '38px',
  fontSize: 'sm',
  fontFamily: 'mono',
  fontVariantNumeric: 'tabular-nums',
  fontWeight: 'normal',
  textTransform: 'none',
  letterSpacing: 'normal',
  rounded: 'sm',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  color: 'fg.primary',
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'border.strong',
    outline: 'none',
  },
  _disabled: { opacity: 0.6 },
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
  const valor = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value;
  return {
    data: `${valor('year')}-${valor('month')}-${valor('day')}`,
    hora: `${valor('hour')}:${valor('minute')}`,
  };
}

function classificarDor(valor: string) {
  if (valor === '') return null;
  const num = Number(valor);
  if (num === 0) {
    return {
      texto: 'Sem dor (0)',
      bg: { base: 'emerald.50', _dark: 'emerald.950/40' },
      color: { base: 'emerald.700', _dark: 'emerald.400' },
      borderColor: { base: 'emerald.200', _dark: 'emerald.800/60' },
    };
  }
  if (num <= 3) {
    return {
      texto: `Dor leve (${num}/10)`,
      bg: { base: 'brand.50', _dark: 'brand.950/40' },
      color: { base: 'brand.700', _dark: 'brand.400' },
      borderColor: { base: 'brand.200', _dark: 'brand.800/60' },
    };
  }
  if (num <= 6) {
    return {
      texto: `Dor moderada (${num}/10)`,
      bg: { base: 'amber.50', _dark: 'amber.950/40' },
      color: { base: 'amber.700', _dark: 'amber.400' },
      borderColor: { base: 'amber.200', _dark: 'amber.800/60' },
    };
  }
  return {
    texto: `Dor intensa (${num}/10)`,
    bg: { base: 'rose.50', _dark: 'rose.950/40' },
    color: { base: 'rose.700', _dark: 'rose.400' },
    borderColor: { base: 'rose.200', _dark: 'rose.800/60' },
  };
}

export function SinalVitalFormModal({
  internacaoId,
  pacienteNome,
  onClose,
  onSaved,
}: {
  internacaoId: number;
  pacienteNome: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const titulo = useId();
  const [inicio] = useState(horarioInicial);
  const [pas, setPas] = useState('');
  const [pad, setPad] = useState('');
  const [dor, setDor] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const pam =
    pas !== '' && pad !== '' ? ((Number(pas) + 2 * Number(pad)) / 3).toFixed(2) : '';
  const infoDor = classificarDor(dor);

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;
    setSalvando(true);
    setErro('');
    const form = new FormData(event.currentTarget);
    const valor = (campo: string) => String(form.get(campo) ?? '');
    const numero = (campo: string) => Number(valor(campo));
    try {
      await sinalVitalService.criar(internacaoId, {
        data_registro: valor('data_registro'),
        hora_registro: valor('hora_registro'),
        temperatura: valor('temperatura'),
        frequencia_cardiaca: numero('frequencia_cardiaca'),
        pas: numero('pas'),
        pad: numero('pad'),
        frequencia_respiratoria: numero('frequencia_respiratoria'),
        saturacao_o2: numero('saturacao_o2'),
        glicemia: numero('glicemia'),
        escala_dor: numero('escala_dor'),
        observacoes: valor('observacoes').trim() || null,
      });
      onSaved();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível registrar os sinais vitais.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      p={{ base: 2, sm: 4 }}
      backdropFilter="blur(2px)"
    >
      <chakra.form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        onSubmit={salvar}
        display="flex"
        flexDirection="column"
        maxH="90vh"
        w="full"
        maxW="3xl"
        overflow="hidden"
        rounded="md"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={accentColor}
        bg="bg.surface"
        color="fg.primary"
        shadow="xl"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          as="header"
          flexShrink={0}
          align="flex-start"
          justify="space-between"
          gap={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          px={6}
          py={4.5}
        >
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={accentColor}
              mb={1}
            >
              MONITORAMENTO CLÍNICO • SINAIS VITAIS
            </Text>
            <Heading
              as="h2"
              id={titulo}
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight={1.15}
              color="fg.primary"
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Registrar sinais vitais
            </Heading>
            <Text mt={0.5} truncate fontSize="xs" color="fg.muted">
              Paciente:{' '}
              <Text as="span" fontWeight="semibold" color="fg.secondary">
                {pacienteNome}
              </Text>
            </Text>
          </Box>

          <IconButton
            type="button"
            variant="outline"
            size="sm"
            h="30px"
            w="30px"
            rounded="sm"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.muted"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            disabled={salvando}
            onClick={onClose}
            aria-label="Fechar modal de registro"
          >
            <Icon icon="lucide:x" width={15} height={15} />
          </IconButton>
        </Flex>

        {/* Corpo com scroll */}
        <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
          <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
            <Stack gap={4}>
              {/* Seção 01: Data e Hora da Aferição */}
              <Box
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                p={4}
              >
                <Stack gap={3.5}>
                  <Box borderBottomWidth="1px" borderColor="border.subtle" pb={2.5}>
                    <Heading
                      as="h3"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.12em"
                      textTransform="uppercase"
                      color={accentColor}
                    >
                      01 / MOMENTO DA AFERIÇÃO
                    </Heading>
                    <Text fontSize="xs" color="fg.muted" mt={0.5}>
                      Informe a data e o horário exato em que os parâmetros foram coletados
                    </Text>
                  </Box>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <chakra.label {...labelStyles}>
                      <Text as="span">
                        Data do registro{' '}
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
                          name="data_registro"
                          type="date"
                          defaultValue={inicio.data}
                          {...inputStyles}
                        />
                      </Box>
                    </chakra.label>

                    <chakra.label {...labelStyles}>
                      <Text as="span">
                        Hora do registro{' '}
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
                          name="hora_registro"
                          type="time"
                          defaultValue={inicio.hora}
                          {...inputStyles}
                        />
                      </Box>
                    </chakra.label>
                  </SimpleGrid>
                </Stack>
              </Box>

              {/* Seção 02: Parâmetros Clínicos e Hemodinâmicos */}
              <Box
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                p={4}
              >
                <Stack gap={3.5}>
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
                        02 / PARÂMETROS VITAIS E METABÓLICOS
                      </Heading>
                      <Text fontSize="xs" color="fg.muted" mt={0.5}>
                        A Pressão Arterial Média (PAM) é calculada automaticamente a partir de PAS e PAD
                      </Text>
                    </Box>

                    {infoDor && (
                      <Flex
                        as="span"
                        display="inline-flex"
                        align="center"
                        gap={1.5}
                        rounded="sm"
                        borderWidth="1px"
                        px={2.5}
                        py={1}
                        fontSize="11px"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontWeight="700"
                        bg={infoDor.bg}
                        color={infoDor.color}
                        borderColor={infoDor.borderColor}
                      >
                        <Icon icon="lucide:smile-plus" width={14} height={14} />
                        {infoDor.texto}
                      </Flex>
                    )}
                  </Flex>

                  <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
                    {medidas.map((medida) => (
                      <Fragment key={medida.campo}>
                        <chakra.label {...labelStyles}>
                          <Flex as="span" align="baseline" justify="space-between" gap={1.5} flexWrap="wrap">
                            <Text as="span">
                              {medida.rotulo}{' '}
                              <Text as="span" color={accentColor}>
                                *
                              </Text>
                            </Text>
                            <Text
                              as="span"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="500"
                              textTransform="none"
                              letterSpacing="normal"
                              color="fg.muted"
                            >
                              {medida.referencia}
                            </Text>
                          </Flex>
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
                              <Icon icon={medida.icone} width={15} height={15} />
                            </Box>
                            <Input
                              required
                              name={medida.campo}
                              type="number"
                              min={0}
                              max={'max' in medida ? medida.max : 2147483647}
                              step={'step' in medida ? medida.step : 1}
                              placeholder={medida.placeholder}
                              onChange={
                                medida.campo === 'pas'
                                  ? (e) => setPas(e.target.value)
                                  : medida.campo === 'pad'
                                    ? (e) => setPad(e.target.value)
                                    : medida.campo === 'escala_dor'
                                      ? (e) => setDor(e.target.value)
                                      : undefined
                              }
                              {...inputStyles}
                            />
                          </Box>
                        </chakra.label>

                        {medida.campo === 'pad' && (
                          <chakra.label {...labelStyles}>
                            <Flex as="span" align="baseline" justify="space-between" gap={1.5} flexWrap="wrap">
                              <Text as="span">PAM (mmHg)</Text>
                              <Text
                                as="span"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="600"
                                textTransform="none"
                                letterSpacing="normal"
                                color={accentColor}
                              >
                                Cálculo automático
                              </Text>
                            </Flex>
                            <Box position="relative" mt={1.5}>
                              <Box
                                position="absolute"
                                left={3}
                                top="50%"
                                transform="translateY(-50%)"
                                pointerEvents="none"
                                color={accentColor}
                                zIndex={1}
                              >
                                <Icon icon="lucide:gauge" width={15} height={15} />
                              </Box>
                              <Input
                                readOnly
                                value={pam}
                                placeholder="Aguardando PAS/PAD"
                                {...inputStyles}
                                bg="bg.surface"
                                borderColor="border.subtle"
                                fontWeight="700"
                                color="fg.primary"
                              />
                            </Box>
                          </chakra.label>
                        )}
                      </Fragment>
                    ))}
                  </SimpleGrid>
                </Stack>
              </Box>

              {/* Seção 03: Observações de Enfermagem / Médicas */}
              <Box
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                p={4}
              >
                <Stack gap={3}>
                  <Box borderBottomWidth="1px" borderColor="border.subtle" pb={2.5}>
                    <Heading
                      as="h3"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.12em"
                      textTransform="uppercase"
                      color={accentColor}
                    >
                      03 / NOTAS E INTERCORRÊNCIAS
                    </Heading>
                    <Text fontSize="xs" color="fg.muted" mt={0.5}>
                      Opcional — descreva suporte de O₂, posição do paciente ou sinais clínicos relevantes
                    </Text>
                  </Box>

                  <chakra.label {...labelStyles}>
                    Observações
                    <Textarea
                      name="observacoes"
                      rows={3}
                      placeholder="Ex: Paciente em ar ambiente, afebril, calmo no leito..."
                      mt={1.5}
                      display="block"
                      w="full"
                      resize="none"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      px={3}
                      py={2.5}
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
                </Stack>
              </Box>
            </Stack>
          </chakra.fieldset>

          {erro && (
            <HStack
              role="alert"
              mt={4}
              gap={2.5}
              rounded="sm"
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
              px={4}
              py={3}
              fontSize="xs"
              fontWeight="medium"
              color={{ base: 'rose.700', _dark: 'rose.400' }}
            >
              <Box flexShrink={0}>
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text as="span">{erro}</Text>
            </HStack>
          )}
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          as="footer"
          flexShrink={0}
          align="center"
          justify="space-between"
          flexWrap="wrap"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={3.5}
        >
          <Text fontSize="11px" color="fg.muted">
            <Text as="span" color={accentColor} fontWeight="700">
              *
            </Text>{' '}
            Campos obrigatórios
          </Text>

          <HStack gap={2.5}>
            <Button
              type="button"
              variant="outline"
              disabled={salvando}
              onClick={onClose}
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
              type="submit"
              disabled={salvando}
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
                <Icon icon="lucide:check" width={15} height={15} />
              )}
              {salvando ? 'Salvando...' : 'Salvar registro'}
            </Button>
          </HStack>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
