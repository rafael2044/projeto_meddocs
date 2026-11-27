import { Box, Flex, HStack, IconButton, Text } from '@chakra-ui/react';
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

  const navBtnStyles = {
    variant: 'outline' as const,
    size: 'sm' as const,
    rounded: 'xl',
    borderColor: 'border.subtle',
    bg: { base: 'white', _dark: '#0f172a' },
    color: { base: '#475569', _dark: '#94a3b8' },
    _hover: { bg: { base: '#f8fafc', _dark: '#1e293b' } },
    _disabled: { opacity: 0.3, cursor: 'not-allowed' },
    shadow: 'xs',
  };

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
        <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} fontSize="sm" mx={1}>
          {totalRegistros}
        </Box>{' '}
        registro(s)
      </Text>

      {/* CONTROLES DE NAVEGAÇÃO */}
      <HStack gap={3}>
        <IconButton
          type="button"
          onClick={() => onPageChange(1)}
          disabled={paginaAtual <= 1}
          title="Primeira página"
          aria-label="Ir para a primeira página"
          {...navBtnStyles}
        >
          <Icon icon="lucide:chevron-first" width={16} height={16} />
        </IconButton>

        <IconButton
          type="button"
          onClick={() => onPageChange(paginaAtual - 1)}
          disabled={paginaAtual === 1}
          title="Página Anterior"
          aria-label="Página Anterior"
          {...navBtnStyles}
        >
          <Icon icon="lucide:chevron-left" width={16} height={16} />
        </IconButton>

        <Flex
          align="center"
          px={4}
          py={2}
          bg={{ base: '#f1f5f9', _dark: 'rgba(15, 23, 42, 0.5)' }}
          rounded="xl"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          <Text
            fontSize="0.625rem"
            fontWeight="black"
            color="fg.muted"
            textTransform="uppercase"
            letterSpacing="widest"
          >
            Página{' '}
            <Box as="span" color="fg.primary" mx={1}>
              {paginaAtual}
            </Box>
            <Box as="span" opacity={0.4} mx={1}>
              /
            </Box>
            {totalPaginas}
          </Text>
        </Flex>

        <IconButton
          type="button"
          onClick={() => onPageChange(paginaAtual + 1)}
          disabled={paginaAtual >= totalPaginas}
          title="Próxima Página"
          aria-label="Próxima Página"
          {...navBtnStyles}
        >
          <Icon icon="lucide:chevron-right" width={16} height={16} />
        </IconButton>

        <IconButton
          type="button"
          onClick={() => onPageChange(totalPaginas)}
          disabled={paginaAtual >= totalPaginas}
          title="Última página"
          aria-label="Ir para a última página"
          {...navBtnStyles}
        >
          <Icon icon="lucide:chevron-last" width={16} height={16} />
        </IconButton>
      </HStack>
    </Flex>
  );
}
