'use client';

import { useState, useRef } from 'react';
import { Box, Input } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface BuscadorAutocompleteProps {
  items: any[];
  placeholder: string;
  onSelect: (id: string) => void;
  renderItem: (item: any) => string;
  renderOption?: (item: any) => React.ReactNode;
  selectedId?: string | number | null;
  onClearSelection?: () => void;
}

export function BuscadorAutocomplete({
  items,
  placeholder,
  onSelect,
  renderItem,
  renderOption,
  selectedId,
  onClearSelection,
}: BuscadorAutocompleteProps) {
  const [termoBusca, setTermoBusca] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const selecionado = selectedId != null
    ? items.find((item) => String(item.id) === String(selectedId))
    : undefined;

  // Filtra ignorando maiúsculas/minúsculas e acentos, limita a 50 resultados para não travar a tela
  const filtrados = items
    .filter((item) =>
      renderItem(item)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(termoBusca.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    )
    .slice(0, 50);

  return (
    <Box position="relative" w="full" ref={wrapperRef}>
      <Box position="relative">
        <Box
          position="absolute"
          left={4}
          top="50%"
          transform="translateY(-50%)"
          color="slate.400"
          pointerEvents="none"
          zIndex={1}
          display="inline-flex"
        >
          <Icon icon="lucide:search" width={16} height={16} />
        </Box>
        <Input
          type="text"
          w="full"
          pl={11}
          pr={4}
          py={3}
          h="auto"
          bg={{ base: 'white', _dark: 'slate.900' }}
          borderWidth="1px"
          borderColor={{ base: 'slate.300', _dark: 'slate.700' }}
          rounded="xl"
          fontSize="sm"
          fontWeight="medium"
          color="fg.primary"
          _placeholder={{ color: 'slate.400' }}
          _focusVisible={{
            outline: 'none',
            borderColor: 'blue.500',
            boxShadow: '0 0 0 2px var(--chakra-colors-blue-500)',
          }}
          transition="all 0.15s"
          placeholder={placeholder}
          value={selecionado ? renderItem(selecionado) : termoBusca}
          title={selecionado ? renderItem(selecionado) : undefined}
          onChange={(e) => {
            setTermoBusca(e.target.value);
            if (selecionado) onClearSelection?.();
            setIsOpen(true);
          }}
          onFocus={(e) => {
            if (selecionado) e.currentTarget.select();
            setIsOpen(true);
          }}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
        />
      </Box>

      {isOpen && termoBusca.length > 0 && (
        <Box
          as="ul"
          listStyleType="none"
          m={0}
          p={0}
          position="absolute"
          zIndex={50}
          w="full"
          bg="bg.surface"
          borderWidth="1px"
          borderColor={{ base: 'slate.200', _dark: 'slate.700' }}
          shadow="2xl"
          rounded="2xl"
          mt={2}
          maxH="15rem"
          overflowY="auto"
          className="custom-scrollbar"
        >
          {filtrados.length === 0 ? (
            <Box
              as="li"
              px={6}
              py={5}
              fontSize="0.625rem"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
              color="fg.muted"
              textAlign="center"
              bg={{ base: 'slate.50', _dark: 'rgba(15, 23, 42, 0.5)' }}
            >
              Nenhum resultado encontrado.
            </Box>
          ) : (
            filtrados.map((item) => (
              <Box
                as="li"
                key={item.id}
                px={5}
                py={3.5}
                cursor="pointer"
                fontSize="xs"
                fontWeight="bold"
                color={{ base: 'slate.700', _dark: 'slate.200' }}
                borderBottomWidth="1px"
                borderColor={{ base: 'slate.100', _dark: 'rgba(51, 65, 85, 0.5)' }}
                _last={{ borderBottomWidth: 0 }}
                _hover={{ bg: { base: 'blue.50', _dark: 'rgba(51, 65, 85, 0.5)' } }}
                transition="background-color 0.15s"
                textTransform="uppercase"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(item.id.toString());
                  setTermoBusca('');
                  setIsOpen(false);
                }}
              >
                {renderOption ? renderOption(item) : renderItem(item)}
              </Box>
            ))
          )}
        </Box>
      )}
    </Box>
  );
}
