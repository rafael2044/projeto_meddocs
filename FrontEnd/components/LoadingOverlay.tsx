'use client';

import Image from 'next/image';
import logoImg from '@/public/logo.png';
import { Box, Flex, Heading, Spinner, Stack, Text } from '@chakra-ui/react';

export function LoadingOverlay({ message = 'Carregando sistema...' }: { message?: string }) {
  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={100}
      direction="column"
      align="center"
      justify="center"
      bg={{ base: '#f8fafc', _dark: '#020617' }}
      transition="all 0.5s"
    >
      <Flex position="relative" mb={8} align="center" justify="center">
        <Spinner
          position="absolute"
          w="108px"
          h="108px"
          borderWidth="2px"
          color="blue.600"
          css={{ '--spinner-track-color': 'transparent' }}
        />
        <Box
          bg={{ base: 'white', _dark: '#0f172a' }}
          p={4}
          rounded="2xl"
          shadow="xl"
          position="relative"
          zIndex={10}
        >
          <Image src={logoImg} alt="Logo" width={60} height={60} priority />
        </Box>
      </Flex>

      <Stack gap={2} textAlign="center">
        <Heading as="h2" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="tight">
          <Box as="span" color="blue.600">
            MedDocs
          </Box>
        </Heading>
        <Text color="fg.muted" fontWeight="medium">
          {message}
        </Text>
      </Stack>
    </Flex>
  );
}
