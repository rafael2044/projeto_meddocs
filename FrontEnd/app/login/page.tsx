'use client';

import { useState, useEffect, FormEvent } from 'react';
import Image from 'next/image';
import logoCompletaImg from '@/public/logo_completa.png';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/utils/apiError';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Icon } from '@iconify/react';

export default function LoginPage() {
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessaoExpirada, setSessaoExpirada] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [senhaDefinida, setSenhaDefinida] = useState(false);

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'MedDocs';
  const { signIn, signOut, isLoading: isRestoring, requiresPasswordChange, definePassword } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('erro') === 'expirada') {
        queueMicrotask(() => setSessaoExpirada(true));
        window.history.replaceState(null, '', '/login');
      }
    }
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (requiresPasswordChange) {
        if (novaSenha !== confirmacao) {
          setError('As senhas precisam ser iguais.');
          return;
        }
        await definePassword(novaSenha);
        setNovaSenha('');
        setConfirmacao('');
        setSenhaDefinida(true);
      } else {
        setSenhaDefinida(false);
        await signIn(identificador.trim(), password);
        setPassword('');
        setShowPassword(false);
        setSessaoExpirada(false);
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          requiresPasswordChange
            ? 'Não foi possível definir a senha.'
            : 'Não foi possível entrar. Tente novamente.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Flex
      minH="100vh"
      direction="column"
      bg="bg.canvas"
      color="fg.primary"
      position="relative"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      {/* Linha sutil de identidade no topo */}
      <Box h="2.5px" w="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0} />

      {/* Controle discreto de tema */}
      <Box position="absolute" top={5} right={{ base: 4, sm: 8 }}>
        <ThemeToggle isExpanded={false} />
      </Box>

      {/* Conteúdo centralizado — Minimalista Swiss Precision */}
      <Flex
        as="main"
        flex="1"
        align="center"
        justify="center"
        px={{ base: 4, sm: 6 }}
        py={{ base: 10, sm: 14 }}
      >
        <Stack w="full" maxW="380px" gap={7}>
          {/* Logo limpa acima da moldura */}
          <Flex justify="center">
            <Box
              px={{ base: 0, _dark: 3 }}
              py={{ base: 0, _dark: 2 }}
              rounded="sm"
              bg={{ base: 'transparent', _dark: 'whiteAlpha.900' }}
            >
              <Image
                src={logoCompletaImg}
                alt={appName}
                width={200}
                height={38}
                style={{ objectFit: 'contain', height: 'auto' }}
                priority
              />
            </Box>
          </Flex>

          {/* Moldura única minimalista */}
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
            rounded="md"
            p={{ base: 6, sm: 8 }}
          >
            <Stack gap={6}>
              {/* Cabeçalho editorial limpo */}
              <Stack gap={1}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                >
                  {requiresPasswordChange ? 'PRIMEIRO ACESSO' : 'AUTENTICAÇÃO'}
                </Text>
                <Heading
                  as="h1"
                  fontSize="2xl"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  lineHeight={1.15}
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  {requiresPasswordChange ? 'Defina sua nova senha' : 'Entrar no sistema'}
                </Heading>
                <Text fontSize="xs" color="fg.muted" lineHeight="1.5">
                  {requiresPasswordChange
                    ? 'Sua senha atual é temporária. Escolha uma nova senha para continuar.'
                    : 'Informe suas credenciais para acessar o painel.'}
                </Text>
              </Stack>

              {/* Alertas Swiss */}
              {sessaoExpirada && (
                <HStack
                  role="alert"
                  p={3}
                  bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'amber.600', _dark: 'amber.400' }}
                  rounded="sm"
                  align="flex-start"
                  gap={2.5}
                >
                  <Box color={{ base: 'amber.600', _dark: 'amber.400' }} flexShrink={0} mt="1px">
                    <Icon icon="lucide:clock-alert" width={15} height={15} />
                  </Box>
                  <Text fontSize="xs" color={{ base: 'amber.900', _dark: 'amber.200' }} lineHeight="1.45">
                    Sessão expirada. Faça login novamente para continuar.
                  </Text>
                </HStack>
              )}

              {error && (
                <HStack
                  role="alert"
                  p={3}
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                  align="flex-start"
                  gap={2.5}
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} mt="1px">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text fontSize="xs" fontWeight="medium" color={{ base: 'rose.800', _dark: 'rose.200' }} lineHeight="1.45">
                    {error}
                  </Text>
                </HStack>
              )}

              {senhaDefinida && (
                <HStack
                  role="status"
                  p={3}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  rounded="sm"
                  align="center"
                  gap={2.5}
                >
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} flexShrink={0}>
                    <Icon icon="lucide:check-circle-2" width={15} height={15} />
                  </Box>
                  <Text fontSize="xs" fontWeight="medium" color={{ base: 'emerald.800', _dark: 'emerald.200' }}>
                    Senha definida com sucesso. Entre com sua nova senha.
                  </Text>
                </HStack>
              )}

              {/* Formulário */}
              <chakra.form onSubmit={handleLogin}>
                <Stack gap={4}>
                  {requiresPasswordChange ? (
                    <>
                      <Box>
                        <chakra.label
                          htmlFor="login-nova-senha"
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.08em"
                          color="fg.muted"
                          mb={1.5}
                        >
                          Nova senha
                        </chakra.label>
                        <Input
                          id="login-nova-senha"
                          autoFocus
                          required
                          minLength={6}
                          maxLength={72}
                          type="password"
                          autoComplete="new-password"
                          h="38px"
                          px={3}
                          fontSize="sm"
                          rounded="sm"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          color="fg.primary"
                          _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                          placeholder="Mínimo de 6 caracteres"
                          value={novaSenha}
                          onChange={(e) => setNovaSenha(e.target.value)}
                        />
                      </Box>

                      <Box>
                        <chakra.label
                          htmlFor="login-confirmar-senha"
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.08em"
                          color="fg.muted"
                          mb={1.5}
                        >
                          Confirmar nova senha
                        </chakra.label>
                        <Input
                          id="login-confirmar-senha"
                          required
                          minLength={6}
                          maxLength={72}
                          type="password"
                          autoComplete="new-password"
                          h="38px"
                          px={3}
                          fontSize="sm"
                          rounded="sm"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          color="fg.primary"
                          _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                          placeholder="Repita a nova senha"
                          value={confirmacao}
                          onChange={(e) => setConfirmacao(e.target.value)}
                        />
                      </Box>
                    </>
                  ) : (
                    <>
                      <Box>
                        <chakra.label
                          htmlFor="login-identificador"
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.08em"
                          color="fg.muted"
                          mb={1.5}
                        >
                          CPF ou e-mail
                        </chakra.label>
                        <Box position="relative">
                          <Flex
                            position="absolute"
                            left={3}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:user" width={15} height={15} />
                          </Flex>
                          <Input
                            id="login-identificador"
                            type="text"
                            value={identificador}
                            onChange={(e) => setIdentificador(e.target.value)}
                            required
                            h="38px"
                            pl={9}
                            pr={3}
                            fontSize="sm"
                            rounded="sm"
                            bg="bg.surface"
                            borderColor="border.subtle"
                            color="fg.primary"
                            _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                            textTransform="lowercase"
                            placeholder="nome@clinica.com ou CPF"
                            autoComplete="username"
                            autoCapitalize="none"
                          />
                        </Box>
                      </Box>

                      <Box>
                        <chakra.label
                          htmlFor="login-senha"
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.08em"
                          color="fg.muted"
                          mb={1.5}
                        >
                          Senha
                        </chakra.label>
                        <Box position="relative">
                          <Flex
                            position="absolute"
                            left={3}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:lock" width={15} height={15} />
                          </Flex>
                          <Input
                            id="login-senha"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            h="38px"
                            pl={9}
                            pr={10}
                            fontSize="sm"
                            rounded="sm"
                            bg="bg.surface"
                            borderColor="border.subtle"
                            color="fg.primary"
                            _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                            placeholder="Digite sua senha"
                            autoComplete="current-password"
                          />
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            h="28px"
                            w="28px"
                            minW="28px"
                            position="absolute"
                            right={1.5}
                            top="50%"
                            transform="translateY(-50%)"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                            color="fg.muted"
                            cursor="pointer"
                            rounded="sm"
                            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                          >
                            <Icon icon={showPassword ? 'lucide:eye-off' : 'lucide:eye'} width={15} height={15} />
                          </IconButton>
                        </Box>
                      </Box>
                    </>
                  )}

                  <Stack gap={2} pt={1}>
                    <Button
                      type="submit"
                      disabled={isLoading || isRestoring}
                      w="full"
                      h="38px"
                      rounded="sm"
                      bg={{ base: 'brand.600', _dark: 'brand.500' }}
                      color="white"
                      fontWeight="semibold"
                      fontSize="sm"
                      cursor="pointer"
                      transition="background-color 0.15s ease"
                      _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                      _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                    >
                      {isLoading ? (
                        <HStack gap={2}>
                          <Spinner size="xs" color="white" />
                          <Text>{requiresPasswordChange ? 'Salvando senha...' : 'Entrando...'}</Text>
                        </HStack>
                      ) : (
                        <HStack gap={2}>
                          <Text>{requiresPasswordChange ? 'Salvar nova senha' : 'Entrar'}</Text>
                          <Icon icon="lucide:arrow-right" width={15} height={15} />
                        </HStack>
                      )}
                    </Button>

                    {requiresPasswordChange && (
                      <Button
                        type="button"
                        variant="outline"
                        h="36px"
                        disabled={isLoading}
                        onClick={() => void signOut().catch(() => undefined)}
                        w="full"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        borderColor="border.subtle"
                        cursor="pointer"
                        rounded="sm"
                        _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                      >
                        Usar outra conta
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </chakra.form>
            </Stack>
          </Box>

          {/* Rodapé mínimo */}
          <Text
            textAlign="center"
            fontSize="10px"
            fontFamily="mono"
            fontVariantNumeric="tabular-nums"
            letterSpacing="0.1em"
            textTransform="uppercase"
            color="fg.muted"
          >
            © {new Date().getFullYear()} • {appName}
          </Text>
        </Stack>
      </Flex>
    </Flex>
  );
}
