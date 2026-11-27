import { ReactNode } from 'react';
import { Box, Flex, Heading, HStack, Skeleton as ChakraSkeleton, Stack, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

export function Skeleton({ className, ...props }: any) {
  return <ChakraSkeleton rounded="md" className={className} {...props} />;
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <Stack w="full" gap={4} p={4}>
      <HStack gap={4}>
        {Array.from({ length: cols }).map((_, i) => (
          <ChakraSkeleton key={i} h={6} flex="1" rounded="md" />
        ))}
      </HStack>
      {Array.from({ length: rows }).map((_, i) => (
        <HStack key={i} gap={4} pt={2}>
          {Array.from({ length: cols }).map((_, j) => (
            <ChakraSkeleton key={j} h={10} flex="1" rounded="md" />
          ))}
        </HStack>
      ))}
    </Stack>
  );
}

export function CardSkeleton() {
  return (
    <Box
      bg={{ base: 'white', _dark: '#1e293b' }}
      p={6}
      rounded="xl"
      borderWidth="1px"
      borderColor="border.subtle"
      shadow="xs"
    >
      <HStack gap={4}>
        <ChakraSkeleton h={12} w={12} rounded="lg" />
        <Stack gap={2}>
          <ChakraSkeleton h={4} w={24} rounded="md" />
          <ChakraSkeleton h={6} w={16} rounded="md" />
        </Stack>
      </HStack>
    </Box>
  );
}

export function EmptyState({
  title = 'Nenhum registro encontrado',
  description = 'Tente ajustar seus filtros ou termos de busca.',
  icon = <Icon icon="lucide:search-x" width={28} height={28} />,
}: {
  title?: string;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      py={20}
      px={4}
      textAlign="center"
      minH="400px"
    >
      <Flex
        w={16}
        h={16}
        bg={{ base: '#f1f5f9', _dark: '#1e293b' }}
        rounded="full"
        align="center"
        justify="center"
        mb={4}
        color={{ base: '#94a3b8', _dark: '#475569' }}
      >
        {icon}
      </Flex>
      <Heading as="h3" fontSize="lg" fontWeight="bold" color="fg.primary">
        {title}
      </Heading>
      <Text color="fg.muted" mt={1} maxW="xs" mx="auto" fontSize="sm">
        {description}
      </Text>
    </Flex>
  );
}
