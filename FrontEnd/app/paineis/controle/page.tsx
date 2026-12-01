'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  SimpleGrid,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';

export default function ControlePaineisPage() {
  // Estado para Ficha (Senha)
  const [senha, setSenha] = useState('A-043');
  const [guiche, setGuiche] = useState('GUICHÊ 01');

  // Estado para Atendimento (Nome)
  const [nome, setNome] = useState('');
  const [consultorio, setConsultorio] = useState('CONSULTÓRIO 01');
  const [medico, setMedico] = useState('DR. AUGUSTO XAVIER');
  const [especialidade, setEspecialidade] = useState('CARDIOLOGIA');

  const chamarFicha = () => {
    const chamada = {
      id: Math.random().toString(36).substring(2, 9),
      senha,
      local: guiche,
      tipo: 'SENHA',
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    };
    localStorage.setItem('ultima_chamada_ficha', JSON.stringify(chamada));
    toast.success(`Senha ${senha} chamada no ${guiche}`);

    // Incrementa a senha automaticamente para o próximo
    const prefix = senha.split('-')[0];
    const num = parseInt(senha.split('-')[1]) + 1;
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
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    };
    localStorage.setItem('ultima_chamada_atendimento', JSON.stringify(chamada));
    toast.success(`Paciente ${nome} chamado para ${consultorio}`);
    setNome('');
  };

  return (
    <Box minH="100vh" bg="bg.canvas" p={8}>
      <Stack maxW="4xl" mx="auto" gap={8}>

        <Flex align="center" gap={4}>
          <Flex p={3} bg="blue.600" rounded="2xl" shadow="lg" color="white">
            <Icon icon="lucide:monitor" width={32} height={32} />
          </Flex>
          <Box>
            <Heading as="h1" fontSize="3xl" fontWeight="black" color="fg.primary" textTransform="uppercase" fontStyle="italic" letterSpacing="tighter">
              Controle de Painéis
            </Heading>
            <Text color="fg.muted" fontWeight="bold" textTransform="uppercase" letterSpacing="widest" fontSize="xs">
              Simulador de Chamadas em Tempo Real
            </Text>
          </Box>
        </Flex>

        <SimpleGrid columns={{ base: 1, md: 2 }} gap={8}>

          {/* CONTROLE DE SENHAS (FICHA) */}
          <Stack
            bg="bg.surface"
            rounded="3xl"
            p={8}
            shadow="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            gap={6}
          >
            <Flex align="center" gap={3} borderBottomWidth="1px" borderColor="border.subtle" pb={4}>
              <Box color="blue.600">
                <Icon icon="lucide:hash" width={24} height={24} />
              </Box>
              <Heading as="h2" fontSize="xl" fontWeight="black" color="fg.primary" textTransform="uppercase" letterSpacing="tight">
                Painel de Recepção
              </Heading>
            </Flex>

            <Stack gap={4}>
              <Box>
                <chakra.label display="block" fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mb={2}>
                  Próxima Senha
                </chakra.label>
                <Input
                  type="text"
                  value={senha}
                  onChange={e => setSenha(e.target.value.toUpperCase())}
                  w="full"
                  bg="bg.subtle"
                  borderWidth="2px"
                  borderColor="border.subtle"
                  rounded="2xl"
                  px={6}
                  py={4}
                  h="auto"
                  fontSize="2xl"
                  fontWeight="black"
                  color="blue.600"
                  _focus={{ borderColor: 'blue.500' }}
                />
              </Box>

              <Box>
                <chakra.label display="block" fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mb={2}>
                  Local de Atendimento
                </chakra.label>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "GUICHÊ 01", label: "GUICHÊ 01" }, { value: "GUICHÊ 02", label: "GUICHÊ 02" }, { value: "GUICHÊ 03", label: "GUICHÊ 03" }, { value: "GUICHÊ 04", label: "GUICHÊ 04" }, { value: "GUICHÊ 05", label: "GUICHÊ 05" }] });
                  return (
                    <Select.Root collection={_col1} value={String((guiche) ?? '') !== '' ? [String(guiche)] : []} onValueChange={(details) => setGuiche((details.value[0] ?? ''))} size="lg" width="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger bg="bg.subtle" borderWidth="2px" borderColor="border.subtle" rounded="2xl" px={6} py={4} h="auto" fontSize="lg" fontWeight="bold" color="fg.primary">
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
              </Box>

              <Button
                type="button"
                onClick={chamarFicha}
                w="full"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                fontWeight="black"
                py={5}
                h="auto"
                rounded="2xl"
                shadow="lg"
                gap={3}
                fontSize="lg"
                textTransform="uppercase"
                letterSpacing="widest"
              >
                <Icon icon="lucide:bell" width={24} height={24} /> Chamar Senha
              </Button>
            </Stack>

            <Text fontSize="10px" color="fg.muted" textAlign="center" fontWeight="medium" fontStyle="italic">
              * Abra o link <b>/paineis/ficha</b> em outra aba/monitor para ver o resultado.
            </Text>
          </Stack>

          {/* CONTROLE DE CONSULTÓRIOS (NOME) */}
          <Stack
            bg="bg.surface"
            rounded="3xl"
            p={8}
            shadow="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            gap={6}
          >
            <Flex align="center" gap={3} borderBottomWidth="1px" borderColor="border.subtle" pb={4}>
              <Box color="emerald.600">
                <Icon icon="lucide:user" width={24} height={24} />
              </Box>
              <Heading as="h2" fontSize="xl" fontWeight="black" color="fg.primary" textTransform="uppercase" letterSpacing="tight">
                Painel de Atendimento
              </Heading>
            </Flex>

            <Stack gap={4}>
              <Box>
                <chakra.label display="block" fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mb={2}>
                  Nome do Paciente
                </chakra.label>
                <Input
                  type="text"
                  value={nome}
                  onChange={e => setNome(e.target.value)}
                  placeholder="EX: JOÃO DA SILVA"
                  w="full"
                  bg="bg.subtle"
                  borderWidth="2px"
                  borderColor="border.subtle"
                  rounded="2xl"
                  px={6}
                  py={4}
                  h="auto"
                  fontSize="xl"
                  fontWeight="bold"
                  color="emerald.600"
                  _focus={{ borderColor: 'emerald.500' }}
                />
              </Box>

              <SimpleGrid columns={2} gap={4}>
                <Box>
                  <chakra.label display="block" fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mb={2}>
                    Local
                  </chakra.label>
                  {(() => {
                    const _col2 = createListCollection({ items: [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => ({ value: `CONSULTÓRIO ${String(i).padStart(2, '0')}`, label: `CONSULTÓRIO ${String(i).padStart(2, '0')}` })), { value: "SALA DE TRIAGEM 01", label: "SALA DE TRIAGEM 01" }, { value: "SALA DE TRIAGEM 02", label: "SALA DE TRIAGEM 02" }] });
                    return (
                      <Select.Root collection={_col2} value={String((consultorio) ?? '') !== '' ? [String(consultorio)] : []} onValueChange={(details) => setConsultorio((details.value[0] ?? ''))} size="md" width="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger bg="bg.subtle" borderWidth="2px" borderColor="border.subtle" rounded="xl" px={4} py={3} h="auto" fontSize="sm" fontWeight="bold" color="fg.primary">
                            <Select.ValueText placeholder='Selecione...' truncate />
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
                <Box>
                  <chakra.label display="block" fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mb={2}>
                    Especialidade
                  </chakra.label>
                  {(() => {
                    const _col3 = createListCollection({ items: [{ value: "CARDIOLOGIA", label: "CARDIOLOGIA" }, { value: "CLÍNICA GERAL", label: "CLÍNICA GERAL" }, { value: "PEDIATRIA", label: "PEDIATRIA" }, { value: "GINECOLOGIA", label: "GINECOLOGIA" }, { value: "TRIAGEM", label: "TRIAGEM" }] });
                    return (
                      <Select.Root collection={_col3} value={String((especialidade) ?? '') !== '' ? [String(especialidade)] : []} onValueChange={(details) => setEspecialidade((details.value[0] ?? ''))} size="md" width="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger bg="bg.subtle" borderWidth="2px" borderColor="border.subtle" rounded="xl" px={4} py={3} h="auto" fontSize="sm" fontWeight="bold" color="fg.primary">
                            <Select.ValueText placeholder='Selecione...' truncate />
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
                </Box>
              </SimpleGrid>

              <Box>
                <chakra.label display="block" fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mb={2}>
                  Médico / Profissional
                </chakra.label>
                <Input
                  type="text"
                  value={medico}
                  onChange={e => setMedico(e.target.value)}
                  w="full"
                  bg="bg.subtle"
                  borderWidth="2px"
                  borderColor="border.subtle"
                  rounded="xl"
                  px={4}
                  py={3}
                  h="auto"
                  fontSize="sm"
                  fontWeight="bold"
                  color="fg.primary"
                  _focus={{ borderColor: 'emerald.500' }}
                />
              </Box>

              <Button
                type="button"
                onClick={chamarAtendimento}
                w="full"
                colorPalette="emerald"
                bg="emerald.600"
                _hover={{ bg: 'emerald.700' }}
                color="white"
                fontWeight="black"
                py={5}
                h="auto"
                rounded="2xl"
                shadow="lg"
                gap={3}
                fontSize="lg"
                textTransform="uppercase"
                letterSpacing="widest"
              >
                <Icon icon="lucide:send" width={24} height={24} /> Chamar Paciente
              </Button>
            </Stack>

            <Text fontSize="10px" color="fg.muted" textAlign="center" fontWeight="medium" fontStyle="italic">
              * Abra o link <b>/paineis/atendimento</b> em outra aba/monitor para ver o resultado.
            </Text>
          </Stack>

        </SimpleGrid>

        <Flex
          bg="amber.50"
          borderWidth="1px"
          borderColor="amber.200"
          _dark={{ bg: 'amber.900/10', borderColor: 'amber.900/30' }}
          rounded="3xl"
          p={8}
          align="flex-start"
          gap={6}
        >
          <Flex p={3} bg="amber.100" _dark={{ bg: 'amber.900/50' }} rounded="2xl" color="amber.600" flexShrink={0}>
            <Icon icon="lucide:shield-alert" width={32} height={32} />
          </Flex>
          <Box>
            <Heading as="h4" fontSize="xl" fontWeight="black" color="amber.800" _dark={{ color: 'amber.400' }} textTransform="uppercase" letterSpacing="tight" mb={2}>
              Orientações de Uso para o Protótipo
            </Heading>
            <chakra.ul fontSize="sm" color="amber.700" _dark={{ color: 'amber.500' }} fontWeight="medium" listStyleType="disc" ml={4} display="flex" flexDirection="column" gap={2}>
              <li>Utilize este painel para simular a chamada de pacientes reais no sistema.</li>
              <li>A comunicação entre este controle e os painéis de visualização ocorre localmente no navegador (LocalStorage).</li>
              <li>Para que a comunicação funcione, os painéis e o controle devem estar no mesmo navegador (mas podem estar em janelas/abas separadas).</li>
              <li>Ao chamar um novo paciente, o painel emitirá um alerta visual (piscará) e jogará a chamada anterior para o histórico lateral.</li>
            </chakra.ul>
          </Box>
        </Flex>

      </Stack>
    </Box>
  );
}
