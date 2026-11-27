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
      icon={<Icon icon="lucide:utensils" width={20} height={20} />}
      itemNome={itemNome}
      itemTipo="Dieta"
    >
      <Box
        p={5}
        rounded="2xl"
        bg="bg.subtle"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        <chakra.label display="block">
          <Stack gap={1.5}>
            <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
              Observação / Restrições Alimentares
            </Text>
            <Textarea
              rows={4}
              maxLength={2000}
              autoFocus
              value={observacao}
              onChange={(event) => setObservacao(event.target.value)}
              placeholder="Informe consistência, restrições (ex: hipossódica, para diabéticos) ou horários específicos..."
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              px={3.5}
              py={2.5}
              fontSize="sm"
              color="fg.primary"
              resize="none"
            />
          </Stack>
        </chakra.label>
      </Box>
    </BaseItemFormModal>
  );
}
