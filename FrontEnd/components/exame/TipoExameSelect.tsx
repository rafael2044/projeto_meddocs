'use client';

import { useState, useEffect } from 'react';
import { NativeSelect } from '@chakra-ui/react';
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
    <NativeSelect.Root disabled={loading} className={className} w="full">
      <NativeSelect.Field
        value={value}
        onChange={(e) => onChange(e.target.value)}
        pl={hasLeftIcon ? 10 : 3.5}
        pr={8}
        py={2.5}
        h="auto"
        fontSize="sm"
        rounded="xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg={{ base: 'white', _dark: 'slate.800' }}
        color="fg.primary"
        cursor="pointer"
        _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
      >
        <option value="">{loading ? 'Carregando...' : 'Selecione um tipo'}</option>
        {tiposExame.map((tipo) => (
          <option key={tipo.id} value={tipo.id}>
            {tipo.nome}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator color="fg.muted" />
    </NativeSelect.Root>
  );
}
