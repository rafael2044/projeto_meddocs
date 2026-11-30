'use client';

import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { calcularIdadeDetalhada } from './HistoricoSaudeConstantes';

interface PacienteCabecalhoResumoProps {
  paciente: {
    nome?: string;
    numero_prontuario?: string | number | null;
    data_nascimento?: string | null;
    sexo?: string | null;
  } | null;
}

export function PacienteCabecalhoResumo({ paciente }: PacienteCabecalhoResumoProps) {
  if (!paciente) return null;

  const idade = calcularIdadeDetalhada(paciente.data_nascimento);
  const dataNascFormatada = paciente.data_nascimento
    ? new Date(`${paciente.data_nascimento.slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR')
    : '—';
  const sexoLabel =
    paciente.sexo === 'M' ? 'Masculino' : paciente.sexo === 'F' ? 'Feminino' : paciente.sexo || '—';

  return (
    <Box
      rounded="xl"
      bg="bg.subtle"
      borderWidth="1px"
      borderColor="border.subtle"
      p={4}
    >
      <Box mb={3}>
        <Text fontSize="11px" fontWeight="medium" color="fg.muted">
          Paciente
        </Text>
        <Text fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
          {paciente.nome || '—'}
        </Text>
      </Box>
      <SimpleGrid columns={{ base: 2, sm: 4 }} gap={3}>
        <Flex align="flex-start" gap={2}>
          <Box color="blue.500" mt={0.5} flexShrink={0}>
            <Icon icon="lucide:file-text" width={15} height={15} />
          </Box>
          <Box minW={0}>
            <Text fontSize="11px" color="fg.muted">Prontuário</Text>
            <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate>
              {paciente.numero_prontuario || '—'}
            </Text>
          </Box>
        </Flex>
        <Flex align="flex-start" gap={2}>
          <Box color="blue.500" mt={0.5} flexShrink={0}>
            <Icon icon="lucide:calendar-days" width={15} height={15} />
          </Box>
          <Box minW={0}>
            <Text fontSize="11px" color="fg.muted">Data de nascimento</Text>
            <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate>
              {dataNascFormatada}
            </Text>
          </Box>
        </Flex>
        <Flex align="flex-start" gap={2}>
          <Box color="blue.500" mt={0.5} flexShrink={0}>
            <Icon icon="lucide:user" width={15} height={15} />
          </Box>
          <Box minW={0}>
            <Text fontSize="11px" color="fg.muted">Idade</Text>
            <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate>
              {idade.textoCurto}
            </Text>
          </Box>
        </Flex>
        <Flex align="flex-start" gap={2}>
          <Box color="blue.500" mt={0.5} flexShrink={0}>
            <Icon icon="lucide:user-round" width={15} height={15} />
          </Box>
          <Box minW={0}>
            <Text fontSize="11px" color="fg.muted">Sexo</Text>
            <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate>
              {sexoLabel}
            </Text>
          </Box>
        </Flex>
      </SimpleGrid>
    </Box>
  );
}
