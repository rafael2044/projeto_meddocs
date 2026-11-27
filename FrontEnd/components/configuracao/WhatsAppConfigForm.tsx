'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { getApiErrorMessage } from '@/utils/apiError';
import { configuracaoService } from '@/services/configuracaoService';

const inputStyles = {
  w: 'full',
  pl: '10',
  pr: '3.5',
  py: '2.5',
  h: 'auto',
  fontSize: 'sm',
  borderRadius: 'xl',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  color: 'fg.primary',
  _placeholder: { color: 'fg.muted' },
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
  transition: 'all 0.2s',
} as const;

const labelStyles = {
  display: 'block',
  fontSize: 'xs',
  fontWeight: 'semibold',
  color: 'fg.secondary',
  mb: '1.5',
} as const;

export function WhatsAppConfigForm() {
  const [loading, setLoading] = useState(true);
  const [pronto, setPronto] = useState(false);
  const [credencial, setCredencial] = useState('');
  const [configurada, setConfigurada] = useState(false);
  const [testando, setTestando] = useState(false);
  const [configs, setConfigs] = useState<Record<string, string>>({});
  const [phoneTeste, setPhoneTeste] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    configuracaoService
      .obterNotificacao('whatsapp', controller.signal)
      .then((dados) => {
        if (controller.signal.aborted) return;
        setConfigs(dados.valores);
        setConfigurada(dados.credencial_configurada);
        setPronto(true);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          toast.error(getApiErrorMessage(error, 'Erro ao carregar configurações.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function handleSalvar() {
    if (!pronto || loading) return;
    setLoading(true);
    try {
      const dados = await configuracaoService.salvarNotificacao(
        'whatsapp',
        configs,
        credencial || undefined
      );
      setConfigs(dados.valores);
      setConfigurada(dados.credencial_configurada);
      setCredencial('');
      toast.success('Configurações da unidade salvas!');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao salvar configurações.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleTestar() {
    if (!phoneTeste) {
      toast.error('Informe um telefone para teste.');
      return;
    }
    setTestando(true);
    try {
      const res = await configuracaoService.testarWhatsApp(phoneTeste);
      if (res.sucesso) {
        toast.success(res.mensagem);
      } else {
        toast.error(res.mensagem);
      }
    } catch {
      toast.error('Erro ao testar WhatsApp.');
    } finally {
      setTestando(false);
    }
  }

  function handleChange(chave: string, valor: string) {
    setConfigs((prev) => ({ ...prev, [chave]: valor }));
  }

  return (
    <Flex
      as="section"
      direction="column"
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
            <Icon icon="lucide:message-circle" width={20} height={20} />
          </Flex>
          <Box>
            <Heading
              as="h2"
              fontSize="lg"
              fontWeight="bold"
              color="fg.primary"
              lineHeight="tight"
            >
              Configuração de WhatsApp
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt="0.5">
              Evolution API
            </Text>
          </Box>
        </Flex>
      </Flex>

      {/* CORPO */}
      <Stack p="6" overflowY="auto" gap="6" flex="1">
        {loading ? (
          <Stack gap="4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} h="12" borderRadius="xl" />
            ))}
          </Stack>
        ) : !pronto ? (
          <Flex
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
            <Text role="alert">
              Não foi possível carregar as configurações da unidade. Recarregue a página para tentar novamente.
            </Text>
          </Flex>
        ) : (
          <>
            {/* TOGGLE DE ATIVAÇÃO */}
            <Flex
              align="center"
              justify="space-between"
              gap="4"
              p="4"
              borderRadius="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Flex align="center" gap="3.5">
                <Flex
                  w="9"
                  h="9"
                  borderRadius="xl"
                  bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon icon="lucide:message-circle" width={16} height={16} />
                </Flex>
                <Box>
                  <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                    Notificações por WhatsApp
                  </Text>
                  <Text fontSize="11px" color="fg.muted">
                    Enviar mensagens automáticas ao criar/cancelar agendamentos
                  </Text>
                </Box>
              </Flex>
              <Switch.Root
                checked={configs.whatsapp_enabled === 'true'}
                onCheckedChange={(details) =>
                  handleChange('whatsapp_enabled', details.checked ? 'true' : 'false')
                }
                colorPalette="blue"
                flexShrink={0}
              >
                <Switch.HiddenInput />
                <Switch.Control cursor="pointer">
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            </Flex>

            {/* SEÇÃO 1: CREDENCIAIS EVOLUTION API */}
            <Stack
              p="5"
              borderRadius="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              gap="4"
            >
              <Flex align="center" gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                <Flex
                  w="7"
                  h="7"
                  borderRadius="lg"
                  bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  align="center"
                  justify="center"
                >
                  <Icon icon="lucide:cpu" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    1. Instância e Autenticação Evolution API
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Dados de integração com o serviço de mensageria da unidade
                  </Text>
                </Box>
              </Flex>

              <chakra.label display="block">
                <Text as="span" {...labelStyles}>
                  Instância da Evolution API
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left="3.5"
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                    display="inline-flex"
                  >
                    <Icon icon="lucide:smartphone" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    maxLength={500}
                    value={configs.whatsapp_instance ?? ''}
                    onChange={(event) => handleChange('whatsapp_instance', event.target.value)}
                    {...inputStyles}
                  />
                </Box>
              </chakra.label>

              <chakra.label display="block">
                <Text as="span" {...labelStyles}>
                  Chave da Evolution API da unidade
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left="3.5"
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                    display="inline-flex"
                  >
                    <Icon icon="lucide:key-round" width={16} height={16} />
                  </Box>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    maxLength={256}
                    value={credencial}
                    onChange={(event) => setCredencial(event.target.value)}
                    {...inputStyles}
                  />
                </Box>
                <Text as="span" display="block" mt="1.5" fontSize="11px" fontWeight="normal" color="fg.muted">
                  {configurada
                    ? 'Credencial cadastrada. Deixe em branco para mantê-la.'
                    : 'Informe a instância Evolution vinculada ao WhatsApp desta unidade.'}
                </Text>
              </chakra.label>
            </Stack>

            {/* SEÇÃO 2: TESTAR CONFIGURAÇÃO */}
            <Stack
              p="5"
              borderRadius="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              gap="4"
            >
              <Flex align="center" gap="2.5" pb="2" borderBottomWidth="1px" borderColor="border.subtle">
                <Flex
                  w="7"
                  h="7"
                  borderRadius="lg"
                  bg={{ base: 'green.100', _dark: 'green.950' }}
                  color={{ base: 'green.600', _dark: 'green.400' }}
                  align="center"
                  justify="center"
                >
                  <Icon icon="lucide:message-circle" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    2. Testar Configuração
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Envie uma mensagem de teste para um número com DDD
                  </Text>
                </Box>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap="2.5">
                <Box position="relative" flex="1">
                  <Box
                    position="absolute"
                    left="3.5"
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                    display="inline-flex"
                  >
                    <Icon icon="lucide:phone" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    value={phoneTeste}
                    onChange={(e) => setPhoneTeste(e.target.value.replace(/\D/g, '').substring(0, 11))}
                    placeholder="11987654321"
                    fontFamily="mono"
                    {...inputStyles}
                  />
                </Box>
                <Button
                  type="button"
                  onClick={handleTestar}
                  disabled={testando || !pronto}
                  variant="outline"
                  px="4"
                  py="2.5"
                  h="auto"
                  borderRadius="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg="bg.surface"
                  _hover={{ bg: 'bg.muted' }}
                  _active={{ transform: 'scale(0.98)' }}
                  color="fg.secondary"
                  borderColor="border.subtle"
                  transition="all 0.2s"
                  gap="2"
                  flexShrink={0}
                >
                  {testando ? (
                    <Spinner size="xs" color={{ base: 'blue.600', _dark: 'blue.400' }} />
                  ) : (
                    <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                      <Icon icon="lucide:message-circle" width={16} height={16} />
                    </Box>
                  )}
                  Enviar Teste
                </Button>
              </Flex>
            </Stack>
          </>
        )}
      </Stack>

      {/* RODAPÉ DO CARD */}
      <Flex
        px="6"
        py="4"
        bg="bg.subtle"
        borderTopWidth="1px"
        borderColor="border.subtle"
        align="center"
        justify="flex-end"
        gap="3"
      >
        <Can permission="configuracao:atualizar">
          <Button
            type="button"
            onClick={handleSalvar}
            disabled={loading || !pronto || testando}
            px="6"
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
            cursor={loading || !pronto || testando ? 'not-allowed' : 'pointer'}
            opacity={loading || !pronto || testando ? 0.6 : 1}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            Salvar
          </Button>
        </Can>
      </Flex>
    </Flex>
  );
}
