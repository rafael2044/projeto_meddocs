'use client';

import { useEffect, useState } from 'react';
import { Box, Button, Flex, Heading, NativeSelect, Spinner, Text, chakra } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can, useCan } from '@/components/Can';
import { configuracaoService } from '@/services/configuracaoService';
import type { OrientacaoImpressao } from '@/types/core/configuracao';
import { getApiErrorMessage } from '@/utils/apiError';

export function ImpressaoConfigForm() {
  const [orientacao, setOrientacao] = useState<OrientacaoImpressao>('portrait');
  const [orientacaoSalva, setOrientacaoSalva] = useState<OrientacaoImpressao>();
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const podeEditar = useCan({ permission: 'configuracao:atualizar' });

  useEffect(() => {
    const controller = new AbortController();
    setCarregando(true);
    setErro('');
    configuracaoService.obterImpressao(controller.signal)
      .then((config) => {
        if (controller.signal.aborted) return;
        setOrientacao(config.prescricao_orientacao);
        setOrientacaoSalva(config.prescricao_orientacao);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setErro(getApiErrorMessage(error, 'Não foi possível carregar a configuração de impressão.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCarregando(false);
      });
    return () => controller.abort();
  }, [tentativa]);

  async function salvar() {
    if (salvando || !orientacaoSalva || !podeEditar) return;
    setSalvando(true);
    setErro('');
    try {
      const config = await configuracaoService.atualizarImpressao({ prescricao_orientacao: orientacao });
      setOrientacao(config.prescricao_orientacao);
      setOrientacaoSalva(config.prescricao_orientacao);
      toast.success('Orientação da impressão da prescrição atualizada.');
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar a orientação da impressão.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Box as="section" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="md" overflow="hidden"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
      <Box px={{ base: 4, md: 6 }} py={4} borderBottomWidth="1px" borderColor="border.subtle">
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.12em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>
          03 / DOCUMENTOS E IMPRESSÃO
        </Text>
        <Heading as="h2" fontSize="xl" fontWeight="700" letterSpacing="-0.02em"
          style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>
          Impressão da prescrição
        </Heading>
        <Text fontSize="xs" color="fg.muted" mt={1}>Defina a orientação padrão das prescrições para toda a instituição.</Text>
      </Box>
      <Box px={{ base: 4, md: 6 }} py={5}>
        {erro && (
          <Box role="alert" mb={4} p={3} borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.600', _dark: 'rose.400' }} rounded="sm" color={{ base: 'rose.600', _dark: 'rose.400' }} fontSize="sm">
            {erro}
            {!orientacaoSalva && <Button variant="plain" size="xs" onClick={() => setTentativa((value) => value + 1)}>Tentar novamente</Button>}
          </Box>
        )}
        {carregando ? (
          <Flex role="status" align="center" gap={2} fontSize="sm" color="fg.muted"><Spinner size="sm" /> Carregando configuração…</Flex>
        ) : orientacaoSalva && (
          <Box maxW="sm">
            <chakra.label htmlFor="prescricao-orientacao" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={2}>
              Orientação do papel A4
            </chakra.label>
            <NativeSelect.Root disabled={!podeEditar || salvando}>
              <NativeSelect.Field id="prescricao-orientacao" value={orientacao} onChange={(event) => setOrientacao(event.target.value as OrientacaoImpressao)}
                h="38px" rounded="sm" bg="bg.surface" borderColor="border.subtle">
                <option value="portrait">Retrato (vertical)</option>
                <option value="landscape">Paisagem (horizontal)</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
            <Text fontSize="xs" color="fg.muted" mt={2}>Aplicado à impressão e ao PDF baixado da prescrição.</Text>
          </Box>
        )}
      </Box>
      <Can permission="configuracao:atualizar">
        <Flex px={{ base: 4, md: 6 }} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end">
          <Button h="36px" rounded="sm" fontSize="xs" disabled={carregando || salvando || !orientacaoSalva || orientacao === orientacaoSalva}
            bg={{ base: 'brand.600', _dark: 'brand.500' }} color="white" _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }} onClick={salvar}>
            {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:save" width={15} height={15} />}
            {salvando ? 'Salvando…' : 'Salvar orientação'}
          </Button>
        </Flex>
      </Can>
    </Box>
  );
}
