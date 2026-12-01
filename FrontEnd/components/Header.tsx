'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge, Box, Button, Flex, HStack, IconButton, Separator, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/contexts/AuthContext';
import { FONT_SIZE_OPTIONS, useFontSize } from '@/contexts/FontSizeContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NavigationIcon } from '@/components/NavigationIcon';
import { findNavigationContext, navigationSections } from '@/config/navigation';

interface HeaderProps {
  onOpenMenu: () => void;
}

function obterIniciais(nome?: string) {
  if (!nome) return 'US';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function Header({ onOpenMenu }: HeaderProps) {
  const pathname = usePathname();
  const { user, permissions, signOut } = useAuth();
  const { fontSize, setFontSize } = useFontSize();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const context = findNavigationContext(pathname);
  const contextVisibleItems = context
    ? navigationSections(context.group)
        .flatMap((section) => section.items)
        .filter((item) => permissions?.includes(item.requiredPermission))
    : [];
  const hideGroupSegment = !!context && !context.subgroup && contextVisibleItems.length === 1;
  const accessLevel = user?.role_nome || user?.role_id || 'Usuário';

  const dataHoje = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        timeZone: 'America/Sao_Paulo',
      }).format(new Date());
    } catch {
      return '';
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setUserMenuOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <Box
      as="header"
      position="relative"
      zIndex={40}
      h={16}
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor="border.subtle"
      bg={{ base: 'rgba(255, 255, 255, 0.92)', _dark: 'rgba(15, 23, 42, 0.92)' }}
      backdropFilter="blur(8px)"
      px={{ base: 4, md: 6 }}
    >
      <Flex h="full" align="center" justify="space-between" gap={4}>
        {/* Lado Esquerdo: Menu Mobile + Contexto / Breadcrumb */}
        <Flex minW={0} align="center" gap={3}>
          <IconButton
            type="button"
            variant="outline"
            onClick={onOpenMenu}
            aria-label="Abrir menu principal"
            display={{ base: 'flex', md: 'none' }}
            h={10}
            w={10}
            flexShrink={0}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
          >
            <Icon icon="lucide:menu" width={19} height={19} />
          </IconButton>

          <Flex as="nav" aria-label="Localização atual" minW={0} align="center" gap={2.5}>
            <Flex
              display={{ base: 'none', sm: 'flex' }}
              w={8}
              h={8}
              rounded="lg"
              bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              borderWidth="1px"
              borderColor={{ base: 'blue.100', _dark: 'blue.900/60' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              {context?.item.icon ? (
                <NavigationIcon icon={context.item.icon} size={15} />
              ) : (
                <Icon icon="lucide:layout-dashboard" width={15} height={15} />
              )}
            </Flex>

            <HStack gap={1.5} fontSize="xs" color="fg.muted" minW={0}>
              {!hideGroupSegment && (
                <>
                  <Text truncate display={{ base: 'none', sm: 'block' }} fontWeight="medium">
                    {context?.group.title || 'Sistema'}
                  </Text>
                  <Box flexShrink={0} color="fg.muted" opacity={0.6} display={{ base: 'none', sm: 'inline-flex' }}>
                    <Icon icon="lucide:chevron-right" width={13} height={13} />
                  </Box>
                </>
              )}
              {context?.subgroup && (
                <>
                  <Text truncate display={{ base: 'none', lg: 'block' }} fontWeight="medium">
                    {context.subgroup.title}
                  </Text>
                  <Box flexShrink={0} color="fg.muted" opacity={0.6} display={{ base: 'none', lg: 'inline-flex' }}>
                    <Icon icon="lucide:chevron-right" width={13} height={13} />
                  </Box>
                </>
              )}
              <Badge
                rounded="lg"
                px={2.5}
                py={1}
                fontSize="xs"
                fontWeight="bold"
                textTransform="none"
                bg="bg.subtle"
                color="fg.primary"
                borderWidth="1px"
                borderColor="border.subtle"
                maxW={{ base: '200px', sm: '300px', md: 'none' }}
                truncate
              >
                {context?.item.name || 'Área de trabalho'}
              </Badge>
            </HStack>
          </Flex>
        </Flex>

        {/* Lado Direito: Data do Plantão + Tema + Menu do Usuário */}
        <HStack gap={2.5} ref={userMenuRef} flexShrink={0}>
          {dataHoje && (
            <HStack
              display={{ base: 'none', xl: 'inline-flex' }}
              gap={1.5}
              px={3}
              py={1.5}
              rounded="xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              textTransform="capitalize"
            >
              <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                <Icon icon="lucide:calendar" width={13} height={13} />
              </Box>
              <Text as="span">{dataHoje}</Text>
            </HStack>
          )}

          <ThemeToggle isExpanded={false} />

          <Box position="relative">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setUserMenuOpen((open) => !open)}
              aria-label="Abrir menu do usuário"
              aria-expanded={userMenuOpen}
              minH={10}
              h="auto"
              px={2}
              py={1.5}
              rounded="xl"
              borderWidth="1px"
              borderColor={userMenuOpen ? { base: 'blue.300', _dark: 'blue.700' } : 'border.subtle'}
              bg={userMenuOpen ? 'bg.subtle' : 'bg.surface'}
              _hover={{ bg: 'bg.subtle' }}
              _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '2px' }}
              transition="background-color 0.15s, border-color 0.15s"
            >
              <HStack gap={2.5}>
                <Flex
                  h={8}
                  w={8}
                  align="center"
                  justify="center"
                  rounded="lg"
                  bg={{ base: 'blue.600', _dark: 'blue.500' }}
                  fontSize="xs"
                  fontWeight="bold"
                  color="white"
                  flexShrink={0}
                >
                  {obterIniciais(user?.nome)}
                </Flex>
                <Box display={{ base: 'none', lg: 'block' }} textAlign="left" maxW="160px">
                  <Text fontSize="xs" fontWeight="bold" lineHeight="tight" color="fg.primary" truncate>
                    {user?.nome}
                  </Text>
                  <Text fontSize="10px" fontWeight="semibold" lineHeight="tight" color="fg.muted" mt={0.5} truncate>
                    {accessLevel}
                  </Text>
                </Box>
                <Box
                  display={{ base: 'none', lg: 'inline-flex' }}
                  color="fg.muted"
                  transform={userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)'}
                  transition="transform 0.2s"
                >
                  <Icon icon="lucide:chevron-down" width={15} height={15} />
                </Box>
              </HStack>
            </Button>

            {userMenuOpen && (
              <Box position="absolute" right={0} top="100%" zIndex={50} pt={2}>
                <Box
                  minW="250px"
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  overflow="hidden"
                  shadow="2xl"
                >
                  {/* Cabeçalho de Identidade do Usuário */}
                  <Flex align="center" gap={3} px={4} py={3.5} bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      h={9}
                      w={9}
                      align="center"
                      justify="center"
                      rounded="xl"
                      bg={{ base: 'blue.600', _dark: 'blue.500' }}
                      fontSize="xs"
                      fontWeight="bold"
                      color="white"
                      flexShrink={0}
                    >
                      {obterIniciais(user?.nome)}
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                        {user?.nome || 'Usuário'}
                      </Text>
                      <Badge
                        mt={0.5}
                        colorPalette="blue"
                        variant="subtle"
                        rounded="md"
                        px={1.5}
                        py={0}
                        fontSize="10px"
                        fontWeight="semibold"
                      >
                        {accessLevel}
                      </Badge>
                    </Box>
                  </Flex>

                  <Box p={1.5}>
                    <Box
                      asChild
                      display="flex"
                      minH={9}
                      alignItems="center"
                      gap={2.5}
                      px={3}
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                      transition="background-color 0.15s, color 0.15s"
                    >
                      <Link href="/minha-conta" onClick={() => setUserMenuOpen(false)}>
                        <Icon icon="lucide:user-circle" width={16} height={16} />
                        <span>Minha conta</span>
                      </Link>
                    </Box>
                  </Box>

                  <Separator borderColor="border.subtle" />

                  <Box px={4} py={3}>
                    <Text mb={2} fontSize="11px" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="wider">
                      Tamanho da fonte
                    </Text>
                    <Flex
                      rounded="xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      p={1}
                      gap={1}
                      role="group"
                      aria-label="Tamanho da fonte"
                    >
                      {FONT_SIZE_OPTIONS.map((option) => {
                        const isActive = fontSize === option.value;
                        return (
                          <Button
                            key={option.value}
                            type="button"
                            variant="ghost"
                            size="xs"
                            flex="1"
                            rounded="lg"
                            px={2}
                            py={1.5}
                            fontSize="xs"
                            fontWeight="bold"
                            onClick={() => setFontSize(option.value)}
                            aria-pressed={isActive}
                            bg={isActive ? { base: 'blue.600', _dark: 'blue.500' } : 'transparent'}
                            color={isActive ? 'white' : 'fg.secondary'}
                            _hover={{
                              color: isActive ? 'white' : 'fg.primary',
                              bg: isActive ? undefined : 'bg.surface',
                            }}
                          >
                            {option.label}
                          </Button>
                        );
                      })}
                    </Flex>
                  </Box>

                  <Separator borderColor="border.subtle" />

                  <Box p={1.5}>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={signOut}
                      minH={9}
                      w="full"
                      justifyContent="flex-start"
                      gap={2.5}
                      px={3}
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="semibold"
                      color={{ base: 'red.600', _dark: 'red.400' }}
                      _hover={{ bg: { base: 'red.50', _dark: 'red.950/40' } }}
                    >
                      <Icon icon="lucide:log-out" width={15} height={15} />
                      <span>Sair do sistema</span>
                    </Button>
                  </Box>
                </Box>
              </Box>
            )}
          </Box>
        </HStack>
      </Flex>
    </Box>
  );
}
