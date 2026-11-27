'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Button, Flex, HStack, IconButton, Separator, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/contexts/AuthContext';
import { FONT_SIZE_OPTIONS, useFontSize } from '@/contexts/FontSizeContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { findNavigationContext, navigationSections } from '@/config/navigation';

interface HeaderProps {
  onOpenMenu: () => void;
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

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setUserMenuOpen(false);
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
      bg={{ base: 'rgba(255, 255, 255, 0.95)', _dark: 'rgba(15, 23, 42, 0.95)' }}
      backdropFilter="blur(4px)"
      px={{ base: 4, md: 6 }}
    >
      <Flex h="full" align="center" justify="space-between" gap={4}>
        <Flex minW={0} align="center" gap={3}>
          <IconButton
            type="button"
            variant="ghost"
            onClick={onOpenMenu}
            aria-label="Abrir menu principal"
            display={{ base: 'flex', md: 'none' }}
            h={10}
            w={10}
            flexShrink={0}
            rounded="xl"
            color="fg.muted"
            _hover={{ bg: { base: '#f1f5f9', _dark: '#1e293b' } }}
          >
            <Icon icon="lucide:menu" width={20} height={20} />
          </IconButton>

          <Box as="nav" aria-label="Localização atual" minW={0}>
            <HStack gap={1.5} fontSize="xs" color="fg.muted">
              {!hideGroupSegment && (
                <>
                  <Text truncate>{context?.group.title || 'Sistema'}</Text>
                  <Box flexShrink={0} color="#94a3b8">
                    <Icon icon="lucide:chevron-right" width={14} height={14} />
                  </Box>
                </>
              )}
              {context?.subgroup && (
                <>
                  <Text truncate>{context.subgroup.title}</Text>
                  <Box flexShrink={0} color="#94a3b8">
                    <Icon icon="lucide:chevron-right" width={14} height={14} />
                  </Box>
                </>
              )}
              <Text truncate fontWeight="semibold" color="fg.primary">
                {context?.item.name || 'Área de trabalho'}
              </Text>
            </HStack>
          </Box>
        </Flex>

        <HStack gap={2} ref={userMenuRef}>
          <ThemeToggle isExpanded={false} />
          <Box position="relative">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setUserMenuOpen((open) => !open)}
              aria-label="Abrir menu do usuário"
              aria-expanded={userMenuOpen}
              minH={11}
              h="auto"
              px={2}
              py={1.5}
              rounded="xl"
              _hover={{ bg: { base: 'rgba(241, 245, 249, 0.8)', _dark: 'rgba(30, 41, 59, 0.7)' } }}
            >
              <HStack gap={2.5}>
                <Flex
                  h={9}
                  w={9}
                  align="center"
                  justify="center"
                  rounded="xl"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                  fontSize="xs"
                  fontWeight="bold"
                  color={{ base: 'blue.700', _dark: 'blue.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rgba(191, 219, 254, 0.7)', _dark: 'rgba(30, 64, 175, 0.5)' }}
                  flexShrink={0}
                >
                  {user?.nome?.charAt(0).toUpperCase() || 'U'}
                </Flex>
                <Box display={{ base: 'none', lg: 'block' }} textAlign="left">
                  <Text fontSize="xs" fontWeight="semibold" lineHeight="tight" color="fg.primary">
                    {user?.nome}
                  </Text>
                  <Text fontSize="11px" lineHeight="tight" color="fg.muted" mt={0.5}>
                    {accessLevel}
                  </Text>
                </Box>
                <Box display={{ base: 'none', lg: 'block' }} color="#94a3b8">
                  <Icon icon="lucide:chevron-down" width={16} height={16} />
                </Box>
              </HStack>
            </Button>

            {userMenuOpen && (
              <Box position="absolute" right={0} top="100%" zIndex={50} pt={2}>
                <Box
                  minW="230px"
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg={{ base: 'white', _dark: '#0f172a' }}
                  py={2}
                  shadow="xl"
                >
                  <Box
                    asChild
                    display="flex"
                    minH={10}
                    alignItems="center"
                    gap={2.5}
                    px={4}
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    _hover={{ bg: { base: 'rgba(241, 245, 249, 0.8)', _dark: 'rgba(30, 41, 59, 0.7)' } }}
                    transition="background 0.15s"
                  >
                    <Link href="/minha-conta" onClick={() => setUserMenuOpen(false)}>
                      <Icon icon="lucide:user-circle" width={16} height={16} />
                      <span>Minha conta</span>
                    </Link>
                  </Box>

                  <Separator my={1.5} borderColor="border.subtle" />

                  <Box px={4} py={2}>
                    <Text mb={2} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Tamanho da fonte
                    </Text>
                    <Flex
                      rounded="xl"
                      bg={{ base: '#f1f5f9', _dark: 'rgba(30, 41, 59, 0.7)' }}
                      p={1}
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
                            fontWeight="semibold"
                            onClick={() => setFontSize(option.value)}
                            aria-pressed={isActive}
                            bg={isActive ? { base: 'white', _dark: '#334155' } : 'transparent'}
                            color={
                              isActive
                                ? { base: 'blue.600', _dark: 'blue.400' }
                                : 'fg.muted'
                            }
                            shadow={isActive ? 'xs' : 'none'}
                            _hover={{
                              color: isActive ? undefined : 'fg.primary',
                              bg: isActive ? undefined : 'transparent',
                            }}
                          >
                            {option.label}
                          </Button>
                        );
                      })}
                    </Flex>
                  </Box>

                  <Separator my={1.5} borderColor="border.subtle" />

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={signOut}
                    minH={10}
                    w="full"
                    justifyContent="flex-start"
                    gap={2.5}
                    px={4}
                    rounded="none"
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'red.600', _dark: 'red.400' }}
                    _hover={{ bg: { base: 'red.50', _dark: 'rgba(69, 10, 10, 0.2)' } }}
                  >
                    <Icon icon="lucide:log-out" width={16} height={16} />
                    <span>Sair do sistema</span>
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
        </HStack>
      </Flex>
    </Box>
  );
}
