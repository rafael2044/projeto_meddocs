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
      position="relative"
    >
      {/* Linha sutil de identidade do tema no topo */}
      <Box h="3px" w="full" bg="brand.600" flexShrink={0} />

      {/* Controle discreto de tema claro/escuro */}
      <Flex justify="flex-end" px={{ base: 4, sm: 8 }} pt={5}>
        <Box>
          <ThemeToggle isExpanded={false} />
        </Box>
      </Flex>

      {/* Conteúdo centralizado — Single Column minimalista */}
      <Flex
        flex="1"
        align="center"
        justify="center"
        px={{ base: 4, sm: 6 }}
        py={{ base: 8, sm: 12 }}
      >
        <Stack w="full" maxW="400px" gap={7}>
          {/* Marca limpa acima do card */}
          <Flex direction="column" align="center" gap={2}>
            <Box
              px={4}
              py={2.5}
              rounded="2xl"
              bg={{ base: 'transparent', _dark: 'whiteAlpha.900' }}
            >
              <Image
                src={logoCompletaImg}
                alt={appName}
                width={220}
                height={42}
                style={{ objectFit: 'contain', height: 'auto' }}
                priority
              />
            </Box>
          </Flex>

          {/* Card minimalista */}
          <Box
            bg="bg.surface"
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            shadow="sm"
            p={{ base: 6, sm: 8 }}
          >
            <Stack gap={6}>
              {/* Cabeçalho tipográfico */}
              <Stack gap={1.5}>
                <Heading
                  as="h1"
                  fontSize="xl"
                  fontWeight="semibold"
                  color="fg.primary"
                  letterSpacing="-0.02em"
                >
                  {requiresPasswordChange ? 'Defina sua nova senha' : 'Entrar no sistema'}
                </Heading>
                <Text fontSize="sm" color="fg.muted" lineHeight="1.5">
                  {requiresPasswordChange
                    ? 'Sua senha atual é temporária. Escolha uma nova senha para continuar.'
                    : 'Informe suas credenciais para acessar o painel.'}
                </Text>
              </Stack>

              {/* Alertas de status */}
              {sessaoExpirada && (
                <HStack
                  role="alert"
                  p={3.5}
                  bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
                  rounded="xl"
                  align="flex-start"
                  gap={2.5}
                >
                  <Box color={{ base: 'amber.600', _dark: 'amber.400' }} flexShrink={0} mt="2px">
                    <Icon icon="lucide:clock-alert" width={16} height={16} />
                  </Box>
                  <Box>
                    <Text fontSize="xs" fontWeight="semibold" color={{ base: 'amber.900', _dark: 'amber.200' }}>
                      Sessão expirada
                    </Text>
                    <Text fontSize="xs" color={{ base: 'amber.800', _dark: 'amber.300' }} mt={0.5}>
                      Faça login novamente para continuar.
                    </Text>
                  </Box>
                </HStack>
              )}

              {error && (
                <HStack
                  role="alert"
                  p={3.5}
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                  rounded="xl"
                  align="flex-start"
                  gap={2.5}
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} mt="2px">
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text fontSize="xs" fontWeight="medium" color={{ base: 'rose.800', _dark: 'rose.200' }} lineHeight="1.5">
                    {error}
                  </Text>
                </HStack>
              )}

              {senhaDefinida && (
                <HStack
                  role="status"
                  p={3.5}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
                  rounded="xl"
                  align="center"
                  gap={2.5}
                >
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} flexShrink={0}>
                    <Icon icon="lucide:check-circle-2" width={16} height={16} />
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
                          fontSize="xs"
                          fontWeight="medium"
                          color="fg.secondary"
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
                          h="44px"
                          px={3.5}
                          fontSize="sm"
                          rounded="xl"
                          bg="bg.subtle"
                          borderColor="border.subtle"
                          color="fg.primary"
                          placeholder="Mínimo de 6 caracteres"
                          value={novaSenha}
                          onChange={(e) => setNovaSenha(e.target.value)}
                        />
                      </Box>

                      <Box>
                        <chakra.label
                          htmlFor="login-confirmar-senha"
                          display="block"
                          fontSize="xs"
                          fontWeight="medium"
                          color="fg.secondary"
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
                          h="44px"
                          px={3.5}
                          fontSize="sm"
                          rounded="xl"
                          bg="bg.subtle"
                          borderColor="border.subtle"
                          color="fg.primary"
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
                          fontSize="xs"
                          fontWeight="medium"
                          color="fg.secondary"
                          mb={1.5}
                        >
                          CPF ou e-mail
                        </chakra.label>
                        <Box position="relative">
                          <Flex
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:user" width={16} height={16} />
                          </Flex>
                          <Input
                            id="login-identificador"
                            type="text"
                            value={identificador}
                            onChange={(e) => setIdentificador(e.target.value)}
                            required
                            h="44px"
                            pl={10}
                            pr={3.5}
                            fontSize="sm"
                            rounded="xl"
                            bg="bg.subtle"
                            borderColor="border.subtle"
                            color="fg.primary"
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
                          fontSize="xs"
                          fontWeight="medium"
                          color="fg.secondary"
                          mb={1.5}
                        >
                          Senha
                        </chakra.label>
                        <Box position="relative">
                          <Flex
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:lock" width={16} height={16} />
                          </Flex>
                          <Input
                            id="login-senha"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            h="44px"
                            pl={10}
                            pr={11}
                            fontSize="sm"
                            rounded="xl"
                            bg="bg.subtle"
                            borderColor="border.subtle"
                            color="fg.primary"
                            placeholder="Digite sua senha"
                            autoComplete="current-password"
                          />
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="sm"
                            position="absolute"
                            right={1.5}
                            top="50%"
                            transform="translateY(-50%)"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                            color="fg.muted"
                            cursor="pointer"
                            rounded="lg"
                            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                          >
                            <Icon icon={showPassword ? 'lucide:eye-off' : 'lucide:eye'} width={16} height={16} />
                          </IconButton>
                        </Box>
                      </Box>
                    </>
                  )}

                  <Button
                    type="submit"
                    disabled={isLoading || isRestoring}
                    w="full"
                    h="44px"
                    mt={2}
                    rounded="xl"
                    colorPalette="brand"
                    bg="brand.600"
                    color="white"
                    fontWeight="semibold"
                    fontSize="sm"
                    cursor="pointer"
                    transition="background-color 0.15s ease, transform 0.1s ease"
                    _hover={{ bg: 'brand.700' }}
                    _active={{ transform: 'scale(0.99)' }}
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
                        <Icon icon="lucide:arrow-right" width={16} height={16} />
                      </HStack>
                    )}
                  </Button>

                  {requiresPasswordChange && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isLoading}
                      onClick={() => void signOut().catch(() => undefined)}
                      w="full"
                      fontWeight="medium"
                      color="fg.muted"
                      cursor="pointer"
                      rounded="xl"
                      _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                    >
                      Usar outra conta
                    </Button>
                  )}
                </Stack>
              </chakra.form>
            </Stack>
          </Box>

          {/* Rodapé discreto */}
          <HStack justify="center" gap={2} fontSize="xs" color="fg.muted">
            <Box w={1.5} h={1.5} bg="emerald.500" rounded="full" />
            <Text fontWeight="medium">{appName}</Text>
            <Text aria-hidden="true">•</Text>
            <Text>Sistema Hospitalar</Text>
            <Text aria-hidden="true">•</Text>
            <Text>© {new Date().getFullYear()}</Text>
          </HStack>
        </Stack>
      </Flex>
    </Flex>
  );
}
