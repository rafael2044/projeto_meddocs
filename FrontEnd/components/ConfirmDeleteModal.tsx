import { Box, Button, Flex, Heading, HStack, Spinner, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  itemName: string;
  isLoading?: boolean;
  confirmLabel?: string;
  loadingLabel?: string;
}

export function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  itemName,
  isLoading = false,
  confirmLabel = 'Sim, Excluir',
  loadingLabel = 'A excluir...',
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg={{ base: 'white', _dark: '#1e293b' }}
        rounded="xl"
        shadow="xl"
        w="full"
        maxW="sm"
        overflow="hidden"
        p={6}
        textAlign="center"
      >
        <Flex justify="center" mb={4} color="red.500">
          <Icon icon="lucide:alert-triangle" width={48} height={48} />
        </Flex>

        <Heading as="h3" fontSize="xl" fontWeight="bold" color="fg.primary" mb={2}>
          {title}
        </Heading>

        <Text color="fg.secondary" fontSize="sm" mb={6}>
          Tem a certeza de que deseja remover <strong>{itemName}</strong>? Esta ação não pode ser desfeita.
        </Text>

        <Flex direction={{ base: 'column', sm: 'row' }} justify="center" gap={3}>
          <Button
            type="button"
            variant="subtle"
            onClick={onClose}
            disabled={isLoading}
            order={{ base: 2, sm: 1 }}
            rounded="lg"
            px={4}
            bg={{ base: '#f1f5f9', _dark: 'rgba(2, 6, 23, 0.5)' }}
            color="fg.primary"
            _hover={{ bg: { base: '#e2e8f0', _dark: 'rgba(15, 23, 42, 0.6)' } }}
          >
            Voltar
          </Button>

          <Button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            order={{ base: 1, sm: 2 }}
            rounded="lg"
            px={4}
            minW="120px"
            bg="red.600"
            color="white"
            _hover={{ bg: 'red.700' }}
          >
            <HStack gap={2}>
              {isLoading && <Spinner size="xs" color="white" />}
              <Text>{isLoading ? loadingLabel : confirmLabel}</Text>
            </HStack>
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
}
