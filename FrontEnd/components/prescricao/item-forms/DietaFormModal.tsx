'use client';

import { useState } from 'react';
import { Icon } from '@iconify/react';
import { Box, Stack, Text, Textarea, chakra } from '@chakra-ui/react';
import { ItemTipo } from '@/types/internacao/prescricao';
import { BaseItemFormModal } from './BaseItemFormModal';

interface DietaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: {
    item_nome: string;
    item_tipo: ItemTipo.DIETA;
    detalhes_json: { tipo_dieta_id: number; orientacao_original: string };
  }) => void;
  itemNome: string;
  tipoDietaId?: number;
  initialData?: { detalhes_json?: { orientacao_original?: string } };
}

export function DietaFormModal({
  isOpen,
  onClose,
  onConfirm,
  itemNome,
  tipoDietaId,
  initialData,
}: DietaFormModalProps) {
  const [observacao, setObservacao] = useState(
    initialData?.detalhes_json?.orientacao_original ?? ''
  );

  return (
    <BaseItemFormModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={(event) => {
        event.preventDefault();
        if (!tipoDietaId) return;
        onConfirm({
          item_nome: itemNome,
          item_tipo: ItemTipo.DIETA,
          detalhes_json: { tipo_dieta_id: tipoDietaId, orientacao_original: observacao.trim() },
        });
      }}
      title="Indicação de Dieta"
      icon={<Icon icon="lucide:utensils" width={18} height={18} />}
      itemNome={itemNome}
      itemTipo="Dieta"
    >
      <Box
        p={4}
        rounded="sm"
        bg="bg.subtle"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        <chakra.label display="block">
          <Stack gap={2}>
            <Text
              as="span"
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color="fg.muted"
            >
              01 / Observação e Restrições Alimentares
            </Text>
            <Textarea
              rows={4}
              maxLength={2000}
              autoFocus
              value={observacao}
              onChange={(event) => setObservacao(event.target.value)}
              placeholder="Informe consistência, restrições (ex: hipossódica, para diabéticos) ou horários específicos..."
              rounded="sm"
              borderColor="border.subtle"
              bg="bg.surface"
              px={3.5}
              py={2.5}
              fontSize="13px"
              color="fg.primary"
              resize="none"
              _focus={{ borderColor: 'brand.600', outline: 'none' }}
            />
          </Stack>
        </chakra.label>
      </Box>
    </BaseItemFormModal>
  );
}
