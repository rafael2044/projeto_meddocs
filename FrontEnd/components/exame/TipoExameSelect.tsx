'use client';

import { Select, Portal, createListCollection } from '@chakra-ui/react';

import { useState, useEffect } from 'react';
import { tipoExameService } from '@/services/tipoExameService';
import { TipoExame } from '@/types/assistencial/fichaExame';

interface TipoExameSelectProps {
  onChange: (id: string) => void;
  value: string;
  className?: string;
  hasLeftIcon?: boolean;
}

export function TipoExameSelect({ onChange, value, className, hasLeftIcon = false }: TipoExameSelectProps) {
  const [tiposExame, setTiposExame] = useState<TipoExame[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregarTiposExame() {
      try {
        setLoading(true);
        const resposta = await tipoExameService.listar(0, 100, true);
        setTiposExame(resposta.dados);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    carregarTiposExame();
  }, []);

  return (
    (() => {
      const _col1 = createListCollection({ items: [{ value: '', label: String(loading ? 'Carregando...' : 'Selecione um tipo') }, ...tiposExame.map((tipo) => ({ value: String(tipo.id), label: String(tipo.nome) }))] });
      return (
        <Select.Root collection={_col1} value={[String((value) ?? '')]} onValueChange={(details) => onChange((details.value[0] ?? ''))} disabled={loading} className={className} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
          <Select.HiddenSelect />
          <Select.Control>
            <Select.Trigger pl={hasLeftIcon ? 10 : 3.5} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg={{ base: 'white', _dark: 'slate.800' }} color="fg.primary" cursor="pointer" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
              <Select.ValueText placeholder={String(loading ? 'Carregando...' : 'Selecione um tipo')} truncate />
            </Select.Trigger>
            <Select.IndicatorGroup>
              <Select.Indicator color="fg.muted" />
            </Select.IndicatorGroup>
          </Select.Control>
          <Portal>
            <Select.Positioner zIndex={2000}>
              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                {_col1.items.map((item) => (
                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                    <Select.ItemText>{item.label}</Select.ItemText>
                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Positioner>
          </Portal>
        </Select.Root>
      );
    })()
  );
}
