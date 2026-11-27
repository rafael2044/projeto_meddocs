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
import { configuracaoService } from '@/services/configuracaoService';
import { getApiErrorMessage } from '@/utils/apiError';

export default function InstituicaoHospitalarPage() {
  return (
    <ProtectedRoute permissions={['configuracao:pagina', 'configuracao:ler']} matchAll>
      <Flex
        as="main"
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH="0"
        gap="4"
        color="fg.primary"
      >
        {/* TOP HEADER CARD */}
        <Box
          as="header"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderRadius="2xl"
          p={{ base: '4', sm: '5' }}
          boxShadow="xs"
          flexShrink={0}
        >
          <Flex align={{ base: 'flex-start', sm: 'center' }} gap="3.5">
            <Flex
              w="12"
              h="12"
              borderRadius="2xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:hospital" width={24} height={24} />
            </Flex>
            <Box>
              <Flex wrap="wrap" align="center" gap="2.5">
                <Heading
                  as="h1"
                  fontSize="xl"
                  fontWeight="bold"
                  letterSpacing="tight"
                  color="fg.primary"
                >
                  Instituição Hospitalar
                </Heading>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                Gerencie os dados da unidade e o fluxo de atendimento.
              </Text>
            </Box>
          </Flex>
        </Box>

        {/* CONTEÚDO */}
        <Box minH="0" flex="1" overflowY="auto" pr="1">
          <Stack mx="auto" maxW="4xl" gap="4" pb="4">
            <ClinicaConfigForm />
            <FluxoAtendimento />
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
    <Box
      as="section"
      overflow="hidden"
      borderRadius="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      boxShadow="xs"
    >
      {/* CABEÇALHO DO CARD */}
      <Flex
        px="6"
        py="4"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        justify="space-between"
        align="center"
      >
        <Flex align="center" gap="3.5">
          <Flex
            w="11"
            h="11"
            borderRadius="xl"
            bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
            align="center"
            justify="center"
            color={{ base: 'blue.600', _dark: 'blue.400' }}
            flexShrink={0}
          >
            <Icon icon="lucide:git-branch" width={20} height={20} />
          </Flex>
          <Box>
            <Heading
              as="h2"
              fontSize="lg"
              fontWeight="bold"
              color="fg.primary"
              lineHeight="tight"
            >
              Fluxo de Atendimento
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt="0.5">
              Configuração de obrigatoriedade na jornada clínica do paciente
            </Text>
          </Box>
        </Flex>
      </Flex>

      {/* CORPO */}
      <Box p="6">
        {erro && (
          <Flex
            mb="4"
            p="3.5"
            bg={{ base: 'red.50', _dark: 'red.950/40' }}
            color={{ base: 'red.700', _dark: 'red.300' }}
            borderWidth="1px"
            borderColor={{ base: 'red.200', _dark: 'red.800/60' }}
            borderRadius="xl"
            fontSize="xs"
            fontWeight="semibold"
            align="center"
            gap="2.5"
          >
            <Box color={{ base: 'red.600', _dark: 'red.400' }} flexShrink={0} display="inline-flex">
              <Icon icon="lucide:alert-circle" width={16} height={16} />
            </Box>
            <Text role="alert">{erro}</Text>
          </Flex>
        )}

        {obrigatoria === undefined ? (
          !erro && (
            <Flex
              align="center"
              gap="3"
              p="5"
              borderRadius="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Spinner size="sm" color={{ base: 'blue.600', _dark: 'blue.400' }} />
              <Text role="status" fontSize="sm" color="fg.muted">
                Carregando fluxo de atendimento…
              </Text>
            </Flex>
          )
        ) : (
          <Flex
            wrap="wrap"
            align="center"
            justify="space-between"
            gap="4"
            p="5"
            borderRadius="2xl"
            bg="bg.subtle"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="flex-start" gap="3.5">
              <Flex
                w="10"
                h="10"
                borderRadius="xl"
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:clipboard-check" width={20} height={20} />
              </Flex>
              <Box>
                <Flex align="center" gap="2" wrap="wrap">
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    Triagem de enfermagem {obrigatoria ? 'obrigatória' : 'opcional'}
                  </Text>
                  <Badge
                    px="2"
                    py="0.5"
                    borderRadius="md"
                    fontSize="11px"
                    fontWeight="semibold"
                    textTransform="none"
                    borderWidth="1px"
                    bg={
                      obrigatoria
                        ? { base: 'green.50', _dark: 'green.950/40' }
                        : { base: 'orange.50', _dark: 'orange.950/40' }
                    }
                    color={
                      obrigatoria
                        ? { base: 'green.700', _dark: 'green.400' }
                        : { base: 'orange.700', _dark: 'orange.400' }
                    }
                    borderColor={
                      obrigatoria
                        ? { base: 'green.200', _dark: 'green.800/50' }
                        : { base: 'orange.200', _dark: 'orange.800/50' }
                    }
                  >
                    {obrigatoria ? 'Obrigatória' : 'Opcional'}
                  </Badge>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Defina se a triagem é exigida antes do atendimento médico.
                </Text>
              </Box>
            </Flex>

            <Can permission="configuracao:atualizar">
              <Button
                type="button"
                onClick={alternarTriagem}
                disabled={salvando}
                px="5"
                py="2.5"
                h="auto"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                _active={{ transform: 'scale(0.98)' }}
                color="white"
                borderRadius="xl"
                fontWeight="semibold"
                fontSize="xs"
                boxShadow="0 10px 15px -3px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)"
                transition="all 0.2s"
                gap="2"
                cursor={salvando ? 'not-allowed' : 'pointer'}
                opacity={salvando ? 0.6 : 1}
              >
                {salvando ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:refresh-cw" width={16} height={16} />
                )}
                {salvando
                  ? 'Salvando…'
                  : obrigatoria
                  ? 'Tornar opcional'
                  : 'Tornar obrigatória'}
              </Button>
            </Can>
          </Flex>
        )}
      </Box>
    </Box>
  );
}
