'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Button, Flex, Heading, HStack, IconButton, Separator, Stack, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import Image from 'next/image';
import logoImg from '@/public/logo.png';
import { useAuth } from '@/contexts/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NavigationIcon } from '@/components/NavigationIcon';
import { findNavigationContext, navigationGroups, navigationSections } from '@/config/navigation';
import type { NavigationItem } from '@/config/navigation';

interface SidebarProps {
  isExpanded: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onToggleExpanded: () => void;
}

interface SidebarItemProps {
  item: NavigationItem;
  isActive: boolean;
  isWide: boolean;
  indented?: boolean;
  onNavigate: () => void;
}

interface FlyoutMenu {
  title: string;
  icon: string;
  items: NavigationItem[];
  offsetY: number;
  maxHeight: number;
}

function SidebarItem({ item, isActive, isWide, indented = false, onNavigate }: SidebarItemProps) {
  const activeStyle = isActive
    ? {
        bg: 'blue.600',
        color: 'white',
        fontWeight: 'semibold',
        shadow: 'sm',
      }
    : {
        bg: 'transparent',
        color: { base: '#475569', _dark: '#94a3b8' },
        fontWeight: 'medium',
        _hover: {
          bg: { base: 'rgba(241, 245, 249, 0.8)', _dark: 'rgba(30, 41, 59, 0.7)' },
          color: { base: '#0f172a', _dark: 'white' },
        },
      };

  if (!isWide) {
    return (
      <Box
        asChild
        display="flex"
        alignItems="center"
        justifyContent="center"
        rounded="xl"
        py={2.5}
        transition="all 0.15s"
        {...activeStyle}
      >
        <Link
          href={item.path}
          onClick={onNavigate}
          title={item.name}
          aria-current={isActive ? 'page' : undefined}
        >
          <NavigationIcon icon={item.icon} size={18} />
        </Link>
      </Box>
    );
  }

  return (
    <Box
      asChild
      display="flex"
      alignItems="center"
      gap={3}
      overflow="hidden"
      rounded="xl"
      px={3}
      ml={indented ? 5 : 0}
      py={indented ? 1.5 : 2}
      transition="all 0.15s"
      {...activeStyle}
    >
      <Link
        href={item.path}
        onClick={onNavigate}
        title={item.name}
        aria-current={isActive ? 'page' : undefined}
      >
        <NavigationIcon icon={item.icon} size={indented ? 14 : 16} />
        <Text truncate fontSize="0.8125rem" lineHeight="tight">
          {item.name}
        </Text>
      </Link>
    </Box>
  );
}

function SubgroupButton({
  section,
  open,
  active,
  onToggle,
}: {
  section: { title: string; icon: string };
  open: boolean;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      aria-expanded={open}
      onClick={onToggle}
      w="full"
      h="auto"
      justifyContent="flex-start"
      gap={3}
      rounded="xl"
      px={3}
      py={2}
      fontSize="0.8125rem"
      fontWeight={active ? 'semibold' : 'medium'}
      color={
        active
          ? { base: 'blue.600', _dark: 'blue.400' }
          : { base: '#475569', _dark: '#94a3b8' }
      }
      _hover={{
        bg: { base: 'rgba(241, 245, 249, 0.8)', _dark: 'rgba(30, 41, 59, 0.7)' },
        color: active ? undefined : { base: '#0f172a', _dark: 'white' },
      }}
    >
      <NavigationIcon icon={section.icon} size={16} />
      <Text flex="1" textAlign="left" truncate>
        {section.title}
      </Text>
      <Box
        flexShrink={0}
        transition="transform 0.2s"
        transform={open ? 'rotate(90deg)' : 'rotate(0deg)'}
      >
        <Icon icon="lucide:chevron-right" width={14} height={14} />
      </Box>
    </Button>
  );
}

export function Sidebar({ isExpanded, isOpenMobile, onCloseMobile, onToggleExpanded }: SidebarProps) {
  const pathname = usePathname();
  const activePath = findNavigationContext(pathname)?.item.path;
  const { permissions } = useAuth();

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'Meddocs';

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [flyout, setFlyout] = useState<FlyoutMenu | null>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggleGroup = (groupName: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const clearHideTimeout = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  };

  const showFlyout = (group: { title: string; icon: string }, items: NavigationItem[], trigger: HTMLElement) => {
    clearHideTimeout();
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = 44 + items.length * 36;
    const maxTop = window.innerHeight - 16 - estimatedHeight;
    const top = rect.top > maxTop ? Math.max(16, maxTop) : rect.top;
    setFlyout({
      title: group.title,
      icon: group.icon,
      items,
      offsetY: top - rect.top,
      maxHeight: window.innerHeight - 16 - top,
    });
  };

  const scheduleHideFlyout = () => {
    clearHideTimeout();
    hideTimeoutRef.current = setTimeout(() => setFlyout(null), 150);
  };

  const handleLinkClick = () => {
    clearHideTimeout();
    setFlyout(null);
    if (onCloseMobile) onCloseMobile();
  };

  useEffect(() => {
    const context = findNavigationContext(pathname);
    if (context) {
      setOpenGroups((current) => ({
        ...current,
        [context.group.title]: true,
        ...(context.subgroup && { [`${context.group.title}/${context.subgroup.title}`]: true }),
      }));
    }
  }, [pathname]);

  useEffect(() => {
    setFlyout(null);
  }, [isExpanded, isOpenMobile]);

  useEffect(() => () => clearHideTimeout(), []);

  const isWide = isExpanded || isOpenMobile;

  const isItemActive = (item: NavigationItem) => activePath === item.path;

  return (
    <>
      {/* Backdrop para Mobile */}
      {isOpenMobile && (
        <Box
          position="fixed"
          inset="0"
          bg="rgba(15, 23, 42, 0.6)"
          backdropFilter="blur(4px)"
          zIndex={100}
          display={{ base: 'block', md: 'none' }}
          onClick={onCloseMobile}
        />
      )}

      <Flex
        as="aside"
        direction="column"
        h="100vh"
        transition="all 0.3s"
        borderRightWidth="1px"
        borderColor="border.subtle"
        overflow={isWide ? 'hidden' : 'visible'}
        bg={{ base: 'white', _dark: '#0f172a' }}
        color={{ base: '#475569', _dark: '#cbd5e1' }}
        position={{ base: 'fixed', md: isOpenMobile ? 'fixed' : 'relative' }}
        insetY={0}
        left={0}
        zIndex={isOpenMobile ? 101 : flyout ? 60 : 20}
        w={isOpenMobile ? '18rem' : isWide ? '18rem' : '6.25rem'}
        transform={{
          base: isOpenMobile ? 'translateX(0)' : 'translateX(-100%)',
          md: 'translateX(0)',
        }}
        shadow={isOpenMobile ? '2xl' : 'none'}
      >
        {/* Cabeçalho da Sidebar */}
        <Flex
          minH={16}
          flexShrink={0}
          direction={isWide ? 'row' : 'column'}
          align="center"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          transition="all 0.3s"
          px={isWide ? 4 : 2}
          py={isWide ? 0 : 2.5}
          gap={isWide ? 0 : 2}
          justify={isWide ? 'space-between' : 'center'}
        >
          {isWide && (
            <HStack gap={2.5} overflow="hidden">
              <Image
                src={logoImg}
                alt="Logo"
                width={30}
                height={30}
                style={{ objectFit: 'contain' }}
                priority
              />
              <Heading
                as="h1"
                color="fg.primary"
                fontWeight="bold"
                fontSize="0.9375rem"
                letterSpacing="tight"
                lineHeight="none"
                whiteSpace="nowrap"
              >
                {appName}
              </Heading>
            </HStack>
          )}

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={onToggleExpanded}
            aria-label={isExpanded ? 'Recolher menu lateral' : 'Expandir menu lateral'}
            aria-pressed={!isExpanded}
            title={isExpanded ? 'Recolher menu lateral' : 'Expandir menu lateral'}
            display={{ base: 'none', md: 'flex' }}
            rounded="xl"
            color={{ base: '#94a3b8', _dark: '#64748b' }}
            _hover={{
              bg: { base: '#f1f5f9', _dark: '#1e293b' },
              color: { base: 'blue.600', _dark: 'white' },
            }}
          >
            <Icon icon={isExpanded ? 'lucide:chevron-left' : 'lucide:menu'} width={16} height={16} />
          </IconButton>

          {!isWide && (
            <Image
              src={logoImg}
              alt="Logo"
              width={30}
              height={30}
              style={{ objectFit: 'contain' }}
              priority
            />
          )}

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
            display={{ base: 'flex', md: 'none' }}
            rounded="xl"
            bg={{ base: '#f1f5f9', _dark: '#1e293b' }}
            color="fg.muted"
            _hover={{ color: 'red.500' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Navegação */}
        <Flex
          as="nav"
          minH={0}
          flex="1"
          direction="column"
          px={3}
          py={4}
          overflowY={isWide ? 'auto' : 'visible'}
          overflowX={isWide ? 'hidden' : 'visible'}
          className="custom-scrollbar"
        >
          {navigationGroups.map((group) => {
            const sections = navigationSections(group)
              .map((section) => ({
                ...section,
                isSubgroup: section !== group,
                items: section.items.filter((item) => permissions?.includes(item.requiredPermission)),
              }))
              .filter((section) => section.items.length);
            const rotasPermitidas = sections.flatMap((section) => section.items);

            if (rotasPermitidas.length === 0) return null;

            const hasActiveChild = rotasPermitidas.some(isItemActive);
            const pinProps = group.pinToBottom
              ? { mt: 'auto', borderTopWidth: '1px', borderColor: 'border.subtle', pt: 2 }
              : { py: 0.5 };

            /* Modo recolhido: ícone do grupo com menu flutuante */
            if (!isWide) {
              if (!group.subgroups && rotasPermitidas.length === 1) {
                return (
                  <Box key={group.title} py={0.5}>
                    <SidebarItem
                      item={rotasPermitidas[0]}
                      isActive={hasActiveChild}
                      isWide={false}
                      onNavigate={handleLinkClick}
                    />
                  </Box>
                );
              }

              const isFlyoutOpen = flyout?.title === group.title;

              return (
                <Box
                  key={group.title}
                  position="relative"
                  {...pinProps}
                  onMouseLeave={scheduleHideFlyout}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) scheduleHideFlyout();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      clearHideTimeout();
                      setFlyout(null);
                    }
                  }}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    onMouseEnter={(e) => showFlyout(group, rotasPermitidas, e.currentTarget)}
                    onFocus={(e) => showFlyout(group, rotasPermitidas, e.currentTarget)}
                    onClick={(e) =>
                      isFlyoutOpen ? setFlyout(null) : showFlyout(group, rotasPermitidas, e.currentTarget)
                    }
                    aria-haspopup="true"
                    aria-expanded={isFlyoutOpen}
                    aria-label={group.title}
                    title={group.title}
                    w="full"
                    h="auto"
                    py={2.5}
                    rounded="xl"
                    bg={
                      isFlyoutOpen || hasActiveChild
                        ? { base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.3)' }
                        : 'transparent'
                    }
                    color={
                      isFlyoutOpen || hasActiveChild
                        ? { base: 'blue.600', _dark: 'blue.400' }
                        : { base: '#64748b', _dark: '#94a3b8' }
                    }
                    _hover={{
                      bg: { base: 'rgba(241, 245, 249, 0.8)', _dark: 'rgba(30, 41, 59, 0.7)' },
                      color: { base: 'blue.600', _dark: 'white' },
                    }}
                  >
                    <NavigationIcon icon={group.icon} size={18} />
                  </Button>

                  {isFlyoutOpen && (
                    <Box
                      onMouseEnter={clearHideTimeout}
                      style={{ top: flyout.offsetY, maxHeight: flyout.maxHeight }}
                      position="absolute"
                      left="100%"
                      zIndex={50}
                      ml={2}
                      w="14rem"
                      overflowY="auto"
                      rounded="2xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: '#0f172a' }}
                      p={2}
                      shadow="xl"
                    >
                      <HStack gap={2.5} px={2.5} pb={2} pt={1.5}>
                        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} flexShrink={0}>
                          <NavigationIcon icon={group.icon} size={16} />
                        </Box>
                        <Text truncate fontSize="xs" fontWeight="semibold" color="fg.primary">
                          {group.title}
                        </Text>
                      </HStack>
                      <Separator mx={1.5} borderColor="border.subtle" />
                      <Stack mt={1} gap={0.5}>
                        {sections.map((section) => {
                          const key = `${group.title}/${section.title}`;
                          const open = !section.isSubgroup || !!openGroups[key];
                          return (
                            <Box key={key}>
                              {section.isSubgroup && (
                                <SubgroupButton
                                  section={section}
                                  open={open}
                                  active={section.items.some(isItemActive)}
                                  onToggle={() => toggleGroup(key)}
                                />
                              )}
                              {open &&
                                section.items.map((item) => (
                                  <SidebarItem
                                    key={item.path}
                                    item={item}
                                    isActive={isItemActive(item)}
                                    isWide
                                    indented={section.isSubgroup}
                                    onNavigate={handleLinkClick}
                                  />
                                ))}
                            </Box>
                          );
                        })}
                      </Stack>
                    </Box>
                  )}
                </Box>
              );
            }

            /* Grupo com um único item: vira um link direto */
            if (!group.subgroups && rotasPermitidas.length === 1) {
              const item = rotasPermitidas[0];
              return (
                <Box key={group.title} py={0.5}>
                  <SidebarItem
                    item={item}
                    isActive={isItemActive(item)}
                    isWide
                    onNavigate={handleLinkClick}
                  />
                </Box>
              );
            }

            const isGroupOpen = !!openGroups[group.title];

            return (
              <Box key={group.title} {...pinProps}>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => toggleGroup(group.title)}
                  aria-expanded={isGroupOpen}
                  w="full"
                  h="auto"
                  justifyContent="flex-start"
                  gap={3}
                  rounded="xl"
                  px={3}
                  py={2}
                  color={
                    hasActiveChild
                      ? { base: 'blue.600', _dark: 'blue.400' }
                      : { base: '#475569', _dark: '#94a3b8' }
                  }
                  _hover={{
                    bg: { base: 'rgba(241, 245, 249, 0.8)', _dark: 'rgba(30, 41, 59, 0.7)' },
                    color: hasActiveChild ? undefined : { base: '#0f172a', _dark: 'white' },
                  }}
                >
                  <NavigationIcon icon={group.icon} size={16} />
                  <Text
                    flex="1"
                    truncate
                    textAlign="left"
                    fontSize="0.8125rem"
                    lineHeight="tight"
                    fontWeight={hasActiveChild ? 'semibold' : 'medium'}
                  >
                    {group.title}
                  </Text>
                  <Box
                    flexShrink={0}
                    transition="transform 0.2s"
                    transform={isGroupOpen ? 'rotate(90deg)' : 'rotate(0deg)'}
                  >
                    <Icon icon="lucide:chevron-right" width={14} height={14} />
                  </Box>
                </Button>

                {isGroupOpen && (
                  <Stack mt={0.5} gap={0.5}>
                    {sections.map((section) => {
                      const key = `${group.title}/${section.title}`;
                      const open = !section.isSubgroup || !!openGroups[key];
                      const active = section.items.some(isItemActive);
                      return (
                        <Box key={key}>
                          {section.isSubgroup && (
                            <Box ml={4}>
                              <SubgroupButton
                                section={section}
                                open={open}
                                active={active}
                                onToggle={() => toggleGroup(key)}
                              />
                            </Box>
                          )}
                          {open && (
                            <Box pl={section.isSubgroup ? 4 : 0}>
                              {section.items.map((item) => (
                                <SidebarItem
                                  key={item.path}
                                  item={item}
                                  isActive={isItemActive(item)}
                                  isWide
                                  indented
                                  onNavigate={handleLinkClick}
                                />
                              ))}
                            </Box>
                          )}
                        </Box>
                      );
                    })}
                  </Stack>
                )}
              </Box>
            );
          })}
        </Flex>

        {/* Rodapé com alternância de tema */}
        <Flex
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
          p={3}
          direction="column"
          align={!isWide ? 'center' : 'stretch'}
        >
          <ThemeToggle isExpanded={isWide} />
        </Flex>
      </Flex>
    </>
  );
}
