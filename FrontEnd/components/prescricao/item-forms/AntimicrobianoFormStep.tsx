'use client';

import { useState } from 'react';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';

interface Cultura {
  cultura: string;
  data: string;
  material: string;
  microorganismo: string;
  sensibilidade: string;
}

interface AntimicrobianoFormStepProps {
  itemNome: string;
  initialData?: any;
  onConfirm: (detalhes: any) => void;
  onBack: () => void;
}

export function AntimicrobianoFormStep({
  itemNome,
  initialData,
  onConfirm,
  onBack,
}: AntimicrobianoFormStepProps) {
  const [activeTabAnti, setActiveTabAnti] = useState<'INDICACAO' | 'FOCO'>('INDICACAO');
  const [duracaoTratamentoDias, setDuracaoTratamentoDias] = useState(
    initialData?.duracao_tratamento_dias || initialData?.total_dias || ''
  );
  const [iniciaDia, setIniciaDia] = useState(initialData?.inicia_dia || '1');
  const [peso, setPeso] = useState(initialData?.peso || '');
  const [creatinina, setCreatinina] = useState(initialData?.creatinina || '');
  const [creatininaIgnorado, setCreatininaIgnorado] = useState(
    initialData?.creatinina_ignorado || false
  );
  const [justificativa, setJustificativa] = useState(
    initialData?.justificativa || initialData?.informacoes_clinicas || ''
  );
  const [indicacao, setIndicacao] = useState(initialData?.indicacao || '');
  const [indicacaoSubOpcao, setIndicacaoSubOpcao] = useState(
    initialData?.indicacao_sub_opcao || ''
  );
  const [focoInfeccioso, setFocoInfeccioso] = useState(initialData?.foco_infeccioso || '');
  const [antibioticoprofilaxia, setAntibioticoprofilaxia] = useState(
    initialData?.antibioticoprofilaxia || false
  );
  const [culturas, setCulturas] = useState<Cultura[]>(initialData?.culturas || []);
  const [usoPrevio, setUsoPrevio] = useState(initialData?.uso_previo || false);
  const [usoPrevioEspecificar, setUsoPrevioEspecificar] = useState(
    initialData?.uso_previo_especificar || ''
  );

  // Auxiliares para UI
  const [showAddCultura, setShowAddCultura] = useState(false);
  const [novaCultura, setNovaCultura] = useState<Cultura>({
    cultura: '',
    data: '',
    material: '',
    microorganismo: '',
    sensibilidade: '',
  });

  const indicacoes = [
    { label: 'Sepse sem foco definido', value: 'SEPSE' },
    { label: 'Pneumonia', value: 'PNEUMONIA', options: ['Domiciliar', 'Hospitalar', 'PAV'] },
    { label: 'Infecção de ferida cirúrgica', value: 'FERIDA_CIRURGICA' },
    { label: 'Infecção do trato urinário', value: 'ITU', options: ['Domiciliar', 'Hospitalar'] },
    { label: 'Infecção de Corrente Sanguínea Relacionado CVC', value: 'CVC' },
    { label: 'Infec. intra-abdominal', value: 'INTRA_ABDOMINAL' },
    { label: 'Infec. intra-pele/tec. moles', value: 'PELE_MOLES' },
    { label: 'Meningite', value: 'MENINGITE' },
    { label: 'Ósseo', value: 'OSSEO' },
    { label: 'Outras', value: 'OUTRAS' },
  ];

  const focos = [
    { label: 'Pulmonar', value: 'PNEUMONIA' },
    { label: 'Abdominal', value: 'INTRA_ABDOMINAL' },
    { label: 'Urinário', value: 'ITU' },
    { label: 'SNC (Sistema Nervoso Central)', value: 'MENINGITE' },
    { label: 'Ósseo', value: 'OSSEO' },
    { label: 'Pele Partes Moles', value: 'PELE_MOLES' },
    { label: 'Corrente Sanguínea', value: 'CVC' },
    { label: 'Outros', value: 'OUTRAS' },
  ];

  const handleAddCultura = () => {
    if (novaCultura.cultura) {
      setCulturas([...culturas, novaCultura]);
      setNovaCultura({
        cultura: '',
        data: '',
        material: '',
        microorganismo: '',
        sensibilidade: '',
      });
      setShowAddCultura(false);
    }
  };

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      duracao_tratamento_dias: duracaoTratamentoDias,
      inicia_dia: iniciaDia,
      peso,
      creatinina: creatininaIgnorado ? 'Ignorado' : creatinina,
      creatinina_ignorado: creatininaIgnorado,
      justificativa: justificativa,
      indicacao,
      indicacao_sub_opcao: indicacaoSubOpcao,
      foco_infeccioso: focoInfeccioso,
      antibioticoprofilaxia,
      culturas,
      uso_previo: usoPrevio,
      uso_previo_especificar: usoPrevioEspecificar,
      is_antimicrobiano: true,
    });
  };

  return (
    <Stack gap={5}>
      {/* Banner de identificação do antimicrobiano */}
      <Flex
        p={4}
        rounded="2xl"
        bg={{ base: 'amber.50', _dark: 'amber.950' }}
        borderWidth="1px"
        borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
        align="center"
        justify="space-between"
        gap={3}
        flexWrap="wrap"
      >
        <Flex align="center" gap={3}>
          <Flex
            w={9}
            h={9}
            rounded="xl"
            bg={{ base: 'amber.100', _dark: 'amber.900' }}
            color={{ base: 'amber.700', _dark: 'amber.300' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon="lucide:shield-alert" width={20} height={20} />
          </Flex>
          <Box>
            <Heading as="h3" fontSize="xs" fontWeight="bold" color={{ base: 'amber.900', _dark: 'amber.200' }}>
              Solicitação de Antimicrobiano de Uso Restrito
            </Heading>
            <Text fontSize="xs" color={{ base: 'amber.700', _dark: 'amber.300' }} fontWeight="semibold" mt={0.5}>
              {itemNome}
            </Text>
          </Box>
        </Flex>
        <Badge
          colorPalette="amber"
          variant="subtle"
          px={2.5}
          py={1}
          rounded="full"
          fontSize="11px"
          fontWeight="semibold"
        >
          Etapa 2 de 2 • Carta Justificativa
        </Badge>
      </Flex>

      {/* 1. Parâmetros do Ciclo e Função Renal */}
      <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
        <Stack gap={4}>
          <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
            <Flex
              w={7}
              h={7}
              rounded="lg"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:calendar-clock" width={16} height={16} />
            </Flex>
            <Box>
              <Heading as="h4" fontSize="xs" fontWeight="bold" color="fg.primary">
                Duração do Tratamento e Parâmetros
              </Heading>
              <Text fontSize="11px" color="fg.muted">
                Defina o ciclo previsto (máximo 14 dias) e dados antropométricos/renais
              </Text>
            </Box>
          </Flex>

          <SimpleGrid columns={{ base: 1, sm: 2, md: 4 }} gap={3.5}>
            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                Total de dias{' '}
                <Text as="span" fontSize="11px" fontWeight="normal" color="fg.muted">
                  (máx. 14)
                </Text>
              </chakra.label>
              <Input
                type="number"
                min="1"
                max="14"
                value={duracaoTratamentoDias}
                onChange={(e) => setDuracaoTratamentoDias(e.target.value)}
                placeholder="Ex: 7"
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                color="fg.primary"
              />
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                Inicia no dia (D)
              </chakra.label>
              <Input
                type="number"
                min="1"
                value={iniciaDia}
                onChange={(e) => setIniciaDia(e.target.value)}
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                color="fg.primary"
              />
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                Peso (kg)
              </chakra.label>
              <Input
                type="number"
                step="0.1"
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
                placeholder="Ex: 70"
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                color="fg.primary"
              />
            </Box>

            <Box>
              <Flex align="center" justify="space-between" mb={1.5}>
                <chakra.label fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Creatinina
                </chakra.label>
                <chakra.label
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  cursor="pointer"
                  fontSize="11px"
                  fontWeight="medium"
                  color="fg.muted"
                >
                  <chakra.input
                    type="checkbox"
                    checked={creatininaIgnorado}
                    onChange={(e) => setCreatininaIgnorado(e.target.checked)}
                    cursor="pointer"
                    accentColor="var(--chakra-colors-blue-600)"
                  />
                  Ignorado
                </chakra.label>
              </Flex>
              <Input
                type="number"
                step="0.01"
                disabled={creatininaIgnorado}
                value={creatinina}
                onChange={(e) => setCreatinina(e.target.value)}
                placeholder={creatininaIgnorado ? 'Ignorado' : 'Ex: 1.1'}
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                color="fg.primary"
              />
            </Box>
          </SimpleGrid>

          <Box>
            <chakra.label
              display="block"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              mb={1.5}
            >
              Informações Clínicas / Justificativa
            </chakra.label>
            <Textarea
              rows={2}
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Descreva o quadro clínico e justificativa para o antimicrobiano..."
              bg="bg.surface"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="sm"
              color="fg.primary"
              resize="none"
            />
          </Box>
        </Stack>
      </Box>

      {/* 2. Indicação e Foco Infeccioso */}
      <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
        <Stack gap={4}>
          <Flex
            flexWrap="wrap"
            align="center"
            justify="space-between"
            gap={2}
            pb={2}
            borderBottomWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="center" gap={2.5}>
              <Flex
                w={7}
                h={7}
                rounded="lg"
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:stethoscope" width={16} height={16} />
              </Flex>
              <Box>
                <Heading as="h4" fontSize="xs" fontWeight="bold" color="fg.primary">
                  Indicação e Foco Infeccioso
                </Heading>
                <Text fontSize="11px" color="fg.muted">
                  Selecione a síndrome clínica principal e o foco infeccioso suspeito/confirmado
                </Text>
              </Box>
            </Flex>

            <Flex display="inline-flex" p={1} rounded="xl" bg="bg.muted">
              <Button
                type="button"
                size="xs"
                variant={activeTabAnti === 'INDICACAO' ? 'surface' : 'ghost'}
                onClick={() => setActiveTabAnti('INDICACAO')}
                px={3}
                py={1}
                rounded="lg"
                fontSize="xs"
                fontWeight="semibold"
                bg={activeTabAnti === 'INDICACAO' ? 'bg.surface' : 'transparent'}
                color={
                  activeTabAnti === 'INDICACAO'
                    ? { base: 'blue.600', _dark: 'blue.400' }
                    : 'fg.secondary'
                }
                shadow={activeTabAnti === 'INDICACAO' ? 'xs' : 'none'}
              >
                Indicação {indicacao ? '✓' : ''}
              </Button>
              <Button
                type="button"
                size="xs"
                variant={activeTabAnti === 'FOCO' ? 'surface' : 'ghost'}
                onClick={() => setActiveTabAnti('FOCO')}
                px={3}
                py={1}
                rounded="lg"
                fontSize="xs"
                fontWeight="semibold"
                bg={activeTabAnti === 'FOCO' ? 'bg.surface' : 'transparent'}
                color={
                  activeTabAnti === 'FOCO'
                    ? { base: 'blue.600', _dark: 'blue.400' }
                    : 'fg.secondary'
                }
                shadow={activeTabAnti === 'FOCO' ? 'xs' : 'none'}
              >
                Foco Infeccioso {focoInfeccioso ? '✓' : ''}
              </Button>
            </Flex>
          </Flex>

          {activeTabAnti === 'INDICACAO' ? (
            <Stack gap={3}>
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={2.5}>
                {indicacoes.map((ind) => {
                  const selecionado = indicacao === ind.value;
                  return (
                    <Box
                      key={ind.value}
                      p={3}
                      rounded="xl"
                      borderWidth="1px"
                      transition="all 0.15s"
                      bg={selecionado ? { base: 'blue.50', _dark: 'blue.950' } : 'bg.surface'}
                      borderColor={
                        selecionado
                          ? { base: 'blue.300', _dark: 'blue.800' }
                          : 'border.subtle'
                      }
                      _hover={selecionado ? undefined : { borderColor: 'border.strong' }}
                    >
                      <chakra.label display="flex" alignItems="center" gap={2.5} cursor="pointer">
                        <chakra.input
                          type="radio"
                          name="indicacao"
                          checked={selecionado}
                          onChange={() => {
                            setIndicacao(ind.value);
                            setIndicacaoSubOpcao('');
                          }}
                          w={4}
                          h={4}
                          accentColor="var(--chakra-colors-blue-600)"
                        />
                        <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.primary">
                          {ind.label}
                        </Text>
                      </chakra.label>
                      {ind.options && selecionado && (
                        <Flex
                          mt={2}
                          pt={2}
                          borderTopWidth="1px"
                          borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                          ml={6}
                          flexWrap="wrap"
                          gap={3}
                        >
                          {ind.options.map((opt) => (
                            <chakra.label
                              key={opt}
                              display="inline-flex"
                              alignItems="center"
                              gap={1.5}
                              cursor="pointer"
                            >
                              <chakra.input
                                type="radio"
                                name={`sub_${ind.value}`}
                                checked={indicacaoSubOpcao === opt}
                                onChange={() => setIndicacaoSubOpcao(opt)}
                                w={3.5}
                                h={3.5}
                                accentColor="var(--chakra-colors-blue-600)"
                              />
                              <Text as="span" fontSize="xs" fontWeight="medium" color="fg.secondary">
                                {opt}
                              </Text>
                            </chakra.label>
                          ))}
                        </Flex>
                      )}
                    </Box>
                  );
                })}
              </SimpleGrid>

              <chakra.label
                display="flex"
                alignItems="center"
                gap={2.5}
                p={3}
                rounded="xl"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                cursor="pointer"
              >
                <chakra.input
                  type="checkbox"
                  checked={antibioticoprofilaxia}
                  onChange={(e) => setAntibioticoprofilaxia(e.target.checked)}
                  w={4}
                  h={4}
                  accentColor="var(--chakra-colors-blue-600)"
                />
                <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.primary">
                  Antibioticoprofilaxia cirúrgica
                </Text>
              </chakra.label>
            </Stack>
          ) : (
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={2.5}>
              {focos.map((f) => {
                const selecionado = focoInfeccioso === f.value;
                return (
                  <chakra.label
                    key={f.value}
                    display="flex"
                    alignItems="center"
                    gap={2.5}
                    p={3}
                    rounded="xl"
                    borderWidth="1px"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={selecionado ? { base: 'blue.50', _dark: 'blue.950' } : 'bg.surface'}
                    borderColor={
                      selecionado
                        ? { base: 'blue.300', _dark: 'blue.800' }
                        : 'border.subtle'
                    }
                    _hover={selecionado ? undefined : { borderColor: 'border.strong' }}
                  >
                    <chakra.input
                      type="radio"
                      name="foco"
                      checked={selecionado}
                      onChange={() => setFocoInfeccioso(f.value)}
                      w={4}
                      h={4}
                      accentColor="var(--chakra-colors-blue-600)"
                    />
                    <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.primary">
                      {f.label}
                    </Text>
                  </chakra.label>
                );
              })}
            </SimpleGrid>
          )}
        </Stack>
      </Box>

      {/* 3. Culturas e Histórico Prévio */}
      <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
        <Stack gap={4}>
          <Flex
            align="center"
            justify="space-between"
            gap={2}
            pb={2}
            borderBottomWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="center" gap={2.5}>
              <Flex
                w={7}
                h={7}
                rounded="lg"
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:microscope" width={16} height={16} />
              </Flex>
              <Box>
                <Heading as="h4" fontSize="xs" fontWeight="bold" color="fg.primary">
                  Culturas e Uso Prévio
                </Heading>
                <Text fontSize="11px" color="fg.muted">
                  Registre resultados microbiológicos e uso anterior de antibióticos
                </Text>
              </Box>
            </Flex>

            <Button
              type="button"
              size="xs"
              colorPalette="blue"
              onClick={() => setShowAddCultura(true)}
              px={3}
              py={1.5}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              gap={1.5}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Incluir Cultura
            </Button>
          </Flex>

          {showAddCultura && (
            <Box
              p={4}
              bg="bg.surface"
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
            >
              <Stack gap={3}>
                <SimpleGrid columns={{ base: 1, sm: 2, md: 5 }} gap={2.5}>
                  <Input
                    placeholder="Cultura"
                    value={novaCultura.cultura}
                    onChange={(e) => setNovaCultura({ ...novaCultura, cultura: e.target.value })}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                  <Input
                    type="date"
                    value={novaCultura.data}
                    onChange={(e) => setNovaCultura({ ...novaCultura, data: e.target.value })}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                  <Input
                    placeholder="Material"
                    value={novaCultura.material}
                    onChange={(e) => setNovaCultura({ ...novaCultura, material: e.target.value })}
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                  <Input
                    placeholder="Microorganismo"
                    value={novaCultura.microorganismo}
                    onChange={(e) =>
                      setNovaCultura({ ...novaCultura, microorganismo: e.target.value })
                    }
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                  <Input
                    placeholder="Sensibilidade"
                    value={novaCultura.sensibilidade}
                    onChange={(e) =>
                      setNovaCultura({ ...novaCultura, sensibilidade: e.target.value })
                    }
                    bg="bg.surface"
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    color="fg.primary"
                  />
                </SimpleGrid>
                <Flex justify="flex-end" gap={2}>
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    colorPalette="slate"
                    onClick={() => setShowAddCultura(false)}
                    rounded="lg"
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    colorPalette="blue"
                    onClick={handleAddCultura}
                    rounded="lg"
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    Adicionar
                  </Button>
                </Flex>
              </Stack>
            </Box>
          )}

          <Box
            overflow="hidden"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="xl"
            bg="bg.surface"
          >
            <Table.Root size="sm">
              <Table.Header bg="bg.subtle">
                <Table.Row>
                  <Table.ColumnHeader fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Cultura
                  </Table.ColumnHeader>
                  <Table.ColumnHeader fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Data
                  </Table.ColumnHeader>
                  <Table.ColumnHeader fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Material
                  </Table.ColumnHeader>
                  <Table.ColumnHeader fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Microorganismo
                  </Table.ColumnHeader>
                  <Table.ColumnHeader fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Sensibilidade
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.muted"
                    textAlign="center"
                    w={12}
                  >
                    Ação
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {culturas.length === 0 ? (
                  <Table.Row>
                    <Table.Cell colSpan={6} py={4} textAlign="center" fontSize="xs" color="fg.muted">
                      Nenhuma cultura registrada
                    </Table.Cell>
                  </Table.Row>
                ) : (
                  culturas.map((c, idx) => (
                    <Table.Row key={idx}>
                      <Table.Cell fontSize="xs" fontWeight="semibold" color="fg.primary">
                        {c.cultura}
                      </Table.Cell>
                      <Table.Cell fontSize="xs" color="fg.secondary" fontVariantNumeric="tabular-nums">
                        {c.data}
                      </Table.Cell>
                      <Table.Cell fontSize="xs" color="fg.secondary">
                        {c.material}
                      </Table.Cell>
                      <Table.Cell fontSize="xs" color="fg.secondary">
                        {c.microorganismo}
                      </Table.Cell>
                      <Table.Cell fontSize="xs" color="fg.secondary">
                        {c.sensibilidade}
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        <IconButton
                          type="button"
                          size="xs"
                          variant="ghost"
                          color="fg.muted"
                          _hover={{ color: 'rose.600' }}
                          rounded="lg"
                          aria-label="Remover cultura"
                          onClick={() => setCulturas(culturas.filter((_, i) => i !== idx))}
                        >
                          <Icon icon="lucide:trash-2" width={16} height={16} />
                        </IconButton>
                      </Table.Cell>
                    </Table.Row>
                  ))
                )}
              </Table.Body>
            </Table.Root>
          </Box>

          <Stack pt={2} gap={2.5}>
            <chakra.label display="inline-flex" alignItems="center" gap={2.5} cursor="pointer">
              <chakra.input
                type="checkbox"
                checked={usoPrevio}
                onChange={(e) => setUsoPrevio(e.target.checked)}
                w={4}
                h={4}
                accentColor="var(--chakra-colors-blue-600)"
              />
              <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                Uso prévio de antimicrobianos (especificar)
              </Text>
            </chakra.label>
            {usoPrevio && (
              <Input
                type="text"
                value={usoPrevioEspecificar}
                onChange={(e) => setUsoPrevioEspecificar(e.target.value)}
                placeholder="Quais antimicrobianos foram utilizados anteriormente?"
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                color="fg.primary"
              />
            )}
          </Stack>
        </Stack>
      </Box>

      {/* Rodapé da Etapa 2 */}
      <Flex
        flexWrap="wrap"
        justify="space-between"
        align="center"
        gap={3}
        pt={4}
        borderTopWidth="1px"
        borderColor="border.subtle"
      >
        <Button
          type="button"
          onClick={onBack}
          variant="subtle"
          colorPalette="slate"
          size="sm"
          px={4}
          py={2.5}
          fontSize="xs"
          fontWeight="semibold"
          rounded="xl"
          gap={1.5}
        >
          <Icon icon="lucide:arrow-left" width={16} height={16} />
          Voltar para Posologia
        </Button>

        <Button
          type="button"
          onClick={handleConfirmar}
          colorPalette="blue"
          size="sm"
          px={6}
          py={2.5}
          fontSize="xs"
          fontWeight="semibold"
          rounded="xl"
          gap={2}
        >
          <Icon icon="lucide:check" width={16} height={16} />
          Finalizar Solicitação
        </Button>
      </Flex>
    </Stack>
  );
}
