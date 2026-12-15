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
    <VStack
      align="stretch"
      gap={4}
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      {/* IDENTIFICAÇÃO DO PACIENTE */}
      <Box
        bg="bg.surface"
        rounded="md"
        shadow="2xs"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        p={5}
        position="relative"
        overflow="hidden"
      >
        <HStack gap={2.5} pb={3} mb={4} borderBottomWidth="1px" borderColor="border.subtle">
          <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
            <Icon icon="lucide:user" width={15} height={15} />
          </Box>
          <Box>
            <Heading
              as="h2"
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.14em"
              textTransform="uppercase"
              color="fg.primary"
            >
              01 / Identificação do Paciente
            </Heading>
            <Text fontSize="11px" color="fg.muted" mt={0.5}>
              Dados cadastrais e prontuário
            </Text>
          </Box>
        </HStack>

        <VStack align="stretch" gap={4}>
          <Flex align="start" gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="sm"
              bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              color={{ base: 'brand.700', _dark: 'brand.300' }}
              align="center"
              justify="center"
              fontFamily="mono"
              fontWeight="700"
              fontSize="13px"
              flexShrink={0}
            >
              {iniciais || 'P'}
            </Flex>
            <Box minW={0} flex={1}>
              <Text
                fontWeight="700"
                color="fg.primary"
                fontSize="17px"
                letterSpacing="-0.015em"
                lineHeight="1.25"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {atendimento?.paciente?.nome}
              </Text>
              <Box
                as="span"
                display="inline-flex"
                alignItems="center"
                mt={1.5}
                px={2}
                py={0.5}
                bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.06em"
                rounded="sm"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
              >
                FICHA #{atendimento?.num_ficha || atendimento?.id}
              </Box>
            </Box>
          </Flex>

          <SimpleGrid columns={2} gap={2.5} pt={3} borderTopWidth="1px" borderColor="border.subtle">
            <Box p={3} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text
                fontFamily="mono"
                fontSize="9px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1}
              >
                CPF
              </Text>
              <Text
                fontWeight="600"
                color="fg.primary"
                fontSize="12px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
              >
                {maskCPF(atendimento?.paciente?.cpf || '') || 'N/A'}
              </Text>
            </Box>
            <Box p={3} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text
                fontFamily="mono"
                fontSize="9px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1}
              >
                Data Nasc.
              </Text>
              <Text
                fontWeight="600"
                color="fg.primary"
                fontSize="12px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
              >
                {atendimento?.paciente?.data_nascimento
                  ? new Date(atendimento.paciente.data_nascimento).toLocaleDateString('pt-BR')
                  : 'N/A'}
              </Text>
            </Box>
          </SimpleGrid>

          <Box pt={1}>
            <Button
              type="button"
              onClick={onAbrirHistorico}
              variant="outline"
              w="full"
              h="36px"
              bg="bg.surface"
              color={{ base: 'brand.700', _dark: 'brand.300' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              _hover={{
                bg: { base: 'brand.50', _dark: 'brand.950/50' },
                borderColor: { base: 'brand.400', _dark: 'brand.600' },
              }}
              rounded="sm"
              fontSize="12px"
              fontWeight="600"
              px={4}
              cursor="pointer"
              gap={2}
            >
              <Icon icon="lucide:history" width={15} height={15} />
              Ver Histórico Clínico
            </Button>
          </Box>
        </VStack>
      </Box>

      {/* INFORMAÇÕES DO AGENDAMENTO */}
      {atendimento?.agendamento && (
        <Box
          bg="bg.surface"
          rounded="md"
          shadow="2xs"
          borderWidth="1px"
          borderColor="border.subtle"
          p={5}
        >
          <HStack gap={2.5} pb={3} mb={4} borderBottomWidth="1px" borderColor="border.subtle">
            <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
              <Icon icon="lucide:calendar" width={15} height={15} />
            </Box>
            <Box>
              <Heading
                as="h2"
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.14em"
                textTransform="uppercase"
                color="fg.primary"
              >
                02 / Agendamento
              </Heading>
              <Text fontSize="11px" color="fg.muted" mt={0.5}>
                Horário e profissional vinculado
              </Text>
            </Box>
          </HStack>
          <VStack align="stretch" gap={2.5}>
            <Box p={3} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text
                fontFamily="mono"
                fontSize="9px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1}
              >
                Data e Hora Marcada
              </Text>
              <Text
                fontWeight="600"
                color="fg.primary"
                fontSize="12px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
              >
                {new Date(atendimento.agendamento.data_hora).toLocaleString('pt-BR')}
              </Text>
            </Box>
            <Box p={3} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text
                fontFamily="mono"
                fontSize="9px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1}
              >
                Profissional
              </Text>
              <Text fontWeight="600" color="fg.primary" fontSize="12px">
                Dr(a). {atendimento?.profissional?.nome}
              </Text>
            </Box>
          </VStack>
        </Box>
      )}

      {/* CLASSIFICAÇÃO / TRIAGEM */}
      <Box
        bg="bg.surface"
        rounded="md"
        shadow="2xs"
        borderWidth="1px"
        borderColor="border.subtle"
        p={5}
      >
        <HStack gap={2.5} pb={3} mb={4} borderBottomWidth="1px" borderColor="border.subtle">
          <Box color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
            <Icon icon="lucide:activity" width={15} height={15} />
          </Box>
          <Box>
            <Heading
              as="h2"
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.14em"
              textTransform="uppercase"
              color="fg.primary"
            >
              {atendimento?.agendamento ? '03' : '02'} / Classificação e Triagem
            </Heading>
            <Text fontSize="11px" color="fg.muted" mt={0.5}>
              Sinais vitais registrados pela enfermagem
            </Text>
          </Box>
        </HStack>

        <SimpleGrid columns={2} gap={2.5}>
          <GridItem colSpan={2}>
            <Box bg="bg.subtle" p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle">
              <Text
                fontFamily="mono"
                fontSize="9px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1}
              >
                Queixa Principal
              </Text>
              <Text fontWeight="500" color="fg.primary" fontSize="12px" lineHeight="relaxed">
                {atendimento?.queixa_principal || '--'}
              </Text>
            </Box>
          </GridItem>
          <Box bg="bg.subtle" p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle">
            <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={1}>
              Pressão Art.
            </Text>
            <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color="fg.primary" fontSize="12px">
              {atendimento?.pressao_arterial || '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle">
            <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={1}>
              Freq. Cardíaca
            </Text>
            <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color="fg.primary" fontSize="12px">
              {atendimento?.frequencia_card ? `${atendimento.frequencia_card} bpm` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle">
            <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={1}>
              Freq. Resp.
            </Text>
            <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color="fg.primary" fontSize="12px">
              {atendimento?.frequencia_respiratoria ? `${atendimento.frequencia_respiratoria} irpm` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle">
            <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={1}>
              Sat. O2
            </Text>
            <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color="fg.primary" fontSize="12px">
              {atendimento?.saturacao_oxigenio ? `${atendimento.saturacao_oxigenio}%` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle">
            <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={1}>
              Temperatura
            </Text>
            <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color="fg.primary" fontSize="12px">
              {atendimento?.temperatura ? `${atendimento.temperatura}°C` : '--'}
            </Text>
          </Box>
          <Box bg="bg.subtle" p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle">
            <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={1}>
              Dor (0-10)
            </Text>
            <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color="fg.primary" fontSize="12px">
              {atendimento?.escala_de_dor ?? '--'}
            </Text>
          </Box>
        </SimpleGrid>
      </Box>
    </VStack>
  );
}
