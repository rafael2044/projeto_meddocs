'use client';

import { Box, Button, Flex, GridItem, Heading, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react';
import { Atendimento } from '@/types/assistencial/atendimento';
import { maskCPF } from '@/utils/masks';
import { Icon } from '@iconify/react';

interface InfoPacienteAtendimentoProps {
  atendimento: Atendimento | null;
  onAbrirHistorico: () => void;
}

export function InfoPacienteAtendimento({ atendimento, onAbrirHistorico }: InfoPacienteAtendimentoProps) {
  const nomePaciente = atendimento?.paciente?.nome || 'Paciente';
  const iniciais = nomePaciente
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p: string) => p[0]?.toUpperCase())
    .join('');

  return (
    <VStack align="stretch" gap={4}>
      {/* IDENTIFICAÇÃO DO PACIENTE */}
      <Box
        bg="bg.surface"
        rounded="2xl"
        boxShadow="xs"
        borderWidth="1px"
        borderColor="border.subtle"
        p={5}
        position="relative"
        overflow="hidden"
      >
        <HStack gap={2.5} pb={3} mb={4} borderBottomWidth="1px" borderColor="border.subtle">
          <Flex
            w={7}
            h={7}
            rounded="lg"
            bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon="lucide:user" width={16} height={16} />
          </Flex>
          <Box>
            <Heading as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
              Identificação do Paciente
            </Heading>
            <Text fontSize="11px" color="fg.muted">
              Dados cadastrais e prontuário
            </Text>
          </Box>
        </HStack>

        <VStack align="stretch" gap={4}>
          <Flex align="start" gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              fontWeight="bold"
              fontSize="sm"
              flexShrink={0}
            >
              {iniciais || 'P'}
            </Flex>
            <Box minW={0} flex={1}>
              <Text fontWeight="bold" color="fg.primary" fontSize="md" lineHeight="snug">
                {atendimento?.paciente?.nome}
              </Text>
              <Box
                as="span"
                display="inline-flex"
                alignItems="center"
                mt={1.5}
                px={2.5}
                py={0.5}
                bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                fontSize="xs"
                fontWeight="semibold"
                rounded="lg"
                fontFamily="mono"
              >
                Ficha #{atendimento?.num_ficha || atendimento?.id}
              </Box>
            </Box>
          </Flex>

          <SimpleGrid columns={2} gap={3} pt={3} borderTopWidth="1px" borderColor="border.subtle">
            <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
                CPF
              </Text>
              <Text fontWeight="semibold" color="fg.primary" fontSize="xs" fontFamily="mono">
                {maskCPF(atendimento?.paciente?.cpf || '') || 'N/A'}
              </Text>
            </Box>
            <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
                Data Nasc.
              </Text>
              <Text fontWeight="semibold" color="fg.primary" fontSize="xs">
                {atendimento?.paciente?.data_nascimento
                  ? new Date(atendimento.paciente.data_nascimento).toLocaleDateString('pt-BR')
                  : 'N/A'}
              </Text>
            </Box>
          </SimpleGrid>

          <Box pt={2}>
            <Button
              type="button"
              onClick={onAbrirHistorico}
              w="full"
              bg="bg.subtle"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              borderWidth="1px"
              borderColor="border.subtle"
              _hover={{
                bg: { base: 'brand.50', _dark: 'brand.900/30' },
                borderColor: { base: 'brand.200', _dark: 'brand.800' },
              }}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              py={2.5}
              px={4}
              h="auto"
              gap={2}
            >
              <Icon icon="lucide:history" width={16} height={16} />
              Ver Histórico Clínico
            </Button>
          </Box>
        </VStack>
      </Box>

      {/* INFORMAÇÕES DO AGENDAMENTO */}
      {atendimento?.agendamento && (
        <Box
          bg="bg.surface"
          rounded="2xl"
          boxShadow="xs"
          borderWidth="1px"
          borderColor="border.subtle"
          p={5}
        >
          <HStack gap={2.5} pb={3} mb={4} borderBottomWidth="1px" borderColor="border.subtle">
            <Flex
              w={7}
              h={7}
              rounded="lg"
              bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:calendar" width={16} height={16} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
                Informações do Agendamento
              </Heading>
              <Text fontSize="11px" color="fg.muted">
                Horário e profissional vinculado
              </Text>
            </Box>
          </HStack>
          <VStack align="stretch" gap={3}>
            <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
                Data e Hora Marcada
              </Text>
              <Text fontWeight="semibold" color="fg.primary" fontSize="xs">
                {new Date(atendimento.agendamento.data_hora).toLocaleString('pt-BR')}
              </Text>
            </Box>
            <Box p={3} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
                Profissional
              </Text>
              <Text fontWeight="semibold" color="fg.primary" fontSize="xs">
                Dr(a). {atendimento?.profissional?.nome}
              </Text>
            </Box>
          </VStack>
        </Box>
      )}

      {/* CLASSIFICAÇÃO / TRIAGEM */}
      <Box
        bg="bg.surface"
        rounded="2xl"
        boxShadow="xs"
        borderWidth="1px"
        borderColor="border.subtle"
        p={5}
      >
        <HStack gap={2.5} pb={3} mb={4} borderBottomWidth="1px" borderColor="border.subtle">
          <Flex
            w={7}
            h={7}
            rounded="lg"
            bg={{ base: 'brand.100', _dark: 'brand.900/30' }}
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon="lucide:activity" width={16} height={16} />
          </Flex>
          <Box>
            <Heading as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
              Classificação / Triagem
            </Heading>
            <Text fontSize="11px" color="fg.muted">
              Sinais vitais registrados pela enfermagem
            </Text>
          </Box>
        </HStack>

        <SimpleGrid columns={2} gap={2.5}>
          <GridItem colSpan={2}>
            <Box bg="bg.subtle" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={1}>
                Queixa Principal
              </Text>
              <Text fontWeight="semibold" color="fg.primary" fontSize="xs" lineHeight="relaxed">
                {atendimento?.queixa_principal || '--'}
              </Text>
            </Box>
          </GridItem>
          <Box bg="bg.subtle" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
              Pressão Art.
            </Text>
            <Text fontWeight="bold" color="fg.primary" fontSize="xs">
              {atendimento?.pressao_arterial || '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
              Freq. Cardíaca
            </Text>
            <Text fontWeight="bold" color="fg.primary" fontSize="xs">
              {atendimento?.frequencia_card ? `${atendimento.frequencia_card} bpm` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
              Freq. Resp.
            </Text>
            <Text fontWeight="bold" color="fg.primary" fontSize="xs">
              {atendimento?.frequencia_respiratoria ? `${atendimento.frequencia_respiratoria} irpm` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
              Sat. O2
            </Text>
            <Text fontWeight="bold" color="fg.primary" fontSize="xs">
              {atendimento?.saturacao_oxigenio ? `${atendimento.saturacao_oxigenio}%` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
              Temperatura
            </Text>
            <Text fontWeight="bold" color="fg.primary" fontSize="xs">
              {atendimento?.temperatura ? `${atendimento.temperatura}°C` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
              Dor (0-10)
            </Text>
            <Text fontWeight="bold" color="fg.primary" fontSize="xs">
              {atendimento?.escala_de_dor ?? '--'}
            </Text>
          </Box>
        </SimpleGrid>
      </Box>
    </VStack>
  );
}
