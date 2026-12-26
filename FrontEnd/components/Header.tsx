'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '@/utils/apiError';
import { usePathname } from 'next/navigation';
import { Badge, Box, Button, Flex, HStack, IconButton, NativeSelect, chakra, Separator, Text } from '@chakra-ui/react';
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
  const { user, hasPermission, signOut, trocarCargo, trocandoCargo } = useAuth();
  const { fontSize, setFontSize } = useFontSize();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const context = findNavigationContext(pathname);
  const contextVisibleItems = context
    ? navigationSections(context.group)
        .flatMap((section) => section.items)
        .filter((item) => hasPermission(item.requiredPermission))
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
      h="56px"
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      color="fg.primary"
      px={{ base: 4, md: 6 }}
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <Flex h="full" align="center" justify="space-between" gap={4}>
        {/* Lado Esquerdo: Menu Mobile + Breadcrumb Editorial */}
        <Flex minW={0} align="center" gap={3}>
          <IconButton
            type="button"
            variant="outline"
            onClick={onOpenMenu}
            aria-label="Abrir menu principal"
            display={{ base: 'flex', md: 'none' }}
            h="36px"
            w="36px"
            minW="36px"
            flexShrink={0}
            rounded="sm"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary', borderColor: 'border.strong' }}
          >
            <Icon icon="lucide:menu" width={18} height={18} />
          </IconButton>

          <Flex as="nav" aria-label="Localização atual" minW={0} align="center" gap={2.5}>
            <Flex
              display={{ base: 'none', sm: 'flex' }}
              w="30px"
              h="30px"
              rounded="sm"
              bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              {context?.item.icon ? (
                <NavigationIcon icon={context.item.icon} size={14} />
              ) : (
                <Icon icon="lucide:layout-dashboard" width={14} height={14} />
              )}
            </Flex>

            <HStack gap={2} minW={0}>
              {!hideGroupSegment && (
                <>
                  <Text
                    truncate
                    display={{ base: 'none', sm: 'block' }}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.12em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    {context?.group.title || 'Sistema'}
                  </Text>
                  <Text
                    as="span"
                    display={{ base: 'none', sm: 'inline' }}
                    fontSize="11px"
                    fontFamily="mono"
                    color="fg.muted"
                    opacity={0.5}
                    aria-hidden="true"
                  >
                    /
                  </Text>
                </>
              )}
              {context?.subgroup && (
                <>
                  <Text
                    truncate
                    display={{ base: 'none', lg: 'block' }}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.12em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    {context.subgroup.title}
                  </Text>
                  <Text
                    as="span"
                    display={{ base: 'none', lg: 'inline' }}
                    fontSize="11px"
                    fontFamily="mono"
                    color="fg.muted"
                    opacity={0.5}
                    aria-hidden="true"
                  >
                    /
                  </Text>
                </>
              )}
              <Text
                fontSize="xs"
                fontWeight="700"
                color="fg.primary"
                letterSpacing="-0.01em"
                maxW={{ base: '190px', sm: '280px', md: 'none' }}
                truncate
              >
                {context?.item.name || 'Área de trabalho'}
              </Text>
            </HStack>
          </Flex>
        </Flex>

        {/* Lado Direito: Data + Tema + Menu do Usuário */}
        <HStack gap={2} ref={userMenuRef} flexShrink={0}>
          {dataHoje && (
            <HStack
              display={{ base: 'none', xl: 'inline-flex' }}
              gap={1.5}
              h="36px"
              px={3}
              rounded="sm"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              fontSize="11px"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              fontWeight="600"
              letterSpacing="0.04em"
              color="fg.secondary"
              textTransform="uppercase"
            >
              <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                <Icon icon="lucide:calendar" width={13} height={13} />
              </Box>
              <Text as="span">{dataHoje}</Text>
            </HStack>
          )}

          <Box
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="sm"
            bg="bg.surface"
          >
            <ThemeToggle isExpanded={false} />
          </Box>

          <Box position="relative">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setUserMenuOpen((open) => !open)}
              aria-label="Abrir menu do usuário"
              aria-expanded={userMenuOpen}
              h="36px"
              px={2}
              rounded="sm"
              borderWidth="1px"
              borderColor={userMenuOpen ? 'border.strong' : 'border.subtle'}
              bg={userMenuOpen ? 'bg.subtle' : 'bg.surface'}
              _hover={{ bg: 'bg.subtle', borderColor: 'border.strong' }}
              transition="background-color 0.15s, border-color 0.15s"
            >
              <HStack gap={2}>
                <Flex
                  h="26px"
                  w="26px"
                  align="center"
                  justify="center"
                  rounded="sm"
                  bg={{ base: 'brand.600', _dark: 'brand.500' }}
                  fontFamily="mono"
                  fontSize="11px"
                  fontWeight="700"
                  color="white"
                  flexShrink={0}
                >
                  {obterIniciais(user?.nome)}
                </Flex>
                <Box display={{ base: 'none', lg: 'block' }} textAlign="left" maxW="150px">
                  <Text fontSize="xs" fontWeight="600" lineHeight="1.15" color="fg.primary" truncate>
                    {user?.nome}
                  </Text>
                  <Text
                    fontSize="9px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    lineHeight="1.15"
                    color="fg.muted"
                    mt={0.5}
                    truncate
                  >
                    {accessLevel}
                  </Text>
                </Box>
                <Box
                  display={{ base: 'none', lg: 'inline-flex' }}
                  color="fg.muted"
                  transform={userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)'}
                  transition="transform 0.15s"
                >
                  <Icon icon="lucide:chevron-down" width={14} height={14} />
                </Box>
              </HStack>
            </Button>

            {userMenuOpen && (
              <Box position="absolute" right={0} top="100%" zIndex={50} pt={1.5}>
                <Box
                  minW="248px"
                  rounded="md"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  borderTopWidth="2.5px"
                  borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
                  bg="bg.surface"
                  overflow="hidden"
                  shadow="xl"
                >
                  {/* Cabeçalho de Identidade do Usuário */}
                  <Flex align="center" gap={3} px={4} py={3} bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      h="32px"
                      w="32px"
                      align="center"
                      justify="center"
                      rounded="sm"
                      bg={{ base: 'brand.600', _dark: 'brand.500' }}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="700"
                      color="white"
                      flexShrink={0}
                    >
                      {obterIniciais(user?.nome)}
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="xs" fontWeight="700" color="fg.primary" truncate>
                        {user?.nome || 'Usuário'}
                      </Text>
                      <Badge
                        mt={0.5}
                        rounded="sm"
                        px={1.5}
                        py={0}
                        fontFamily="mono"
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        textTransform="uppercase"
                        bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      >
                        {accessLevel}
                      </Badge>
                    </Box>
                  </Flex>

                  {user?.roles && user.roles.length > 1 && <Box px={4} pt={3} pb={2}>
                    <chakra.label htmlFor="header-cargo-ativo" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={2}>TROCAR CARGO</chakra.label>
                    <NativeSelect.Root disabled={trocandoCargo}><NativeSelect.Field id="header-cargo-ativo" h="36px" rounded="sm" bg="bg.surface" borderColor="border.subtle" fontSize="xs" value={user.role_id}
                      onChange={async (event) => {
                        const id = Number(event.target.value);
                        if (id === user.role_id) return;
                        try { await trocarCargo(id); setUserMenuOpen(false); toast.success('Cargo ativo atualizado.'); }
                        catch (error) { toast.error(getApiErrorMessage(error, 'Não foi possível trocar o cargo.')); }
                      }}>
                      {user.roles.map((cargo) => <option key={cargo.id} value={cargo.id}>{cargo.nome}{cargo.id === user.role_principal_id ? ' (principal)' : ''}</option>)}
                    </NativeSelect.Field><NativeSelect.Indicator /></NativeSelect.Root>
                    {trocandoCargo && <Text role="status" fontSize="xs" color="fg.muted" mt={1}>Atualizando permissões…</Text>}
                  </Box>}
                  <Box p={1.5}>
                    <Box
                      asChild
                      display="flex"
                      h="34px"
                      alignItems="center"
                      gap={2.5}
                      px={2.5}
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="medium"
                      color="fg.secondary"
                      _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                      transition="background-color 0.15s, color 0.15s"
                    >
                      <Link href="/minha-conta" onClick={() => setUserMenuOpen(false)}>
                        <Icon icon="lucide:user-circle" width={15} height={15} />
                        <span>Minha conta</span>
                      </Link>
                    </Box>
                  </Box>

                  <Separator borderColor="border.subtle" />

                  <Box px={4} py={3}>
                    <Text
                      mb={2}
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="0.1em"
                    >
                      Tamanho da fonte
                    </Text>
                    <Flex
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      p={0.5}
                      gap={0.5}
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
                            h="28px"
                            rounded="sm"
                            px={2}
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            onClick={() => setFontSize(option.value)}
                            aria-pressed={isActive}
                            bg={isActive ? { base: 'brand.600', _dark: 'brand.500' } : 'transparent'}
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
                      h="34px"
                      w="full"
                      justifyContent="flex-start"
                      gap={2.5}
                      px={2.5}
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="semibold"
                      color={{ base: 'rose.600', _dark: 'rose.400' }}
                      _hover={{ bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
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
