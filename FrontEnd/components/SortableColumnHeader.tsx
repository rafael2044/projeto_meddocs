'use client';

import { useCallback, useState } from 'react';
import { Box, Table, chakra } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

export function useTableSort(initialOrdering?: string, onSortChange?: () => void) {
  const [ordering, setOrdering] = useState<string | undefined>(initialOrdering);

  const toggleSort = useCallback(
    (field: string) => {
      setOrdering((current) => {
        if (current === field) return `-${field}`;
        if (current === `-${field}`) return undefined;
        return field;
      });
      onSortChange?.();
    },
    [onSortChange],
  );

  return { ordering, setOrdering, toggleSort };
}

function getNestedValue(obj: unknown, path: string): unknown {
  if (!obj || typeof obj !== 'object') return undefined;
  return path.split(/__|\./).reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

/**
 * Ordenação client-side compatível com o formato DRF (`campo` / `-campo` e caminhos `relacao__campo`).
 * Útil para tabelas que carregam listas agregadas ou sem suporte a OrderingFilter no endpoint.
 */
export function sortClientRows<T>(rows: T[], ordering?: string): T[] {
  if (!ordering || rows.length <= 1) return rows;
  const desc = ordering.startsWith('-');
  const field = desc ? ordering.slice(1) : ordering;
  const dir = desc ? -1 : 1;

  return [...rows].sort((a, b) => {
    const va = getNestedValue(a, field);
    const vb = getNestedValue(b, field);

    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;

    if (typeof va === 'boolean' && typeof vb === 'boolean') {
      return (Number(va) - Number(vb)) * dir;
    }
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }

    const sa = String(va).trim();
    const sb = String(vb).trim();
    const na = Number(sa);
    const nb = Number(sb);
    if (sa !== '' && sb !== '' && !Number.isNaN(na) && !Number.isNaN(nb)) {
      return (na - nb) * dir;
    }
    return sa.localeCompare(sb, 'pt-BR', { numeric: true, sensitivity: 'base' }) * dir;
  });
}

interface SortableColumnHeaderProps {
  label: string;
  field: string;
  ordering?: string;
  onSort: (field: string) => void;
  align?: 'left' | 'center' | 'right';
}

export function SortableColumnHeader({
  label,
  field,
  ordering,
  onSort,
  align = 'left',
}: SortableColumnHeaderProps) {
  const isAsc = ordering === field;
  const isDesc = ordering === `-${field}`;
  const isActive = isAsc || isDesc;

  const justifyContent =
    align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start';

  const iconName = isAsc
    ? 'lucide:arrow-up'
    : isDesc
      ? 'lucide:arrow-down'
      : 'lucide:arrow-up-down';

  const nextHint = isAsc
    ? `Ordenar ${label} em ordem decrescente`
    : isDesc
      ? `Remover ordenação por ${label}`
      : `Ordenar ${label} em ordem crescente`;

  return (
    <Table.ColumnHeader
      px={4}
      py={3}
      fontSize="xs"
      fontWeight="semibold"
      color={isActive ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
      textAlign={align}
      aria-sort={isAsc ? 'ascending' : isDesc ? 'descending' : 'none'}
    >
      <chakra.button
        type="button"
        onClick={() => onSort(field)}
        title={nextHint}
        display="inline-flex"
        alignItems="center"
        justifyContent={justifyContent}
        gap={1.5}
        w={align === 'left' ? 'auto' : 'full'}
        cursor="pointer"
        bg="transparent"
        border="none"
        p={0}
        fontSize="inherit"
        fontWeight="inherit"
        color="inherit"
        transition="color 0.15s ease"
        _hover={{ color: isActive ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.primary' }}
      >
        <span>{label}</span>
        <Box
          as="span"
          display="inline-flex"
          opacity={isActive ? 1 : 0.45}
          transition="opacity 0.15s ease"
        >
          <Icon icon={iconName} width={13} height={13} />
        </Box>
      </chakra.button>
    </Table.ColumnHeader>
  );
}
