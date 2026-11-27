'use client';

import { Badge, Box, Flex, HStack, Text } from '@chakra-ui/react';
import { MovimentacaoBolsa, TipoMovimentacao } from '@/types/internacao/bancoSangue';
import { Icon } from '@iconify/react';

interface MovimentacaoItemProps {
  movimentacao: MovimentacaoBolsa;
  isLast?: boolean;
}

export function MovimentacaoItem({ movimentacao, isLast = false }: MovimentacaoItemProps) {
  const getTipoConfig = (tipo: TipoMovimentacao) => {
    switch (tipo) {
      case 'ENTRADA':
        return {
          color: { base: 'green.600', _dark: 'green.400' },
          bg: { base: 'green.50', _dark: 'rgba(20, 83, 45, 0.2)' },
          borderColor: { base: 'green.100', _dark: 'rgba(22, 101, 52, 0.3)' },
          colorPalette: 'green' as const,
          icon: <Icon icon="lucide:droplet" width={16} height={16} />,
          label: 'Entrada no Estoque'
        };
      case 'SAIDA':
        return {
          color: { base: 'blue.600', _dark: 'blue.400' },
          bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' },
          borderColor: { base: 'blue.100', _dark: 'rgba(30, 64, 175, 0.3)' },
          colorPalette: 'blue' as const,
          icon: <Icon icon="lucide:arrow-right" width={16} height={16} />,
          label: 'Saída / Utilização'
        };
      case 'DESCARTE':
        return {
          color: { base: 'red.600', _dark: 'red.400' },
          bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' },
          borderColor: { base: 'red.100', _dark: 'rgba(153, 27, 27, 0.3)' },
          colorPalette: 'red' as const,
          icon: <Icon icon="lucide:x-circle" width={16} height={16} />,
          label: 'Descarte'
        };
      case 'RESERVA':
        return {
          color: { base: 'amber.600', _dark: 'amber.400' },
          bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.2)' },
          borderColor: { base: 'amber.100', _dark: 'rgba(146, 64, 14, 0.3)' },
          colorPalette: 'amber' as const,
          icon: <Icon icon="lucide:bookmark" width={16} height={16} />,
          label: 'Reserva'
        };
      default:
        return {
          color: { base: 'slate.600', _dark: 'slate.400' },
          bg: { base: 'slate.50', _dark: 'slate.800' },
          borderColor: { base: 'slate.200', _dark: 'slate.700' },
          colorPalette: 'slate' as const,
          icon: <Icon icon="lucide:clock" width={16} height={16} />,
          label: tipo
        };
    }
  };

  const config = getTipoConfig(movimentacao.tipo_movimentacao);

  return (
    <Flex position="relative" align="flex-start" gap={4}>
      {/* Linha da Timeline */}
      {!isLast && (
        <Box
          position="absolute"
          left="20px"
          top="40px"
          bottom={0}
          w="2px"
          bg="border.subtle"
          mb={-6}
        />
      )}

      {/* Ícone Redondo */}
      <Flex
        mt={1}
        w={10}
        h={10}
        rounded="full"
        borderWidth="4px"
        borderColor="bg.surface"
        align="center"
        justify="center"
        flexShrink={0}
        zIndex={10}
        shadow="xs"
        bg={config.bg}
        color={config.color}
      >
        {config.icon}
      </Flex>

      {/* Card de Conteúdo */}
      <Box
        flex={1}
        bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
        p={4}
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        transition="all 0.2s"
        _hover={{ borderColor: { base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' } }}
      >
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ sm: 'center' }}
          justify="space-between"
          gap={2}
          mb={2.5}
        >
          <Badge
            colorPalette={config.colorPalette}
            variant="subtle"
            px={2.5}
            py={0.5}
            rounded="full"
            fontSize="xs"
            fontWeight="semibold"
            borderWidth="1px"
            borderColor={config.borderColor}
            alignSelf="flex-start"
          >
            {config.label}
          </Badge>
          <HStack gap={1.5} fontSize="xs" fontWeight="medium" color="fg.muted">
            <Icon icon="lucide:clock" width={14} height={14} />
            <Text>{new Date(movimentacao.data_movimentacao).toLocaleString('pt-BR')}</Text>
          </HStack>
        </Flex>

        {movimentacao.observacao ? (
          <Text
            fontSize="sm"
            color="fg.secondary"
            fontWeight="medium"
            mb={3}
            pl={3}
            borderLeftWidth="2px"
            borderColor="border.subtle"
            fontStyle="italic"
          >
            &ldquo;{movimentacao.observacao}&rdquo;
          </Text>
        ) : (
          <Text fontSize="xs" color="fg.muted" mb={3} fontStyle="italic">
            Sem observações registradas.
          </Text>
        )}

        <Flex
          align="center"
          justify="space-between"
          pt={2.5}
          borderTopWidth="1px"
          borderColor="border.subtle"
        >
          <HStack gap={2}>
            <Flex
              w={6}
              h={6}
              rounded="full"
              bg={{ base: 'rgba(226, 232, 240, 0.7)', _dark: 'slate.800' }}
              align="center"
              justify="center"
              color="fg.muted"
            >
              <Icon icon="lucide:user" width={14} height={14} />
            </Flex>
            <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
              Operador: {movimentacao.usuario?.nome}
            </Text>
          </HStack>
          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
            #{movimentacao.id}
          </Text>
        </Flex>
      </Box>
    </Flex>
  );
}
