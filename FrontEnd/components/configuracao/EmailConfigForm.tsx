'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  Input,
  SimpleGrid,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Text,
  chakra,
  type InputProps,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { getApiErrorMessage } from '@/utils/apiError';
import { configuracaoService } from '@/services/configuracaoService';

const inputStyles = {
  w: 'full', minW: 0, pl: '10', pr: '3', h: '38px', fontSize: 'sm', borderRadius: 'sm',
  borderWidth: '1px', borderColor: 'border.subtle', bg: 'bg.surface', color: 'fg.primary',
  _placeholder: { color: 'fg.muted' }, _focus: { borderColor: 'border.strong' },
} as const;

const labelStyles = {
  display: 'block', fontFamily: 'mono', fontSize: '10px', fontWeight: '700',
  textTransform: 'uppercase', letterSpacing: '0.08em', color: 'fg.muted', mb: 2,
} as const;

export function EmailConfigForm() {
  const [loading, setLoading] = useState(true);
  const [pronto, setPronto] = useState(false);
  const [credencial, setCredencial] = useState('');
  const [configurada, setConfigurada] = useState(false);
  const [testando, setTestando] = useState(false);
  const [configs, setConfigs] = useState<Record<string, string>>({});
  const [emailTeste, setEmailTeste] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    configuracaoService
      .obterNotificacao('email', controller.signal)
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
        'email',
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
    if (!emailTeste) {
      toast.error('Informe um email para teste.');
      return;
    }
    setTestando(true);
    try {
      const res = await configuracaoService.testarEmail(emailTeste);
      if (res.sucesso) {
        toast.success(res.mensagem);
      } else {
        toast.error(res.mensagem);
      }
    } catch {
      toast.error('Erro ao testar email.');
    } finally {
      setTestando(false);
    }
  }

  function handleChange(chave: string, valor: string) {
    setConfigs((prev) => ({ ...prev, [chave]: valor }));
  }

  return (
    <Flex as="section" direction="column" minW={0} overflow="hidden" rounded="md" borderWidth="1px" borderColor="border.subtle" bg="bg.surface"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
      <Box as="header" px={{ base: 4, md: 6 }} py={4} borderBottomWidth="1px" borderColor="border.subtle">
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.12em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>01 / CANAL DE E-MAIL</Text>
        <Heading as="h2" fontSize="xl" fontWeight="700" letterSpacing="-0.02em" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>E-mail</Heading>
        <Text fontSize="xs" color="fg.muted" mt={1}>SMTP para envio de notificações dos agendamentos.</Text>
      </Box>
      <Box px={{ base: 4, md: 6 }} py={5} flex={1} minW={0}>
        {loading ? (
          <Stack gap={4} role="status" aria-label="Carregando configuração de E-mail">
            {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} h="38px" rounded="sm" />)}
          </Stack>
        ) : !pronto ? (
          <Flex p={3} bg={{ base: 'rose.50', _dark: 'rose.950/35' }} color={{ base: 'rose.600', _dark: 'rose.400' }}
            borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'rose.200', _dark: 'rose.800' }} borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }} rounded="sm" fontSize="xs" align="flex-start" gap={2}>
            <Box flexShrink={0}><Icon icon="lucide:circle-alert" width={16} height={16} /></Box>
            <Text role="alert">Não foi possível carregar as configurações da unidade. Recarregue a página para tentar novamente.</Text>
          </Flex>
        ) : (
          <Stack gap={5}>
            <Flex align="center" justify="space-between" gap={3} p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Box minW={0}>
                <Flex gap={2} align="center" wrap="wrap">
                  <Text fontSize="sm" fontWeight="600">Notificações por e-mail</Text>
                  <Badge rounded="sm" fontFamily="mono" fontSize="10px" fontWeight="700"
                    bg={configs.email_enabled === 'true' ? { base: 'emerald.50', _dark: 'emerald.950/35' } : 'bg.muted'}
                    color={configs.email_enabled === 'true' ? { base: 'emerald.600', _dark: 'emerald.400' } : 'fg.muted'}>
                    {configs.email_enabled === 'true' ? 'Ativado' : 'Desativado'}
                  </Badge>
                </Flex>
                <Text fontSize="11px" color="fg.muted" mt={1}>Enviar e-mails automáticos ao criar ou cancelar agendamentos.</Text>
              </Box>
              <Switch.Root aria-label="Notificações por e-mail" checked={configs.email_enabled === 'true'}
                onCheckedChange={(details) => handleChange('email_enabled', details.checked ? 'true' : 'false')} colorPalette="brand" flexShrink={0}>
                <Switch.HiddenInput />
                <Switch.Control cursor="pointer"><Switch.Thumb /></Switch.Control>
              </Switch.Root>
            </Flex>
            <Stack p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" gap={4}>
              <Heading as="h3" fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.secondary"
                pb={3} borderBottomWidth="1px" borderColor="border.subtle">01 / Servidor e credenciais SMTP</Heading>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <ConfigField id="email-host" label="Servidor SMTP" icon="lucide:globe" aria-required="true"
                    value={configs.email_host || ''} onChange={(event) => handleChange('email_host', event.target.value)} placeholder="smtp.gmail.com" />
                </GridItem>
                <ConfigField id="email-port" label="Porta" icon="lucide:hash" aria-required="true" fontFamily="mono" fontVariantNumeric="tabular-nums"
                  value={configs.email_port || '587'} onChange={(event) => handleChange('email_port', event.target.value)} placeholder="587" />
                <ConfigField id="email-username" label="Usuário SMTP" icon="lucide:user" aria-required="true"
                  value={configs.email_username || ''} onChange={(event) => handleChange('email_username', event.target.value)} placeholder="seu-email@gmail.com" />
                <ConfigField id="email-from" label="E-mail remetente" icon="lucide:at-sign" aria-required="true" type="email"
                  value={configs.email_from || ''} onChange={(event) => handleChange('email_from', event.target.value)} placeholder="clinica@exemplo.com" />
                <ConfigField id="email-from-name" label="Nome do remetente" icon="lucide:badge-check"
                  value={configs.email_from_name || 'CBI MedDocs'} onChange={(event) => handleChange('email_from_name', event.target.value)} placeholder="CBI MedDocs" />
              </SimpleGrid>
              <Box>
                <ConfigField id="email-credential" label="Senha SMTP da unidade" icon="lucide:key-round" type="password" autoComplete="new-password" maxLength={256}
                  value={credencial} onChange={(event) => setCredencial(event.target.value)} />
                <Text mt={2} fontSize="11px" color="fg.muted">
                  {configurada ? 'Credencial cadastrada. Deixe em branco para mantê-la.' : 'Use a senha de aplicativo quando o seu provedor SMTP exigir.'}
                </Text>
              </Box>
            </Stack>
            <Stack pt={4} borderTopWidth="1px" borderColor="border.subtle" gap={4}>
              <Box>
                <Heading as="h3" fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.secondary">02 / Testar configuração</Heading>
                <Text fontSize="11px" color="fg.muted" mt={1}>Envie uma mensagem de verificação para validar o servidor SMTP.</Text>
              </Box>
              <Flex direction={{ base: 'column', sm: 'row' }} gap={3} align={{ base: 'stretch', sm: 'flex-end' }}>
                <Box flex={1} minW={0}>
                  <ConfigField id="email-test" label="E-mail de destino" icon="lucide:mail" type="email" placeholder="email-teste@exemplo.com"
                    value={emailTeste} onChange={(event) => setEmailTeste(event.target.value)} />
                </Box>
                <Button type="button" onClick={handleTestar} disabled={testando || !pronto} variant="outline" h="38px" px={4} rounded="sm" fontSize="xs" fontWeight="600"
                  bg="bg.surface" color="fg.secondary" borderColor="border.subtle" _hover={{ bg: 'bg.subtle', borderColor: 'border.strong' }} flexShrink={0}>
                  {testando ? <Spinner size="xs" /> : <Icon icon="lucide:send" width={15} height={15} />}
                  Enviar teste
                </Button>
              </Flex>
            </Stack>
          </Stack>
        )}
      </Box>
      <Flex px={{ base: 4, md: 6 }} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" align="center" justify="flex-end" gap={3}>
        <Can permission="configuracao:notificacoes">
          <Button type="button" onClick={handleSalvar} disabled={loading || !pronto || testando} h="36px" px={5} rounded="sm" fontWeight="600" fontSize="xs"
            bg={{ base: 'brand.600', _dark: 'brand.500' }} _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }} color="white">
            {loading ? <Spinner size="xs" /> : <Icon icon="lucide:check" width={15} height={15} />}
            Salvar
          </Button>
        </Can>
      </Flex>
    </Flex>
  );
}

function ConfigField({ label, icon, ...props }: InputProps & { label: string; icon: string }) {
  return (
    <Box minW={0}>
      <chakra.label htmlFor={props.id} {...labelStyles}>
        {label}{props['aria-required'] && <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}> *</Text>}
      </chakra.label>
      <Box position="relative">
        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex" aria-hidden="true">
          <Icon icon={icon} width={16} height={16} />
        </Box>
        <Input {...inputStyles} {...props} />
      </Box>
    </Box>
  );
}
