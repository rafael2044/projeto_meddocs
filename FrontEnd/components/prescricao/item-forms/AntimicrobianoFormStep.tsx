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
  Checkbox,
  RadioGroup,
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
    <Stack gap={4}>
      {/* Banner de identificação do antimicrobiano */}
      <Flex
        p={3.5}
        rounded="sm"
        bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
        borderWidth="1px"
        borderLeftWidth="3px"
        borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
        borderLeftColor={{ base: 'amber.600', _dark: 'amber.400' }}
        align="center"
        justify="space-between"
        gap={3}
        flexWrap="wrap"
      >
        <Flex align="center" gap={3}>
          <Flex
            w={8}
            h={8}
            rounded="sm"
            bg={{ base: 'amber.100', _dark: 'amber.900/60' }}
            borderWidth="1px"
            borderColor={{ base: 'amber.300', _dark: 'amber.700' }}
            color={{ base: 'amber.700', _dark: 'amber.300' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon="lucide:shield-alert" width={17} height={17} />
          </Flex>
          <Box>
            <Heading
              as="h3"
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.12em"
              textTransform="uppercase"
              color={{ base: 'amber.800', _dark: 'amber.300' }}
            >
              Solicitação de Antimicrobiano de Uso Restrito
            </Heading>
            <Text fontSize="13px" color={{ base: 'amber.900', _dark: 'amber.100' }} fontWeight="700" mt={0.5}>
              {itemNome}
            </Text>
          </Box>
        </Flex>
        <Badge
          bg={{ base: 'amber.100', _dark: 'amber.900/60' }}
          color={{ base: 'amber.800', _dark: 'amber.200' }}
          borderWidth="1px"
          borderColor={{ base: 'amber.300', _dark: 'amber.700' }}
          px={2}
          py={0.5}
          rounded="sm"
          fontFamily="mono"
          fontSize="10px"
          fontWeight="700"
          letterSpacing="0.06em"
          textTransform="uppercase"
        >
          Etapa 2 de 2 • Carta Justificativa
        </Badge>
      </Flex>

      {/* 1. Parâmetros do Ciclo e Função Renal */}
      <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
        <Stack gap={4}>
          <Flex align="center" gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor="border.subtle">
            <Flex
              w={7}
              h={7}
              rounded="sm"
              bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:calendar-clock" width={15} height={15} />
            </Flex>
            <Box>
              <Heading
                as="h4"
                fontFamily="mono"
                fontSize="11px"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color="fg.primary"
              >
                01 / Duração do Tratamento e Parâmetros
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
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1.5}
              >
                Total de dias{' '}
                <Text as="span" fontWeight="500" color="fg.muted">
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
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                _focus={{ borderColor: 'border.strong' }}
                rounded="sm"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontSize="13px"
                color="fg.primary"
              />
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1.5}
              >
                Inicia no dia (D)
              </chakra.label>
              <Input
                type="number"
                min="1"
                value={iniciaDia}
                onChange={(e) => setIniciaDia(e.target.value)}
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                _focus={{ borderColor: 'border.strong' }}
                rounded="sm"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontSize="13px"
                color="fg.primary"
              />
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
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
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                _focus={{ borderColor: 'border.strong' }}
                rounded="sm"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontSize="13px"
                color="fg.primary"
              />
            </Box>

            <Box>
              <Flex align="center" justify="space-between" mb={1.5}>
                <chakra.label
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                >
                  Creatinina
                </chakra.label>
                <chakra.label
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  cursor="pointer"
                  fontSize="11px"
                  fontWeight="500"
                  color="fg.muted"
                >
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(creatininaIgnorado)} onCheckedChange={(details) => setCreatininaIgnorado(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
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
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                _focus={{ borderColor: 'border.strong' }}
                rounded="sm"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontSize="13px"
                color="fg.primary"
              />
            </Box>
          </SimpleGrid>

          <Box>
            <chakra.label
              display="block"
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.08em"
              textTransform="uppercase"
              color="fg.muted"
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
              _focus={{ borderColor: 'border.strong' }}
              rounded="sm"
              fontSize="13px"
              color="fg.primary"
              resize="none"
            />
          </Box>
        </Stack>
      </Box>

      {/* 2. Indicação e Foco Infeccioso */}
      <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
        <Stack gap={4}>
          <Flex
            flexWrap="wrap"
            align="center"
            justify="space-between"
            gap={2}
            pb={2.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="center" gap={2.5}>
              <Flex
                w={7}
                h={7}
                rounded="sm"
                bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:stethoscope" width={15} height={15} />
              </Flex>
              <Box>
                <Heading
                  as="h4"
                  fontFamily="mono"
                  fontSize="11px"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color="fg.primary"
                >
                  02 / Indicação e Foco Infeccioso
                </Heading>
                <Text fontSize="11px" color="fg.muted">
                  Selecione a síndrome clínica principal e o foco infeccioso suspeito/confirmado
                </Text>
              </Box>
            </Flex>

            <Flex
              display="inline-flex"
              p={0.5}
              rounded="sm"
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
              gap={0.5}
            >
              <Button
                type="button"
                size="xs"
                variant={activeTabAnti === 'INDICACAO' ? 'solid' : 'ghost'}
                colorPalette={activeTabAnti === 'INDICACAO' ? 'brand' : undefined}
                onClick={() => setActiveTabAnti('INDICACAO')}
                h="28px"
                px={3}
                rounded="sm"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                cursor="pointer"
                bg={
                  activeTabAnti === 'INDICACAO'
                    ? { base: 'brand.600', _dark: 'brand.500' }
                    : 'transparent'
                }
                color={activeTabAnti === 'INDICACAO' ? 'white' : 'fg.secondary'}
                _hover={
                  activeTabAnti === 'INDICACAO'
                    ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                    : { bg: 'bg.subtle', color: 'fg.primary' }
                }
              >
                Indicação {indicacao ? '✓' : ''}
              </Button>
              <Button
                type="button"
                size="xs"
                variant={activeTabAnti === 'FOCO' ? 'solid' : 'ghost'}
                colorPalette={activeTabAnti === 'FOCO' ? 'brand' : undefined}
                onClick={() => setActiveTabAnti('FOCO')}
                h="28px"
                px={3}
                rounded="sm"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                cursor="pointer"
                bg={
                  activeTabAnti === 'FOCO'
                    ? { base: 'brand.600', _dark: 'brand.500' }
                    : 'transparent'
                }
                color={activeTabAnti === 'FOCO' ? 'white' : 'fg.secondary'}
                _hover={
                  activeTabAnti === 'FOCO'
                    ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                    : { bg: 'bg.subtle', color: 'fg.primary' }
                }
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
                      rounded="sm"
                      borderWidth="1px"
                      borderLeftWidth={selecionado ? '3px' : '1px'}
                      transition="all 0.15s"
                      bg={
                        selecionado
                          ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                          : 'bg.surface'
                      }
                      borderColor={
                        selecionado
                          ? { base: 'brand.300', _dark: 'brand.700' }
                          : 'border.subtle'
                      }
                      borderLeftColor={
                        selecionado
                          ? { base: 'brand.600', _dark: 'brand.400' }
                          : 'border.subtle'
                      }
                      _hover={selecionado ? undefined : { borderColor: 'border.strong' }}
                    >
                      <chakra.label display="flex" alignItems="center" gap={2.5} cursor="pointer">
                        <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={selecionado ? String('on') : ''} onValueChange={() => {
                            setIndicacao(ind.value);
                            setIndicacaoSubOpcao('');
                          }} name="indicacao"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                        <Text as="span" fontSize="12px" fontWeight="600" color="fg.primary">
                          {ind.label}
                        </Text>
                      </chakra.label>
                      {ind.options && selecionado && (
                        <Flex
                          mt={2}
                          pt={2}
                          borderTopWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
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
                              <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={indicacaoSubOpcao === opt ? String('on') : ''} onValueChange={() => setIndicacaoSubOpcao(opt)} name={`sub_${ind.value}`}><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                              <Text as="span" fontSize="12px" fontWeight="500" color="fg.secondary">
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
                rounded="sm"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                _hover={{ borderColor: 'border.strong' }}
                cursor="pointer"
              >
                <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(antibioticoprofilaxia)} onCheckedChange={(details) => setAntibioticoprofilaxia(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                <Text as="span" fontSize="12px" fontWeight="600" color="fg.primary">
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
                    rounded="sm"
                    borderWidth="1px"
                    borderLeftWidth={selecionado ? '3px' : '1px'}
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={
                      selecionado
                        ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                        : 'bg.surface'
                    }
                    borderColor={
                      selecionado
                        ? { base: 'brand.300', _dark: 'brand.700' }
                        : 'border.subtle'
                    }
                    borderLeftColor={
                      selecionado
                        ? { base: 'brand.600', _dark: 'brand.400' }
                        : 'border.subtle'
                    }
                    _hover={selecionado ? undefined : { borderColor: 'border.strong' }}
                  >
                    <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={selecionado ? String('on') : ''} onValueChange={() => setFocoInfeccioso(f.value)} name="foco"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                    <Text as="span" fontSize="12px" fontWeight="600" color="fg.primary">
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
      <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
        <Stack gap={4}>
          <Flex
            align="center"
            justify="space-between"
            gap={2}
            pb={2.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="center" gap={2.5}>
              <Flex
                w={7}
                h={7}
                rounded="sm"
                bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:microscope" width={15} height={15} />
              </Flex>
              <Box>
                <Heading
                  as="h4"
                  fontFamily="mono"
                  fontSize="11px"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color="fg.primary"
                >
                  03 / Culturas e Uso Prévio
                </Heading>
                <Text fontSize="11px" color="fg.muted">
                  Registre resultados microbiológicos e uso anterior de antibióticos
                </Text>
              </Box>
            </Flex>

            <Button
              type="button"
              size="xs"
              colorPalette="brand"
              bg={{ base: 'brand.600', _dark: 'brand.500' }}
              _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
              color="white"
              onClick={() => setShowAddCultura(true)}
              h="32px"
              px={3}
              rounded="sm"
              fontSize="12px"
              fontWeight="600"
              cursor="pointer"
              gap={1.5}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Incluir Cultura
            </Button>
          </Flex>

          {showAddCultura && (
            <Box
              p={3.5}
              bg="bg.surface"
              rounded="sm"
              borderWidth="1px"
              borderLeftWidth="3px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              <Stack gap={3}>
                <SimpleGrid columns={{ base: 1, sm: 2, md: 5 }} gap={2.5}>
                  <Input
                    placeholder="Cultura"
                    value={novaCultura.cultura}
                    onChange={(e) => setNovaCultura({ ...novaCultura, cultura: e.target.value })}
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontSize="13px"
                    color="fg.primary"
                  />
                  <Input
                    type="date"
                    value={novaCultura.data}
                    onChange={(e) => setNovaCultura({ ...novaCultura, data: e.target.value })}
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    color="fg.primary"
                  />
                  <Input
                    placeholder="Material"
                    value={novaCultura.material}
                    onChange={(e) => setNovaCultura({ ...novaCultura, material: e.target.value })}
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontSize="13px"
                    color="fg.primary"
                  />
                  <Input
                    placeholder="Microorganismo"
                    value={novaCultura.microorganismo}
                    onChange={(e) =>
                      setNovaCultura({ ...novaCultura, microorganismo: e.target.value })
                    }
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontSize="13px"
                    color="fg.primary"
                  />
                  <Input
                    placeholder="Sensibilidade"
                    value={novaCultura.sensibilidade}
                    onChange={(e) =>
                      setNovaCultura({ ...novaCultura, sensibilidade: e.target.value })
                    }
                    h="38px"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'border.strong' }}
                    rounded="sm"
                    fontSize="13px"
                    color="fg.primary"
                  />
                </SimpleGrid>
                <Flex justify="flex-end" gap={2}>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    color="fg.secondary"
                    _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                    onClick={() => setShowAddCultura(false)}
                    h="32px"
                    px={3}
                    rounded="sm"
                    fontSize="12px"
                    fontWeight="600"
                    cursor="pointer"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    colorPalette="brand"
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                    color="white"
                    onClick={handleAddCultura}
                    h="32px"
                    px={3.5}
                    rounded="sm"
                    fontSize="12px"
                    fontWeight="600"
                    cursor="pointer"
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
            rounded="sm"
            bg="bg.surface"
          >
            <Table.Root size="sm">
              <Table.Header bg="bg.subtle">
                <Table.Row>
                  <Table.ColumnHeader
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Cultura
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Data
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Material
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Microorganismo
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Sensibilidade
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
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
                    <Table.Cell colSpan={6} py={4} textAlign="center" fontSize="12px" color="fg.muted">
                      Nenhuma cultura registrada
                    </Table.Cell>
                  </Table.Row>
                ) : (
                  culturas.map((c, idx) => (
                    <Table.Row
                      key={idx}
                      borderBottomWidth="1px"
                      _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                    >
                      <Table.Cell fontSize="12px" fontWeight="600" color="fg.primary">
                        {c.cultura}
                      </Table.Cell>
                      <Table.Cell
                        fontFamily="mono"
                        fontSize="12px"
                        color="fg.secondary"
                        fontVariantNumeric="tabular-nums"
                      >
                        {c.data}
                      </Table.Cell>
                      <Table.Cell fontSize="12px" color="fg.secondary">
                        {c.material}
                      </Table.Cell>
                      <Table.Cell fontSize="12px" color="fg.secondary">
                        {c.microorganismo}
                      </Table.Cell>
                      <Table.Cell fontSize="12px" color="fg.secondary">
                        {c.sensibilidade}
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        <IconButton
                          type="button"
                          size="xs"
                          variant="ghost"
                          w="30px"
                          h="30px"
                          color="fg.muted"
                          _hover={{
                            color: { base: 'rose.600', _dark: 'rose.400' },
                            bg: { base: 'rose.50', _dark: 'rose.950/40' },
                          }}
                          rounded="sm"
                          cursor="pointer"
                          aria-label="Remover cultura"
                          onClick={() => setCulturas(culturas.filter((_, i) => i !== idx))}
                        >
                          <Icon icon="lucide:trash-2" width={15} height={15} />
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
              <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(usoPrevio)} onCheckedChange={(details) => setUsoPrevio(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              <Text as="span" fontSize="12px" fontWeight="600" color="fg.secondary">
                Uso prévio de antimicrobianos (especificar)
              </Text>
            </chakra.label>
            {usoPrevio && (
              <Input
                type="text"
                value={usoPrevioEspecificar}
                onChange={(e) => setUsoPrevioEspecificar(e.target.value)}
                placeholder="Quais antimicrobianos foram utilizados anteriormente?"
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                _focus={{ borderColor: 'border.strong' }}
                rounded="sm"
                fontSize="13px"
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
          variant="outline"
          bg="bg.surface"
          borderColor="border.subtle"
          color="fg.secondary"
          _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
          size="sm"
          h="36px"
          px={4}
          fontSize="12px"
          fontWeight="600"
          rounded="sm"
          cursor="pointer"
          gap={1.5}
        >
          <Icon icon="lucide:arrow-left" width={15} height={15} />
          Voltar para Posologia
        </Button>

        <Button
          type="button"
          onClick={handleConfirmar}
          colorPalette="brand"
          bg={{ base: 'brand.600', _dark: 'brand.500' }}
          _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
          color="white"
          size="sm"
          h="36px"
          px={5}
          fontSize="12px"
          fontWeight="600"
          rounded="sm"
          cursor="pointer"
          gap={1.5}
        >
          <Icon icon="lucide:check" width={15} height={15} />
          Finalizar Solicitação
        </Button>
      </Flex>
    </Stack>
  );
}
