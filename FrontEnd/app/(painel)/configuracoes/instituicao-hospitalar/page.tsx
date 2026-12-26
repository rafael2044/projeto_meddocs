'use client';

import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ClinicaConfigForm } from '@/components/configuracao/ClinicaConfigForm';
import { ImpressaoConfigForm } from '@/components/configuracao/ImpressaoConfigForm';
import { CabecalhoDocumentoConfigForm } from '@/components/configuracao/CabecalhoDocumentoConfigForm';
import { CheckinConfigForm } from '@/components/configuracao/CheckinConfigForm';
import { configuracaoService } from '@/services/configuracaoService';
import { getApiErrorMessage } from '@/utils/apiError';

export default function InstituicaoHospitalarPage() {
  return (
    <ProtectedRoute permissions={['configuracao:pagina', 'configuracao:ler']} matchAll>
      <Flex as="main" direction="column" h="calc(100vh - 5.5rem)" minH={0} bg="bg.surface" color="fg.primary"
        borderWidth="1px" borderColor="border.subtle" rounded="md" overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
        <Flex as="header" px={{ base: 5, md: 7 }} py={{ base: 4, md: 5 }} borderBottomWidth="1px" borderColor="border.subtle"
          justify="space-between" align="center" gap={4} flexShrink={0}>
          <Box>
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.18em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>
              CONFIGURAÇÕES • MEDDOCS
            </Text>
            <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} fontWeight="700" letterSpacing="-0.03em" lineHeight={1.1}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Instituição Hospitalar</Heading>
            <Text fontSize="xs" color="fg.muted" mt={2}>Dados institucionais, fluxo assistencial e impressão de documentos.</Text>
          </Box>
          <Box display={{ base: 'none', md: 'flex' }} p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" color={{ base: 'brand.600', _dark: 'brand.400' }}>
            <Icon icon="lucide:hospital" width={22} height={22} />
          </Box>
        </Flex>
        <Box minH={0} flex={1} overflowY="auto" px={{ base: 4, md: 7 }} py={6}>
          <Stack mx="auto" maxW="6xl" gap={6}>
            <ClinicaConfigForm />
            <FluxoAtendimento />
            <CheckinConfigForm />
            <ImpressaoConfigForm />
            <CabecalhoDocumentoConfigForm />
          </Stack>
        </Box>
      </Flex>
    </ProtectedRoute>
  );
}

function FluxoAtendimento() {
  const [obrigatoria, setObrigatoria] = useState<boolean>();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    configuracaoService
      .obterPorChave('triagem_obrigatoria')
      .then((config) => {
        if (ativo) setObrigatoria(config.valor !== 'false');
      })
      .catch((error) => {
        if (ativo) setErro(getApiErrorMessage(error, 'Não foi possível carregar o fluxo de atendimento.'));
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function alternarTriagem() {
    if (obrigatoria === undefined || salvando) return;
    setSalvando(true);
    setErro('');
    try {
      const config = await configuracaoService.atualizar('triagem_obrigatoria', {
        valor: String(!obrigatoria),
      });
      setObrigatoria(config.valor !== 'false');
      toast.success('Fluxo de atendimento atualizado.');
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível atualizar a triagem.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Box as="section" overflow="hidden" rounded="md" borderWidth="1px" borderColor="border.subtle" bg="bg.surface">
      <Box px={{ base: 4, md: 6 }} py={4} borderBottomWidth="1px" borderColor="border.subtle">
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.12em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>02 / FLUXO ASSISTENCIAL</Text>
        <Heading as="h2" fontSize="xl" fontWeight="700" letterSpacing="-0.02em" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Fluxo de Atendimento</Heading>
        <Text fontSize="xs" color="fg.muted" mt={1}>Obrigatoriedade da triagem na jornada clínica do paciente.</Text>
      </Box>
      <Box p={{ base: 4, md: 6 }}>
        {erro && (
          <Flex mb={4} p={3} bg={{ base: 'rose.50', _dark: 'rose.950/35' }} color={{ base: 'rose.600', _dark: 'rose.400' }}
            borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.200', _dark: 'rose.800' }} borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }} rounded="sm" fontSize="xs" align="center" gap={2}>
            <Icon icon="lucide:circle-alert" width={16} height={16} /><Text role="alert">{erro}</Text>
          </Flex>
        )}
        {obrigatoria === undefined ? !erro && (
          <Flex align="center" gap={3} p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Spinner size="sm" color={{ base: 'brand.600', _dark: 'brand.400' }} /><Text role="status" fontSize="sm" color="fg.muted">Carregando fluxo de atendimento…</Text>
          </Flex>
        ) : (
          <Flex wrap="wrap" align="center" justify="space-between" gap={4}>
            <Flex align="flex-start" gap={3} minW={0}>
              <Flex boxSize={9} rounded="sm" bg="bg.subtle" color={{ base: 'brand.600', _dark: 'brand.400' }} align="center" justify="center" flexShrink={0}>
                <Icon icon="lucide:clipboard-check" width={18} height={18} />
              </Flex>
              <Box>
                <Flex align="center" gap={2} wrap="wrap">
                  <Text fontSize="sm" fontWeight="600">Triagem de enfermagem</Text>
                  <Badge px={2} py={0.5} rounded="sm" fontFamily="mono" fontSize="10px" fontWeight="700"
                    bg={obrigatoria ? { base: 'emerald.50', _dark: 'emerald.950/35' } : { base: 'amber.50', _dark: 'amber.950/35' }}
                    color={obrigatoria ? { base: 'emerald.600', _dark: 'emerald.400' } : { base: 'amber.600', _dark: 'amber.400' }}>
                    {obrigatoria ? 'Obrigatória' : 'Opcional'}
                  </Badge>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={1}>Defina se a triagem é exigida antes do atendimento médico.</Text>
              </Box>
            </Flex>
            <Can permission="configuracao:atualizar">
              <Button type="button" onClick={alternarTriagem} disabled={salvando} h="36px" px={4} rounded="sm" fontWeight="600" fontSize="xs"
                bg={{ base: 'brand.600', _dark: 'brand.500' }} _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }} color="white">
                {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
                {salvando ? 'Salvando…' : obrigatoria ? 'Tornar opcional' : 'Tornar obrigatória'}
              </Button>
            </Can>
          </Flex>
        )}
      </Box>
    </Box>
  );
}
