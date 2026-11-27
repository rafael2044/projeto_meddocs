import { Box, Flex } from '@chakra-ui/react';

export function IndicadoresMedicamento({ antimicrobiano, psicotropico }: {
  antimicrobiano?: boolean;
  psicotropico?: boolean;
}) {
  if (!antimicrobiano && !psicotropico) return null;

  return (
    <Flex as="span" display="inline-flex" wrap="wrap" gap={1.5}>
      {antimicrobiano && (
        <Box
          as="span"
          rounded="md"
          bg={{ base: '#fef3c7', _dark: 'rgba(120, 53, 15, 0.4)' }}
          px={2}
          py={0.5}
          fontSize="xs"
          fontWeight="semibold"
          color={{ base: '#78350f', _dark: '#fde68a' }}
        >
          Antimicrobiano
        </Box>
      )}
      {psicotropico && (
        <Box
          as="span"
          rounded="md"
          bg={{ base: '#ede9fe', _dark: 'rgba(76, 29, 149, 0.4)' }}
          px={2}
          py={0.5}
          fontSize="xs"
          fontWeight="semibold"
          color={{ base: '#4c1d95', _dark: '#ddd6fe' }}
        >
          Psicotrópico
        </Box>
      )}
    </Flex>
  );
}
