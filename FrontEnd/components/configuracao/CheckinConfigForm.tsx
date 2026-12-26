'use client';

import { useEffect, useState } from 'react';
import { Badge, Box, Button, Flex, Heading, Spinner, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { configuracaoService } from '@/services/configuracaoService';
import { getApiErrorMessage } from '@/utils/apiError';

export function CheckinConfigForm() {
  const [obrigatorio, setObrigatorio] = useState<boolean>();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [revisao, setRevisao] = useState(0);
  useEffect(() => {
    let ativo = true;
    setErro('');
    configuracaoService.obterPorChave('checkin_obrigatorio')
      .then((config) => { if (ativo) setObrigatorio(config.valor !== 'false'); })
      .catch((error) => { if (ativo) setErro(getApiErrorMessage(error, 'Não foi possível carregar a configuração de check-in.')); });
    return () => { ativo = false; };
  }, [revisao]);

  async function alternar() {
    if (obrigatorio === undefined || salvando) return;
    setSalvando(true); setErro('');
    try {
      const config = await configuracaoService.atualizar('checkin_obrigatorio', { valor: String(!obrigatorio) });
      setObrigatorio(config.valor !== 'false');
      toast.success('Exigência de check-in atualizada.');
    } catch (error) { setErro(getApiErrorMessage(error, 'Não foi possível atualizar a configuração de check-in.')); }
    finally { setSalvando(false); }
  }

  return <Box as="section" rounded="md" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" overflow="hidden">
    <Box px={{ base: 4, md: 6 }} py={4} borderBottomWidth="1px" borderColor="border.subtle">
      <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.12em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>RECEPÇÃO · FLUXO DE AGENDAMENTOS</Text>
      <Heading as="h2" fontSize="xl" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Check-in antes da abertura da ficha</Heading>
      <Text fontSize="xs" color="fg.muted" mt={1}>Aplica-se a atendimentos e exames agendados. Fichas avulsas não exigem agendamento nem check-in.</Text>
    </Box>
    <Box p={{ base: 4, md: 6 }}>
      {erro && <Box mb={4} p={3} borderWidth="1px" borderLeftWidth="3px" borderColor="border.subtle" borderLeftColor="rose.600" rounded="sm"><Text role="alert" fontSize="xs" color={{ base: 'rose.600', _dark: 'rose.400' }}>{erro}</Text>{obrigatorio === undefined && <Button mt={2} size="xs" variant="outline" rounded="sm" onClick={() => setRevisao((valor) => valor + 1)}>Tentar novamente</Button>}</Box>}
      {obrigatorio === undefined ? !erro && <Flex gap={3} align="center"><Spinner size="sm" /><Text role="status" fontSize="sm">Carregando configuração de check-in…</Text></Flex> : <Flex gap={4} justify="space-between" align="center" wrap="wrap">
        <Flex gap={3} align="flex-start">
          <Box p={2} bg="bg.subtle" rounded="sm" color={{ base: 'brand.600', _dark: 'brand.400' }}><Icon icon="lucide:clipboard-check" width={18} height={18} /></Box>
          <Box><Flex align="center" gap={2} wrap="wrap"><Text fontSize="sm" fontWeight="600">Exigir check-in antes da abertura da ficha</Text><Badge colorPalette={obrigatorio ? 'emerald' : 'amber'} rounded="sm" fontFamily="mono" fontSize="10px">{obrigatorio ? 'Ativado' : 'Desativado'}</Badge></Flex>
            <Text fontSize="xs" color="fg.muted" mt={1}>{obrigatorio ? 'Somente agendamentos com chegada registrada aparecem na Abertura de Ficha.' : 'Agendamentos ainda sem check-in também aparecem na Abertura de Ficha.'}</Text>
          </Box>
        </Flex>
        <Can permission="configuracao:atualizar"><Button type="button" onClick={alternar} disabled={salvando} h="36px" rounded="sm" fontSize="xs" colorPalette="brand">{salvando ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}{salvando ? 'Salvando…' : obrigatorio ? 'Desativar exigência' : 'Ativar exigência'}</Button></Can>
      </Flex>}
    </Box>
  </Box>;
}
