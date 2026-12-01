'use client';

import {
  Box,
  ButtonGroup,
  Flex,
  IconButton,
  Pagination as ChakraPagination,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface PaginationProps {
  paginaAtual: number;
  totalPaginas: number;
  totalRegistros: number;
  onPageChange: (novaPagina: number) => void;
}

export function Pagination({
  paginaAtual,
  totalPaginas,
  totalRegistros,
  onPageChange,
}: PaginationProps) {
  if (totalRegistros === 0) return null;

  const totalSeguro = Math.max(1, totalPaginas);
  const paginaSegura = Math.min(Math.max(1, paginaAtual), totalSeguro);

  return (
    <Flex
      direction={{ base: 'column', sm: 'row' }}
      align="center"
      justify="space-between"
      gap={4}
    >
      {/* INFORMAÇÃO DE REGISTROS */}
      <Text
        fontSize="0.625rem"
        fontWeight="black"
        color="fg.muted"
        textTransform="uppercase"
        letterSpacing="widest"
      >
        Total de{' '}
        <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }} fontSize="sm" mx={1}>
          {totalRegistros}
        </Box>{' '}
        registro(s)
      </Text>

      {/* CONTROLES DE NAVEGAÇÃO (Chakra UI v3 Pagination) */}
      <ChakraPagination.Root
        count={totalSeguro}
        pageSize={1}
        page={paginaSegura}
        siblingCount={1}
        onPageChange={(details) => onPageChange(details.page)}
      >
        <ButtonGroup variant="outline" size="sm" gap={1.5} colorPalette="brand">
          <ChakraPagination.PrevTrigger asChild>
            <IconButton
              type="button"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              title="Página Anterior"
              aria-label="Página Anterior"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Icon icon="lucide:chevron-left" width={16} height={16} />
            </IconButton>
          </ChakraPagination.PrevTrigger>

          <ChakraPagination.Items
            render={(page) => (
              <IconButton
                type="button"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                fontWeight="semibold"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                variant={{ base: 'outline', _selected: 'solid' }}
                _selected={{
                  bg: 'brand.600',
                  borderColor: 'brand.600',
                  color: 'white',
                  _hover: { bg: 'brand.700' },
                }}
              >
                {page.value}
              </IconButton>
            )}
          />

          <ChakraPagination.NextTrigger asChild>
            <IconButton
              type="button"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              title="Próxima Página"
              aria-label="Próxima Página"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Icon icon="lucide:chevron-right" width={16} height={16} />
            </IconButton>
          </ChakraPagination.NextTrigger>
        </ButtonGroup>
      </ChakraPagination.Root>
    </Flex>
  );
}
