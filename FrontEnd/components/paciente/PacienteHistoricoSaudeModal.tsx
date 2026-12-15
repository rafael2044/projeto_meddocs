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
  chakra,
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

export function PacienteHistoricoSaudeModal(props: PacienteHistoricoSaudeModalProps) {
  if (!props.isOpen || !props.paciente) return null;
  return (
    <PacienteHistoricoSaudeDialog
      key={props.paciente.id}
      {...props}
    />
  );
}

function PacienteHistoricoSaudeDialog({ onClose, paciente }: PacienteHistoricoSaudeModalProps) {
  const podeEditar = useCan({
    permissions: ['paciente:atualizar', 'atendimento:atualizar', 'atendimento:triagem:pagina'],
  });

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="5xl"
        maxH="92vh"
        direction="column"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              PRONTUÁRIO • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Histórico de Saúde
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Alergias, condições pré-existentes, medicações em uso, antecedentes, vulnerabilidades e vacinas
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar histórico de saúde"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            onClick={onClose}
            color={swissFgMuted}
            rounded="sm"
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Abas Editoriais (indicador de modo) */}
        <HStack gap={5} px={6} borderBottomWidth="1px" borderColor={swissBorder} bg={swissSubtle} flexShrink={0} overflowX="auto">
          <chakra.button
            type="button"
            py={2.5}
            fontSize="11px"
            fontFamily="mono"
            fontWeight="700"
            letterSpacing="0.08em"
            textTransform="uppercase"
            whiteSpace="nowrap"
            display="inline-flex"
            alignItems="center"
            gap={1.5}
            color={swissAccent}
            borderBottomWidth="2px"
            borderColor={swissAccent}
            mb="-1px"
            bg="transparent"
            cursor="default"
          >
            01 / HISTÓRICO DE SAÚDE
            <Badge
              size="xs"
              rounded="sm"
              variant="subtle"
              colorPalette={podeEditar ? 'brand' : 'slate'}
              fontSize="2xs"
              fontWeight="semibold"
              ml={2}
            >
              {podeEditar ? 'Editável' : 'Somente leitura'}
            </Badge>
          </chakra.button>
        </HStack>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6} className="custom-scrollbar">
          <Stack gap={5}>
            <PacienteCabecalhoResumo paciente={paciente} />
            <HistoricoSaudeCards
              pacienteId={paciente.id}
              paciente={paciente}
              readOnly={!podeEditar}
            />
          </Stack>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          justify="flex-end"
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            h="36px"
            px={5}
            rounded="sm"
            bg={swissSurface}
            borderColor={swissBorder}
            color={swissFgSecondary}
            fontSize="xs"
            fontWeight="600"
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}