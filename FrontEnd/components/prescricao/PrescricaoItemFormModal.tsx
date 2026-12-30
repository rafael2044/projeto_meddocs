'use client';

import type { ModalidadeInalacao } from '@/types/internacao/inalador';
import { ItemTipo } from '@/types/internacao/prescricao';
import { ExameFormModal } from './item-forms/ExameFormModal';
import { MedicacaoFormModal } from './item-forms/MedicacaoFormModal';
import { SoroFormModal } from './item-forms/SoroFormModal';
import { InalacaoFormModal } from './item-forms/InalacaoFormModal';
import { DietaFormModal } from './item-forms/DietaFormModal';
import { DietaEnteralFormModal } from './item-forms/DietaEnteralFormModal';
import { ProcedimentoFormModal } from './item-forms/ProcedimentoFormModal';
import { MonitorizacaoFormModal } from './item-forms/MonitorizacaoFormModal';
import { HemoterapiaFormModal } from './item-forms/HemoterapiaFormModal';

interface PrescricaoItemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (detalhes: any) => void;
  modalidadeInalacao?: ModalidadeInalacao;
  itemNome: string;
  itemTipo: string;
  dosagens?: any[];
  tipoDietaId?: number;
  produtoMedicacaoId?: number;
  viasAdministracao?: any[];
  initialData?: any;
  is_antimicrobiano?: boolean;
  is_psicotropico?: boolean;
}

export function PrescricaoItemFormModal(props: PrescricaoItemFormModalProps) {
  const { itemTipo } = props;

  switch (itemTipo) {
    case ItemTipo.EXAME:
      return <ExameFormModal {...props} />;
    case ItemTipo.MEDICACAO:
      return <MedicacaoFormModal {...props} />;
    case ItemTipo.SORO:
      return <SoroFormModal {...props} />;
    case ItemTipo.INALACAO:
      return <InalacaoFormModal {...props} />;
    case ItemTipo.DIETA:
      return <DietaFormModal key={props.tipoDietaId} {...props} />;
    case ItemTipo.DIETA_ENTERAL:
      return <DietaEnteralFormModal {...props} />;
    case ItemTipo.PROCEDIMENTO:
      return <ProcedimentoFormModal {...props} />;
    case ItemTipo.MONITORIZACAO:
      return <MonitorizacaoFormModal {...props} />;
    case ItemTipo.HEMOTERAPIA:
      return <HemoterapiaFormModal {...props} />;
    default:
      return null;
  }
}
