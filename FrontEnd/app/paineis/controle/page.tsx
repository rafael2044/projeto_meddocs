'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Stack,
  Text,
  chakra,
  createListCollection,
} from '@chakra-ui/react';

export default function ControlePaineisPage() {
  const [senha, setSenha] = useState('A-043');
  const [guiche, setGuiche] = useState('GUICHÊ 01');

  const [nome, setNome] = useState('');
  const [consultorio, setConsultorio] = useState('CONSULTÓRIO 01');
  const [medico, setMedico] = useState('DR. AUGUSTO XAVIER');
  const [especialidade, setEspecialidade] = useState('CARDIOLOGIA');

  const guichesCollection = useMemo(
    () =>
      createListCollection({
        items: ['GUICHÊ 01', 'GUICHÊ 02', 'GUICHÊ 03', 'GUICHÊ 04', 'GUICHÊ 05'].map((v) => ({
          value: v,
          label: v,
        })),
      }),
    [],
  );

  const consultoriosCollection = useMemo(
    () =>
      createListCollection({
        items: [
          ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => ({
            value: `CONSULTÓRIO ${String(i).padStart(2, '0')}`,
            label: `CONSULTÓRIO ${String(i).padStart(2, '0')}`,
          })),
          { value: 'SALA DE TRIAGEM 01', label: 'SALA DE TRIAGEM 01' },
          { value: 'SALA DE TRIAGEM 02', label: 'SALA DE TRIAGEM 02' },
        ],
      }),
    [],
  );

  const especialidadesCollection = useMemo(
    () =>
      createListCollection({
        items: ['CARDIOLOGIA', 'CLÍNICA GERAL', 'PEDIATRIA', 'GINECOLOGIA', 'TRIAGEM'].map((v) => ({
          value: v,
          label: v,
        })),
      }),
    [],
  );

  const chamarFicha = () => {
    const chamada = {
      id: Math.random().toString(36).substring(2, 9),
      senha,
      local: guiche,
      tipo: 'SENHA',
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };
    localStorage.setItem('ultima_chamada_ficha', JSON.stringify(chamada));
    toast.success(`Senha ${senha} chamada no ${guiche}`);

    const prefix = senha.split('-')[0];
    const num = parseInt(senha.split('-')[1] || '0', 10) + 1;
    setSenha(`${prefix}-${String(num).padStart(3, '0')}`);
  };

  const chamarAtendimento = () => {
    if (!nome) {
      toast.error('Informe o nome do paciente');
      return;
    }
    const chamada = {
      id: Math.random().toString(36).substring(2, 9),
      nome: nome.toUpperCase(),
      consultorio,
      medico,
      especialidade,
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };
    localStorage.setItem('ultima_chamada_atendimento', JSON.stringify(chamada));
    toast.success(`Paciente ${nome} chamado para ${consultorio}`);
    setNome('');
  };

  return (
    <Box minH="100vh" bg="bg.canvas" p={{ base: 4, sm: 8 }}>
      <Stack maxW="5xl" mx="auto" gap={6}>
        <Flex align="center" justify="space-between" gap={4} flexWrap="wrap">
          <HStack gap={3}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:monitor" width={22} height={22} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                Controle de Painéis
              </Heading>
              <Text color="fg.muted" fontSize="xs">
                Simulador local de chamadas em tempo real para TVs de recepção e consultórios
              </Text>
            </Box>
          </HStack>

          <HStack gap={2}>
            <Button asChild size="sm" variant="outline" h="36px" px={3.5} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.secondary" fontSize="xs">
              <a href="/paineis/ficha" target="_blank" rel="noreferrer">
                <Icon icon="lucide:monitor" width={14} height={14} />
                Abrir TV Recepção
              </a>
            </Button>
            <Button asChild size="sm" variant="outline" h="36px" px={3.5} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.secondary" fontSize="xs">
              <a href="/paineis/atendimento" target="_blank" rel="noreferrer">
                <Icon icon="lucide:tv" width={14} height={14} />
                Abrir TV Atendimento
              </a>
            </Button>
          </HStack>
        </Flex>

        <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
          {/* Painel de Recepção */}
          <Stack bg="bg.surface" rounded="2xl" p={6} shadow="xs" borderWidth="1px" borderColor="border.subtle" gap={5}>
            <HStack gap={2.5} borderBottomWidth="1px" borderColor="border.subtle" pb={3.5}>
              <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                <Icon icon="lucide:ticket" width={18} height={18} />
              </Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Painel de Recepção
              </Heading>
            </HStack>

            <Stack gap={4}>
              <Box>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Próxima senha
                </chakra.label>
                <Input
                  type="text"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value.toUpperCase())}
                  h="46px"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  fontSize="xl"
                  fontWeight="bold"
                  fontFamily="mono"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                />
              </Box>

              <Box>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Guichê de atendimento
                </chakra.label>
                <Select.Root
                  collection={guichesCollection}
                  value={[guiche]}
                  onValueChange={(d) => setGuiche(d.value[0] ?? 'GUICHÊ 01')}
                  positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="42px" bg="bg.subtle" borderColor="border.subtle" rounded="xl" fontSize="sm" fontWeight="semibold">
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5}>
                        {guichesCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>

              <Button
                type="button"
                onClick={chamarFicha}
                w="full"
                h="42px"
                rounded="xl"
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                fontWeight="semibold"
                fontSize="sm"
                cursor="pointer"
                gap={2}
              >
                <Icon icon="lucide:bell" width={16} height={16} />
                Chamar Senha
              </Button>
            </Stack>
          </Stack>

          {/* Painel de Atendimento */}
          <Stack bg="bg.surface" rounded="2xl" p={6} shadow="xs" borderWidth="1px" borderColor="border.subtle" gap={5}>
            <HStack gap={2.5} borderBottomWidth="1px" borderColor="border.subtle" pb={3.5}>
              <Box color="emerald.600" display="inline-flex">
                <Icon icon="lucide:user" width={18} height={18} />
              </Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Painel de Atendimento
              </Heading>
            </HStack>

            <Stack gap={4}>
              <Box>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Nome do paciente
                </chakra.label>
                <Input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: João da Silva"
                  h="42px"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  fontSize="sm"
                />
              </Box>

              <SimpleGrid columns={2} gap={3}>
                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Local
                  </chakra.label>
                  <Select.Root
                    collection={consultoriosCollection}
                    value={[consultorio]}
                    onValueChange={(d) => setConsultorio(d.value[0] ?? 'CONSULTÓRIO 01')}
                    positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                  >
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger h="40px" bg="bg.subtle" borderColor="border.subtle" rounded="xl" fontSize="xs" fontWeight="semibold">
                        <Select.ValueText placeholder="Selecione..." truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                          {consultoriosCollection.items.map((item) => (
                            <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                              <Select.ItemText>{item.label}</Select.ItemText>
                              <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select.Positioner>
                    </Portal>
                  </Select.Root>
                </Box>

                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Especialidade
                  </chakra.label>
                  <Select.Root
                    collection={especialidadesCollection}
                    value={[especialidade]}
                    onValueChange={(d) => setEspecialidade(d.value[0] ?? 'CARDIOLOGIA')}
                    positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                  >
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger h="40px" bg="bg.subtle" borderColor="border.subtle" rounded="xl" fontSize="xs" fontWeight="semibold">
                        <Select.ValueText placeholder="Selecione..." truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5}>
                          {especialidadesCollection.items.map((item) => (
                            <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                              <Select.ItemText>{item.label}</Select.ItemText>
                              <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select.Positioner>
                    </Portal>
                  </Select.Root>
                </Box>
              </SimpleGrid>

              <Box>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Médico / Profissional
                </chakra.label>
                <Input
                  type="text"
                  value={medico}
                  onChange={(e) => setMedico(e.target.value)}
                  h="40px"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  fontSize="sm"
                />
              </Box>

              <Button
                type="button"
                onClick={chamarAtendimento}
                w="full"
                h="42px"
                rounded="xl"
                colorPalette="emerald"
                bg="emerald.600"
                _hover={{ bg: 'emerald.700' }}
                color="white"
                fontWeight="semibold"
                fontSize="sm"
                cursor="pointer"
                gap={2}
              >
                <Icon icon="lucide:send" width={16} height={16} />
                Chamar Paciente
              </Button>
            </Stack>
          </Stack>
        </SimpleGrid>
      </Stack>
    </Box>
  );
}
