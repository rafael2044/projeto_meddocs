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
  pl: 10,
  pr: 3.5,
  py: 2.5,
  h: 'auto',
  fontSize: 'sm',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: { base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' },
  bg: { base: 'white', _dark: 'slate.900' },
  color: 'fg.primary',
  _placeholder: { color: 'slate.400' },
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
  _disabled: { opacity: 0.6 },
} as const;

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
      bg: { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.3)' },
      color: { base: 'emerald.700', _dark: 'emerald.400' },
      borderColor: { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' },
    };
  }
  if (num <= 3) {
    return {
      texto: `Dor leve (${num}/10)`,
      bg: { base: 'sky.50', _dark: 'rgba(12, 74, 110, 0.3)' },
      color: { base: 'sky.700', _dark: 'sky.400' },
      borderColor: { base: 'sky.200', _dark: 'rgba(7, 89, 133, 0.6)' },
    };
  }
  if (num <= 6) {
    return {
      texto: `Dor moderada (${num}/10)`,
      bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.3)' },
      color: { base: 'amber.700', _dark: 'amber.400' },
      borderColor: { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' },
    };
  }
  return {
    texto: `Dor intensa (${num}/10)`,
    bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' },
    color: { base: 'rose.700', _dark: 'rose.400' },
    borderColor: { base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' },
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
      bg="rgba(15, 23, 42, 0.6)"
      p={{ base: 2, sm: 4 }}
      backdropFilter="blur(4px)"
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
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="2xl"
      >
        {/* Cabeçalho do Modal */}
        <Flex
          as="header"
          flexShrink={0}
          align="center"
          justify="space-between"
          gap={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          px={6}
          py={4}
        >
          <Flex align="center" gap={3.5} minW={0}>
            <Flex
              h={11}
              w={11}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:heart-pulse" width={20} height={20} />
            </Flex>
            <Box minW={0}>
              <Heading
                as="h2"
                id={titulo}
                fontSize="md"
                fontWeight="bold"
                letterSpacing="tight"
                color="fg.primary"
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
          </Flex>

          <IconButton
            type="button"
            variant="outline"
            size="sm"
            h={9}
            w={9}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.muted"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            disabled={salvando}
            onClick={onClose}
            aria-label="Fechar modal de registro"
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo com scroll */}
        <Box overflowY="auto" p={6}>
          <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
            <Stack gap={4}>
              {/* Subcard 1: Data e Hora da Aferição */}
              <Box
                rounded="2xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                p={5}
              >
                <Stack gap={4}>
                  <HStack gap={2.5} borderBottomWidth="1px" borderColor="border.subtle" pb={2.5}>
                    <Flex
                      h={7}
                      w={7}
                      align="center"
                      justify="center"
                      rounded="lg"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Icon icon="lucide:calendar-clock" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Momento da Aferição
                      </Heading>
                      <Text fontSize="2xs" color="fg.muted">
                        Informe a data e o horário exato em que os parâmetros foram coletados
                      </Text>
                    </Box>
                  </HStack>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Data do registro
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
                          name="data_registro"
                          type="date"
                          defaultValue={inicio.data}
                          {...inputStyles}
                        />
                      </Box>
                    </chakra.label>

                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Hora do registro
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

              {/* Subcard 2: Parâmetros Clínicos e Hemodinâmicos */}
              <Box
                rounded="2xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                p={5}
              >
                <Stack gap={4}>
                  <Flex
                    flexWrap="wrap"
                    align="center"
                    justify="space-between"
                    gap={2}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    pb={2.5}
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
                        <Icon icon="lucide:activity" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          Parâmetros Vitais e Metabólicos
                        </Heading>
                        <Text fontSize="2xs" color="fg.muted">
                          A Pressão Arterial Média (PAM) é calculada automaticamente a partir de PAS e PAD
                        </Text>
                      </Box>
                    </HStack>

                    {infoDor && (
                      <Flex
                        as="span"
                        display="inline-flex"
                        align="center"
                        gap={1.5}
                        rounded="full"
                        borderWidth="1px"
                        px={2.5}
                        py={0.5}
                        fontSize="xs"
                        fontWeight="semibold"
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
                        <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                          <Flex as="span" align="center" justify="space-between" gap={1}>
                            <Text as="span">{medida.rotulo}</Text>
                            <Text as="span" fontSize="2xs" fontWeight="normal" color="fg.muted">
                              {medida.referencia}
                            </Text>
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
                              <Icon icon={medida.icone} width={16} height={16} />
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
                          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                            <Flex as="span" align="center" justify="space-between" gap={1}>
                              <Text as="span">PAM (mmHg)</Text>
                              <Text as="span" fontSize="2xs" fontWeight="medium" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                                Cálculo automático
                              </Text>
                            </Flex>
                            <Box position="relative" mt={1.5}>
                              <Box
                                position="absolute"
                                left={3.5}
                                top="50%"
                                transform="translateY(-50%)"
                                pointerEvents="none"
                                color="blue.500"
                                zIndex={1}
                              >
                                <Icon icon="lucide:gauge" width={16} height={16} />
                              </Box>
                              <Input
                                readOnly
                                value={pam}
                                placeholder="Aguardando PAS/PAD"
                                {...inputStyles}
                                bg={{ base: 'slate.100', _dark: 'slate.800' }}
                                fontWeight="semibold"
                                color={{ base: 'slate.700', _dark: 'slate.200' }}
                              />
                            </Box>
                          </chakra.label>
                        )}
                      </Fragment>
                    ))}
                  </SimpleGrid>
                </Stack>
              </Box>

              {/* Subcard 3: Observações de Enfermagem / Médicas */}
              <Box
                rounded="2xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                p={5}
              >
                <Stack gap={3}>
                  <HStack gap={2.5} borderBottomWidth="1px" borderColor="border.subtle" pb={2.5}>
                    <Flex
                      h={7}
                      w={7}
                      align="center"
                      justify="center"
                      rounded="lg"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Icon icon="lucide:file-text" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Notas e Intercorrências
                      </Heading>
                      <Text fontSize="2xs" color="fg.muted">
                        Opcional — descreva suporte de O₂, posição do paciente ou sinais clínicos relevantes
                      </Text>
                    </Box>
                  </HStack>

                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Observações
                    <Textarea
                      name="observacoes"
                      rows={3}
                      placeholder="Ex: Paciente em ar ambiente, afebril, calmo no leito..."
                      mt={1.5}
                      display="block"
                      w="full"
                      resize="none"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={{ base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' }}
                      bg={{ base: 'white', _dark: 'slate.900' }}
                      px={3.5}
                      py={2.5}
                      fontSize="sm"
                      color="fg.primary"
                      _placeholder={{ color: 'slate.400' }}
                      _focus={{
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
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
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
              bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' }}
              px={4}
              py={3}
              fontSize="sm"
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

        {/* Rodapé do Modal */}
        <Flex
          as="footer"
          flexShrink={0}
          justify="flex-end"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="outline"
            disabled={salvando}
            onClick={onClose}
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
            type="submit"
            disabled={salvando}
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
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {salvando ? 'Salvando...' : 'Salvar registro'}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
