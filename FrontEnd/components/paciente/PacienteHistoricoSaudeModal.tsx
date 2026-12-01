'use client';

import {
  Badge,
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
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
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
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'rose.50', _dark: 'rose.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
              align="center"
              justify="center"
              color={{ base: 'rose.600', _dark: 'rose.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:heart-pulse" width={18} height={18} />
            </Flex>
            <Box>
              <HStack gap={2}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                  Histórico de Saúde
                </Heading>
                <Badge
                  rounded="full"
                  px={2}
                  py={0.5}
                  fontSize="2xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette={podeEditar ? 'brand' : 'slate'}
                >
                  {podeEditar ? 'Editável' : 'Somente leitura'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Alergias, condições pré-existentes, medicações em uso, antecedentes, vulnerabilidades e vacinas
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
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box p={6} overflowY="auto" flex={1} className="custom-scrollbar">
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
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          flexShrink={0}
        >
          <Button
            type="button"
            size="sm"
            h="36px"
            px={5}
            rounded="xl"
            variant="outline"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.primary"
            fontWeight="semibold"
            fontSize="xs"
            cursor="pointer"
            onClick={onClose}
            _hover={{ bg: 'bg.muted' }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
