'use client';

import { useState, useEffect } from 'react';
import { BaseItemFormModal } from './BaseItemFormModal';
import { Icon } from '@iconify/react';
import { Box, Button, Flex, Stack, Textarea, chakra } from '@chakra-ui/react';

interface MonitorizacaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  itemNome: string;
  itemTipo: string;
  initialData?: any;
}

const SUGESTOES_MONITORIZACAO = [
  'De 6/6h',
  'De 4/4h',
  'De 2/2h',
  'Contínua',
  '1x por plantão',
  'Comunicar alterações',
];

export function MonitorizacaoFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  itemTipo,
  initialData,
}: MonitorizacaoFormModalProps) {
  const [orientacao, setOrientacao] = useState('');

  useEffect(() => {
    if (isOpen && initialData) {
      const d = initialData.detalhes_json || {};
      setOrientacao(d.orientacao_original || initialData.observacoes || '');
    } else if (isOpen) {
      setOrientacao('');
    }
  }, [isOpen, initialData]);

  const handleConfirmar = (e: React.FormEvent) => {
    e.preventDefault();
    const result = {
      item_nome: itemNome,
      item_tipo: itemTipo,
      detalhes_json: {
        orientacao_original: orientacao,
      },
    };
    onConfirm(result);
    onClose();
  };

  const inserirSugestao = (texto: string) => {
    setOrientacao((prev) => {
      if (!prev.trim()) return texto;
      return `${prev.trim()} • ${texto}`;
    });
  };

  return (
    <BaseItemFormModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirmar}
      title="Detalhes da Monitorização"
      icon={
        <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
          <Icon icon="lucide:activity" width={18} height={18} />
        </Box>
      }
      itemNome={itemNome}
      itemTipo={itemTipo}
    >
      <Box
        rounded="sm"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        p={4}
      >
        <Stack gap={3}>
          <Flex align="center" justify="space-between" gap={2} flexWrap="wrap">
            <chakra.label
              htmlFor="monitorizacao-orientacao"
              display="flex"
              alignItems="center"
              gap={2}
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color="fg.muted"
            >
              <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex" flexShrink={0}>
                <Icon icon="lucide:activity" width={14} height={14} />
              </Box>
              01 / Parâmetros e Orientações de Monitorização
            </chakra.label>
            <Flex align="center" gap={1} flexWrap="wrap">
              {SUGESTOES_MONITORIZACAO.map((sug) => (
                <Button
                  key={sug}
                  type="button"
                  size="2xs"
                  variant="outline"
                  onClick={() => inserirSugestao(sug)}
                  px={2}
                  h="24px"
                  rounded="sm"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  bg="bg.surface"
                  color="fg.secondary"
                  borderColor="border.subtle"
                  cursor="pointer"
                  _hover={{ borderColor: 'brand.500', color: { base: 'brand.700', _dark: 'brand.300' }, bg: { base: 'brand.50', _dark: 'brand.950/40' } }}
                >
                  + {sug}
                </Button>
              ))}
            </Flex>
          </Flex>

          <Textarea
            id="monitorizacao-orientacao"
            rows={4}
            placeholder="Informe a periodicidade, metas de parâmetros vitais ou critérios de alerta para a equipe..."
            value={orientacao}
            onChange={(e) => setOrientacao(e.target.value)}
            px={3.5}
            py={2.5}
            bg="bg.surface"
            borderColor="border.subtle"
            rounded="sm"
            fontSize="13px"
            color="fg.primary"
            resize="none"
            _focus={{ borderColor: 'brand.600', outline: 'none' }}
          />
        </Stack>
      </Box>
    </BaseItemFormModal>
  );
}
