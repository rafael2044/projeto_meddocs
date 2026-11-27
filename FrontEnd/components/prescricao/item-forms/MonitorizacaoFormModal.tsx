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
        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
          <Icon icon="lucide:activity" width={20} height={20} />
        </Box>
      }
      itemNome={itemNome}
      itemTipo={itemTipo}
    >
      <Box
        rounded="2xl"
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
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
            >
              <Box color="sky.500" display="inline-flex" flexShrink={0}>
                <Icon icon="lucide:activity" width={16} height={16} />
              </Box>
              Parâmetros e Orientações de Monitorização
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
                  py={0.5}
                  rounded="md"
                  fontSize="11px"
                  fontWeight="semibold"
                  bg="bg.surface"
                  color="fg.secondary"
                  borderColor="border.subtle"
                  _hover={{ borderColor: 'sky.400', color: 'sky.600' }}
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
            rounded="xl"
            fontSize="sm"
            color="fg.primary"
            resize="none"
          />
        </Stack>
      </Box>
    </BaseItemFormModal>
  );
}
