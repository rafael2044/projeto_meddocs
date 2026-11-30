'use client';

import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useCan } from '@/components/Can';
import { PacienteCabecalhoResumo } from '@/components/atendimento/historico-saude/PacienteCabecalhoResumo';
import { HistoricoSaudeCards } from '@/components/atendimento/historico-saude/HistoricoSaudeCards';

interface PacienteHistoricoSaudeModalProps {
  isOpen: boolean;
  onClose: () => void;
  paciente: any | null;
}

export function PacienteHistoricoSaudeModal({
  isOpen,
  onClose,
  paciente,
}: PacienteHistoricoSaudeModalProps) {
  const podeEditar = useCan({
    permissions: ['paciente:atualizar', 'atendimento:atualizar', 'atendimento:triagem:pagina'],
  });

  if (!isOpen || !paciente) return null;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="5xl"
        maxH="92vh"
        direction="column"
        overflow="hidden"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'rose.100', _dark: 'rgba(159, 18, 57, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'rose.600', _dark: 'rose.400' }}
            >
              <Icon icon="lucide:heart-pulse" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Histórico de Saúde do Paciente
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                {podeEditar
                  ? 'Consulte, inclua ou atualize condições, alergias, medicamentos em uso, antecedentes, vulnerabilidades e vacinas'
                  : 'Visualização do histórico de saúde persistente do paciente'}
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar histórico de saúde"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            rounded="xl"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box p={6} overflowY="auto" flex={1}>
          <Stack gap={5}>
            <PacienteCabecalhoResumo paciente={paciente} />
            <HistoricoSaudeCards
              pacienteId={paciente.id}
              paciente={paciente}
              readOnly={!podeEditar}
            />
          </Stack>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={3.5}
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={onClose}
            px={6}
            py={2}
            h="auto"
            bg={{ base: 'slate.900', _dark: 'slate.800' }}
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            rounded="xl"
            _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
