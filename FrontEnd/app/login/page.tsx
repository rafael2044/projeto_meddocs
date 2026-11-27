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
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/utils/apiError';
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

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'ClinicSmart';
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
      bg={{ base: '#f8fafc', _dark: '#020617' }}
      position="relative"
      overflow="hidden"
    >
      {/* Background Decorativo */}
      <Box position="absolute" inset="0" overflow="hidden" pointerEvents="none">
        <Box
          position="absolute"
          top="-20%"
          right="-10%"
          w="600px"
          h="600px"
          bgGradient="to-br"
          gradientFrom="color-mix(in srgb, var(--chakra-colors-brand-600) 20%, transparent)"
          gradientTo="color-mix(in srgb, var(--chakra-colors-brand-400) 5%, transparent)"
          rounded="full"
          filter="blur(100px)"
        />
        <Box
          position="absolute"
          bottom="-20%"
          left="-10%"
          w="600px"
          h="600px"
          bgGradient="to-tr"
          gradientFrom="color-mix(in srgb, var(--chakra-colors-brand-600) 10%, transparent)"
          gradientTo="color-mix(in srgb, var(--chakra-colors-brand-500) 5%, transparent)"
          rounded="full"
          filter="blur(100px)"
        />
        <Box
          position="absolute"
          top="40%"
          left="30%"
          w="300px"
          h="300px"
          bg="color-mix(in srgb, var(--chakra-colors-brand-500) 5%, transparent)"
          rounded="full"
          filter="blur(80px)"
        />
      </Box>

      {/* Grid Pattern sutil */}
      <Box
        position="absolute"
        inset="0"
        opacity={{ base: 0.015, _dark: 0.03 }}
        pointerEvents="none"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--chakra-colors-brand-500) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Lado Esquerdo - Branding (Desktop) */}
      <Flex
        display={{ base: 'none', lg: 'flex' }}
        flex="1"
        align="center"
        justify="center"
        p={16}
        position="relative"
      >
        <Stack maxW="lg" gap={8}>
          <Stack gap={4}>
            <HStack
              alignSelf="flex-start"
              gap={2}
              px={3}
              py={1.5}
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              rounded="full"
            >
              <Box w={2} h={2} bg="blue.600" rounded="full" />
              <Text fontSize="xs" fontWeight="semibold" color={{ base: 'blue.700', _dark: 'blue.400' }}>
                Sistema Hospitalar
              </Text>
            </HStack>

            <Heading
              as="h1"
              fontSize={{ base: '4xl', sm: '5xl' }}
              fontWeight="bold"
              color="fg.primary"
              lineHeight="1.15"
              letterSpacing="tight"
            >
              Gestão de Saúde
              <Box as="span" display="block" color={{ base: 'blue.600', _dark: 'blue.500' }} mt={1}>
                Inteligente
              </Box>
            </Heading>

            <Text fontSize="md" color="fg.secondary" fontWeight="normal" lineHeight="relaxed">
              Plataforma completa para gestão clínica e administrativa com segurança e eficiência.
            </Text>
          </Stack>

          <SimpleGrid columns={2} gap={3} pt={2}>
            <FeatureCard icon="lucide:shield-check" title="Seguro" description="Criptografia de ponta a ponta" />
            <FeatureCard icon="lucide:zap" title="Rápido" description="Performance otimizada" />
            <FeatureCard icon="lucide:users" title="Multi-usuário" description="Controle de acesso granular" />
            <FeatureCard icon="lucide:activity" title="Completo" description="Gestão clínica integrada" />
          </SimpleGrid>
        </Stack>
      </Flex>

      {/* Lado Direito - Formulário */}
      <Flex flex="1" align="center" justify="center" p={{ base: 4, sm: 8 }} position="relative" zIndex={10}>
        <Box w="full" maxW="440px">
          {/* Card de Login */}
          <Box
            bg={{ base: 'white', _dark: '#0f172a' }}
            rounded="2xl"
            shadow="xl"
            borderWidth="1px"
            borderColor="border.subtle"
            overflow="hidden"
          >
            {/* Header com gradiente */}
            <Box
              position="relative"
              px={8}
              pt={8}
              pb={7}
              bgGradient="to-br"
              gradientFrom="blue.600"
              gradientTo="blue.700"
            >
              <Box
                position="absolute"
                inset="0"
                opacity={0.1}
                style={{
                  backgroundImage: 'radial-gradient(circle at 70% 30%, white 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />
              <Flex position="relative" direction="column" align="center">
                <Box
                  bg="  rgba(255, 255, 255, 0.25)"
                  backdropFilter="blur(4px)"
                  p={3.5}
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="rgba(255, 255, 255, 0.2)"
                  mb={4}
                  shadow="sm"
                >
                  <Image
                    src={logoCompletaImg}
                    alt="Logo"
                    width={275}
                    height={50}
                    style={{ objectFit: 'contain'}}
                    priority
                  />
                </Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="white" letterSpacing="tight">
                  {requiresPasswordChange ? 'Defina sua nova senha' : 'Acesso ao Sistema'}
                </Heading>
                <Text fontSize="xs" fontWeight="medium" color="blue.100" mt={1}>
                  Gerenciamento Administrativo e Hospitalar
                </Text>
              </Flex>
            </Box>

            {/* Corpo do Formulário */}
            <Box px={7} py={7}>
              {sessaoExpirada && (
                <HStack
                  mb={5}
                  p={3.5}
                  bg={{ base: 'orange.50', _dark: 'rgba(120, 53, 15, 0.2)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'orange.200', _dark: 'rgba(146, 64, 14, 0.5)' }}
                  rounded="xl"
                  align="flex-start"
                  gap={3}
                >
                  <Box color="orange.500" flexShrink={0} mt={0.5}>
                    <Icon icon="lucide:alert-circle" width={20} height={20} />
                  </Box>
                  <Box>
                    <Text fontSize="xs" fontWeight="semibold" color={{ base: 'orange.800', _dark: 'orange.300' }}>
                      Sessão Expirada
                    </Text>
                    <Text fontSize="xs" color={{ base: 'orange.700', _dark: 'orange.400' }} mt={0.5}>
                      Refaça o login para continuar.
                    </Text>
                  </Box>
                </HStack>
              )}

              {error && (
                <HStack
                  mb={5}
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                  rounded="xl"
                  align="flex-start"
                  gap={3}
                >
                  <Box color="red.500" flexShrink={0} mt={0.5}>
                    <Icon icon="lucide:x-circle" width={20} height={20} />
                  </Box>
                  <Box>
                    <Text fontSize="xs" fontWeight="semibold" color={{ base: 'red.800', _dark: 'red.300' }}>
                      Erro de Autenticação
                    </Text>
                    <Text fontSize="xs" color={{ base: 'red.700', _dark: 'red.400' }} mt={0.5}>
                      {error}
                    </Text>
                  </Box>
                </HStack>
              )}

              {senhaDefinida && (
                <Text
                  role="status"
                  mb={4}
                  fontSize="xs"
                  fontWeight="semibold"
                  color={{ base: 'green.700', _dark: 'green.400' }}
                >
                  Senha definida com sucesso. Entre com sua nova senha.
                </Text>
              )}

              <Box as="form" onSubmit={handleLogin}>
                <Stack gap={4}>
                  {requiresPasswordChange ? (
                    <Stack gap={3.5}>
                      <Text fontSize="xs" color="fg.secondary">
                        Sua senha atual é temporária. Escolha uma nova senha para continuar.
                      </Text>
                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Nova senha
                        </Text>
                        <Input
                          autoFocus
                          required
                          minLength={6}
                          maxLength={72}
                          type="password"
                          autoComplete="new-password"
                          size="md"
                          px={3.5}
                          py={2}
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg={{ base: '#f8fafc', _dark: 'rgba(2, 6, 23, 0.5)' }}
                          color="fg.primary"
                          _focus={{
                            bg: { base: 'white', _dark: '#0f172a' },
                            borderColor: 'blue.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                          value={novaSenha}
                          onChange={(e) => setNovaSenha(e.target.value)}
                        />
                      </Box>
                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Confirme a nova senha
                        </Text>
                        <Input
                          required
                          minLength={6}
                          maxLength={72}
                          type="password"
                          autoComplete="new-password"
                          size="md"
                          px={3.5}
                          py={2}
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg={{ base: '#f8fafc', _dark: 'rgba(2, 6, 23, 0.5)' }}
                          color="fg.primary"
                          _focus={{
                            bg: { base: 'white', _dark: '#0f172a' },
                            borderColor: 'blue.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                          value={confirmacao}
                          onChange={(e) => setConfirmacao(e.target.value)}
                        />
                      </Box>
                    </Stack>
                  ) : (
                    <>
                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          CPF ou e-mail
                        </Text>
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
                            type="text"
                            value={identificador}
                            onChange={(e) => setIdentificador(e.target.value)}
                            required
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg={{ base: '#f8fafc', _dark: 'rgba(2, 6, 23, 0.5)' }}
                            color="fg.primary"
                            textTransform="lowercase"
                            _focus={{
                              bg: { base: 'white', _dark: '#0f172a' },
                              borderColor: 'blue.500',
                              boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                            }}
                            placeholder="Seu CPF ou e-mail"
                            autoComplete="username"
                            autoCapitalize="none"
                          />
                        </Box>
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Senha
                        </Text>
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
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            pl={10}
                            pr={11}
                            py={2.5}
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg={{ base: '#f8fafc', _dark: 'rgba(2, 6, 23, 0.5)' }}
                            color="fg.primary"
                            _focus={{
                              bg: { base: 'white', _dark: '#0f172a' },
                              borderColor: 'blue.500',
                              boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                            }}
                            placeholder="••••••••••••"
                            autoComplete="current-password"
                          />
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            position="absolute"
                            right={2}
                            top="50%"
                            transform="translateY(-50%)"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                            color="fg.muted"
                            _hover={{ color: 'fg.primary', bg: 'transparent' }}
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
                    py={2.5}
                    px={4}
                    mt={1}
                    rounded="xl"
                    bg={isLoading || isRestoring ? 'blue.400' : 'blue.600'}
                    color="white"
                    fontWeight="semibold"
                    fontSize="xs"
                    _hover={{ bg: isLoading || isRestoring ? 'blue.400' : 'blue.700' }}
                    _active={{ transform: 'scale(0.98)' }}
                  >
                    {isLoading ? (
                      <HStack gap={2}>
                        <Spinner size="xs" color="white" />
                        <Text>{requiresPasswordChange ? 'Salvando senha...' : 'Autenticando...'}</Text>
                      </HStack>
                    ) : (
                      <HStack gap={2}>
                        <Icon icon="lucide:log-in" width={16} height={16} />
                        <Text>{requiresPasswordChange ? 'Salvar nova senha' : 'Entrar no Sistema'}</Text>
                      </HStack>
                    )}
                  </Button>

                  {requiresPasswordChange && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={isLoading}
                      onClick={() => void signOut().catch(() => undefined)}
                      w="full"
                      fontWeight="semibold"
                      color="fg.muted"
                      _hover={{ color: 'blue.600', bg: 'transparent' }}
                    >
                      Usar outra conta
                    </Button>
                  )}
                </Stack>
              </Box>
            </Box>

            {/* Rodapé */}
            <Box
              px={7}
              py={4}
              bg={{ base: '#f8fafc', _dark: 'rgba(2, 6, 23, 0.4)' }}
              borderTopWidth="1px"
              borderColor="border.subtle"
            >
              <HStack justify="center" gap={2}>
                <Box w={1.5} h={1.5} bg="green.500" rounded="full" />
                <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                  <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                    {appName}
                  </Box>{' '}
                  • Sistema Hospitalar
                </Text>
              </HStack>
            </Box>
          </Box>

          {/* Versão */}
          <Text textAlign="center" mt={5} fontSize="xs" fontWeight="medium" color="fg.muted">
            v1.0.0 • © {new Date().getFullYear()}
          </Text>
        </Box>
      </Flex>
    </Flex>
  );
}

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <HStack
      align="flex-start"
      gap={3}
      p={3.5}
      bg={{ base: 'white', _dark: '#0f172a' }}
      rounded="xl"
      borderWidth="1px"
      borderColor="border.subtle"
      shadow="xs"
    >
      <Box
        p={2}
        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
        rounded="xl"
        flexShrink={0}
        color={{ base: 'blue.600', _dark: 'blue.400' }}
      >
        <Icon icon={icon} width={16} height={16} />
      </Box>
      <Box>
        <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
          {title}
        </Text>
        <Text fontSize="xs" color="fg.muted" mt={0.5}>
          {description}
        </Text>
      </Box>
    </HStack>
  );
}
