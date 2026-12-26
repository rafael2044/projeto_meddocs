'use client';

import { useEffect, useId, useState } from 'react';
import { Box, Text, Textarea, chakra } from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { InfoModal } from '@/components/InfoModal';
import { internacaoService } from '@/services/internacaoService';
import { getApiErrorMessage } from '@/utils/apiError';

interface Props {
  registro: { id: number; paciente?: { nome: string } | null } | null;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
}

export function CancelarAltaMedicaModal(props: Props) {
  return <Can permissions={['alta_medica:pagina', 'alta_medica:excluir']} matchAll><Conteudo {...props} /></Can>;
}

function Conteudo({ registro, onClose, onSuccess }: Props) {
  const campoId = useId();
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { setMotivo(''); setErro(''); }, [registro?.id]);

  async function confirmar() {
    if (!registro || salvando) return;
    if (!motivo.trim()) { setErro('Informe o motivo do cancelamento da alta médica.'); return; }
    setSalvando(true);
    setErro('');
    try {
      await internacaoService.cancelarAltaMedica(registro.id, motivo.trim());
      toast.success('Alta médica cancelada. O registro original permanece no histórico.');
      await onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível cancelar a alta médica.'));
    } finally { setSalvando(false); }
  }

  return <InfoModal isOpen={!!registro} onClose={() => { if (!salvando) onClose(); }} title="Cancelar alta médica" onConfirm={confirmar} confirmText="Cancelar alta médica" cancelText="Voltar" confirmButtonColor="rose" isLoading={salvando}>
    <Text fontWeight="semibold">{registro?.paciente?.nome}</Text>
    <Text fontSize="xs">A internação continuará ativa e o leito permanecerá ocupado. Uma nova alta médica poderá ser registrada após o cancelamento.</Text>
    <Text fontSize="xs" color="fg.muted">Se a alta hospitalar já foi concluída, cancele-a primeiro. A alta original, os dados clínicos e o motivo serão preservados no histórico.</Text>
    <Box>
      <chakra.label htmlFor={campoId} display="block" mb={2} fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" color="fg.muted">Motivo do cancelamento *</chakra.label>
      <Textarea id={campoId} value={motivo} onChange={(event) => setMotivo(event.target.value)} maxLength={2000} aria-required="true" aria-invalid={!!erro} disabled={salvando} rows={3} rounded="sm" bg="bg.surface" borderColor="border.subtle" />
    </Box>
    {erro && <Text role="alert" fontSize="xs" color={{ base: 'rose.600', _dark: 'rose.400' }}>{erro}</Text>}
  </InfoModal>;
}
