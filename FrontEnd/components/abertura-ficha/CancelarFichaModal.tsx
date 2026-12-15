'use client';

import { FormEvent, useState } from 'react';
import { Badge, Box, Button, Dialog, Flex, Heading, IconButton, Input, Portal, Stack, Text, chakra } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { atendimentoService } from '@/services/atendimentoService';
import { fichaExameService } from '@/services/fichaExameService';
import { Atendimento, StatusAtendimento } from '@/types/assistencial/atendimento';
import { FichaExame } from '@/types/assistencial/fichaExame';
import { ErrorResponse } from '@/types/core/error';

type TipoFicha = 'ATENDIMENTO' | 'EXAME';
const encerrados: string[] = [StatusAtendimento.ATENDIMENTO_FINALIZADO, StatusAtendimento.FATURAMENTO_PENDENTE, StatusAtendimento.FATURAMENTO_FINALIZADO, 'FINALIZADA', 'CANCELADA'];

export function CancelarFichaModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { hasPermission } = useAuth();
  const [tipo, setTipo] = useState<TipoFicha>(hasPermission('atendimento:criar') ? 'ATENDIMENTO' : 'EXAME');
  const [numero, setNumero] = useState('');
  const [ficha, setFicha] = useState<Atendimento | FichaExame | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState('');
  const podeCancelar = ficha && !encerrados.includes(ficha.status);
  const ocupado = buscando || salvando;

  function limparResultado() {
    setFicha(null);
    setConfirmando(false);
    setErro('');
  }

  async function pesquisar(event: FormEvent) {
    event.preventDefault();
    limparResultado();
    if (!/^\d+$/.test(numero) || !Number.isSafeInteger(Number(numero)) || Number(numero) <= 0) {
      setErro('Informe um número de ficha válido.');
      return;
    }
    setBuscando(true);
    try {
      const resposta = tipo === 'ATENDIMENTO'
        ? await atendimentoService.listar(0, 1, undefined, undefined, undefined, undefined, undefined, Number(numero))
        : await fichaExameService.listar(0, 1, undefined, undefined, undefined, undefined, Number(numero));
      setFicha(resposta.dados[0] ?? null);
      if (!resposta.dados.length) setErro('Nenhuma ficha encontrada para este número e tipo.');
    } catch (error) {
      setErro((error as AxiosError<ErrorResponse>).response?.data?.detail || 'Não foi possível pesquisar a ficha.');
    } finally {
      setBuscando(false);
    }
  }

  async function cancelar() {
    if (!ficha || !podeCancelar || salvando) return;
    setSalvando(true);
    setErro('');
    try {
      if (tipo === 'ATENDIMENTO') await atendimentoService.cancelar(ficha.id);
      else await fichaExameService.cancelar(ficha.id);
      toast.success('Ficha cancelada com sucesso.');
      onSuccess();
      onClose();
    } catch (error) {
      setErro((error as AxiosError<ErrorResponse>).response?.data?.detail || 'Não foi possível cancelar a ficha.');
      setConfirmando(false);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={({ open }) => { if (!open && !ocupado) onClose(); }} closeOnInteractOutside={false} closeOnEscape={!ocupado}>
      <Portal>
        <Dialog.Backdrop bg="blackAlpha.600" backdropFilter="blur(2px)" zIndex={1500} />
        <Dialog.Positioner zIndex={1500} p={4} display="flex" alignItems="center" justifyContent="center">
          <Dialog.Content maxW="xl" maxH="90vh" display="flex" flexDirection="column" overflow="hidden" bg="bg.surface" color="fg.primary" borderWidth="1px" borderColor="border.subtle" borderTopWidth="2.5px" borderTopColor={{ base: 'rose.600', _dark: 'rose.400' }} rounded="md" shadow="xl" style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
            <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" align="flex-start" flexShrink={0}>
              <Box>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.18em" color={{ base: 'rose.600', _dark: 'rose.400' }}>RECEPÇÃO • CANCELAMENTO</Text>
                <Dialog.Title asChild><Heading fontSize="xl" fontWeight="700" letterSpacing="-0.02em" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Cancelar Ficha</Heading></Dialog.Title>
                <Dialog.Description fontSize="xs" color="fg.muted" mt={1}>Localize a ficha de atendimento ou exame pelo número.</Dialog.Description>
              </Box>
              <IconButton aria-label="Fechar modal" variant="ghost" h="30px" minW="30px" rounded="sm" disabled={ocupado} onClick={onClose}><Icon icon="lucide:x" width={16} height={16} /></IconButton>
            </Flex>
            <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
              <Stack gap={4}>
                <Flex gap={2} role="group" aria-label="Tipo de ficha">
                  {(['ATENDIMENTO', 'EXAME'] as const).filter((item) => hasPermission(item === 'ATENDIMENTO' ? 'atendimento:criar' : 'ficha_exame:criar')).map((item) => (
                    <Button key={item} size="sm" rounded="sm" variant="outline" fontFamily="mono" fontSize="11px" aria-pressed={tipo === item} bg={tipo === item ? 'bg.subtle' : 'bg.surface'} borderColor={tipo === item ? 'border.strong' : 'border.subtle'} disabled={ocupado} onClick={() => { setTipo(item); limparResultado(); }}>{item === 'ATENDIMENTO' ? '01 / ATENDIMENTO' : '02 / EXAME'}</Button>
                  ))}
                </Flex>
                <chakra.form onSubmit={pesquisar}>
                  <chakra.label htmlFor="cancelar-numero-ficha" display="block" mb={1.5} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" color="fg.muted">NÚMERO DA FICHA <Text as="span" color={{ base: 'rose.600', _dark: 'rose.400' }}>*</Text></chakra.label>
                  <Flex gap={2}>
                    <Input id="cancelar-numero-ficha" inputMode="numeric" value={numero} onChange={(event) => { setNumero(event.target.value); limparResultado(); }} aria-required="true" placeholder="Informe o número" disabled={ocupado} h="38px" rounded="sm" bg="bg.surface" borderColor="border.subtle" fontFamily="mono" fontVariantNumeric="tabular-nums" _focus={{ borderColor: 'border.strong' }} />
                    <Button type="submit" h="38px" rounded="sm" variant="outline" loading={buscando} disabled={ocupado}><Icon icon="lucide:search" width={16} height={16} />Pesquisar</Button>
                  </Flex>
                </chakra.form>
                {erro && <Box role="alert" p={3} rounded="sm" borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.600', _dark: 'rose.400' }} color={{ base: 'rose.600', _dark: 'rose.400' }} fontSize="sm">{erro}</Box>}
                {ficha && (
                  <Box p={4} bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm">
                    <Flex justify="space-between" gap={2} flexWrap="wrap" mb={2}><Text fontFamily="mono" fontSize="xs" fontVariantNumeric="tabular-nums" fontWeight="700">FICHA {ficha.num_ficha}</Text><Badge rounded="sm" fontFamily="mono" fontSize="10px">{ficha.status.replaceAll('_', ' ')}</Badge></Flex>
                    <Text fontWeight="600">{ficha.paciente?.nome}</Text>
                    <Text fontSize="xs" color="fg.secondary" mt={1}>{ficha.profissional?.nome} • {ficha.especialidade?.nome}</Text>
                    <Text fontSize="xs" color="fg.muted" fontFamily="mono" fontVariantNumeric="tabular-nums" mt={1}>{new Date(ficha.criado_em).toLocaleString('pt-BR')}</Text>
                    {!podeCancelar && <Text fontSize="sm" mt={3} color={{ base: 'rose.600', _dark: 'rose.400' }}>Esta ficha já foi cancelada, finalizada ou encaminhada ao faturamento e não pode ser cancelada.</Text>}
                  </Box>
                )}
                {confirmando && podeCancelar && <Box role="alert" p={3} rounded="sm" bg="bg.subtle" borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.600', _dark: 'rose.400' }} fontSize="sm">Confirma o cancelamento da ficha de {ficha?.paciente?.nome}? Ela sairá das filas e continuará disponível no histórico. O cancelamento não pode ser desfeito por esta tela.</Box>}
              </Stack>
            </Box>
            <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end" gap={2} flexShrink={0}>
              <Button h="36px" rounded="sm" variant="outline" disabled={ocupado} onClick={() => confirmando ? setConfirmando(false) : onClose()}>{confirmando ? 'Voltar' : 'Fechar'}</Button>
              <Button h="36px" rounded="sm" disabled={!podeCancelar || ocupado} loading={salvando} bg={{ base: 'rose.600', _dark: 'rose.500' }} color="white" _hover={{ bg: { base: 'rose.700', _dark: 'rose.400' } }} onClick={() => confirmando ? cancelar() : setConfirmando(true)}><Icon icon="lucide:circle-x" width={16} height={16} />{confirmando ? 'Confirmar cancelamento' : 'Cancelar esta ficha'}</Button>
            </Flex>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
