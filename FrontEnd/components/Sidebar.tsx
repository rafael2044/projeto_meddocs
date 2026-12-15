'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Box,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Separator,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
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

interface FilteredSection {
  title: string;
  icon: string;
  items: NavigationItem[];
  isSubgroup: boolean;
}

interface FlyoutState {
  groupTitle: string;
  groupIcon: string;
  sections: FilteredSection[];
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

interface SubFlyoutState {
  key: string;
  title: string;
  icon: string;
  items: NavigationItem[];
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

interface SidebarLinkRowProps {
  item: NavigationItem;
  isActive: boolean;
  isWide: boolean;
  indented?: boolean;
  onNavigate: () => void;
}

function SidebarLinkRow({
  item,
  isActive,
  isWide,
  indented = false,
  onNavigate,
}: SidebarLinkRowProps) {
  return (
    <Box
      asChild
      position="relative"
      display="flex"
      alignItems="center"
      justifyContent={isWide ? 'flex-start' : 'center'}
      gap={3}
      w="full"
      px={isWide ? (indented ? 8 : 5) : 0}
      py={2.5}
      bg={isActive ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'transparent'}
      color={isActive ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
      fontWeight={isActive ? 'semibold' : 'medium'}
      transition="background 0.15s, color 0.15s"
      _hover={{
        bg: isActive
          ? { base: 'brand.50/70', _dark: 'brand.950/35' }
          : { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
        color: isActive ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.primary',
      }}
    >
      <Link
        href={item.path}
        onClick={onNavigate}
        title={item.name}
        aria-current={isActive ? 'page' : undefined}
      >
        {isActive && (
          <Box
            position="absolute"
            left={0}
            top={0}
            bottom={0}
            w="3px"
            bg={{ base: 'brand.600', _dark: 'brand.400' }}
          />
        )}
        <Box
          flexShrink={0}
          display="inline-flex"
          color={isActive ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
        >
          <NavigationIcon icon={item.icon} size={isWide ? (indented ? 15 : 17) : 19} />
        </Box>
        {isWide && (
          <Text truncate fontSize="0.8125rem" lineHeight="tight">
            {item.name}
          </Text>
        )}
      </Link>
    </Box>
  );
}

function FlyoutLinkRow({
  item,
  isActive,
  onNavigate,
}: {
  item: NavigationItem;
  isActive: boolean;
  onNavigate: () => void;
}) {
  return (
    <Box
      asChild
      position="relative"
      display="flex"
      alignItems="center"
      gap={2.5}
      w="full"
      px={4}
      py={2.5}
      bg={isActive ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'transparent'}
      color={isActive ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
      fontWeight={isActive ? 'semibold' : 'medium'}
      transition="background 0.15s, color 0.15s"
      _hover={{
        bg: isActive
          ? { base: 'brand.50/70', _dark: 'brand.950/35' }
          : { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
        color: isActive ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.primary',
      }}
    >
      <Link
        href={item.path}
        onClick={onNavigate}
        title={item.name}
        aria-current={isActive ? 'page' : undefined}
      >
        {isActive && (
          <Box
            position="absolute"
            left={0}
            top={0}
            bottom={0}
            w="3px"
            bg={{ base: 'brand.600', _dark: 'brand.400' }}
          />
        )}
        <Box
          flexShrink={0}
          display="inline-flex"
          color={isActive ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
        >
          <NavigationIcon icon={item.icon} size={15} />
        </Box>
        <Text truncate fontSize="0.8125rem" lineHeight="tight">
          {item.name}
        </Text>
      </Link>
    </Box>
  );
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function measureFlyoutWidth(
  entries: { text: string; hasChevron?: boolean }[],
  trigger?: HTMLElement,
): number {
  const minWidth = 200;
  const maxWidth =
    typeof window !== 'undefined' ? Math.min(440, window.innerWidth - 24) : 440;

  let ctx: CanvasRenderingContext2D | null = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d');
    if (ctx) {
      const fontFamily =
        trigger && typeof window !== 'undefined'
          ? window.getComputedStyle(trigger).fontFamily
          : 'sans-serif';
      ctx.font = `600 13px ${fontFamily}`;
    }
  }

  let widest = minWidth;
  for (const entry of entries) {
    const textWidth = ctx ? ctx.measureText(entry.text).width : entry.text.length * 7.6;
    // px={4} (32) + icon (15) + gap (10) + folga/scrollbar (18) + chevron opcional (23)
    const rowWidth = Math.ceil(textWidth + 75 + (entry.hasChevron ? 23 : 0));
    if (rowWidth > widest) widest = rowWidth;
  }

  return Math.max(minWidth, Math.min(widest, maxWidth));
}

export function Sidebar({
  isExpanded,
  isOpenMobile,
  onCloseMobile,
  onToggleExpanded,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const activePath = findNavigationContext(pathname)?.item.path;
  const { hasPermission } = useAuth();

  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'Meddocs';

  const [openMobileGroups, setOpenMobileGroups] = useState<Record<string, boolean>>({});
  const [flyout, setFlyout] = useState<FlyoutState | null>(null);
  const [subFlyout, setSubFlyout] = useState<SubFlyoutState | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const shouldFocusSearchRef = useRef(false);

  const isWide = isExpanded || isOpenMobile;
  const isItemActive = (item: NavigationItem) => activePath === item.path;

  const searchableItems = useMemo(() => {
    const lista: { item: NavigationItem; breadcrumb: string; searchKey: string }[] = [];
    for (const group of navigationGroups) {
      for (const section of navigationSections(group)) {
        const isSubgroup = section !== group;
        const breadcrumb = isSubgroup ? `${group.title} › ${section.title}` : group.title;
        for (const item of section.items) {
          if (!hasPermission(item.requiredPermission)) continue;
          lista.push({
            item,
            breadcrumb,
            searchKey: normalizeSearchText(`${item.name} ${group.title} ${isSubgroup ? section.title : ''}`),
          });
        }
      }
    }
    return lista;
  }, [hasPermission]);

  const normalizedQuery = normalizeSearchText(searchTerm);
  const isSearching = normalizedQuery.length > 0;
  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return searchableItems.filter((entry) => entry.searchKey.includes(normalizedQuery));
  }, [searchableItems, normalizedQuery]);

  const clearHideTimeout = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  };

  const closeAllFlyouts = () => {
    clearHideTimeout();
    setFlyout(null);
    setSubFlyout(null);
  };

  const scheduleHideFlyout = () => {
    clearHideTimeout();
    hideTimeoutRef.current = setTimeout(() => {
      setFlyout(null);
      setSubFlyout(null);
    }, 180);
  };

  const openGroupFlyout = (
    group: { title: string; icon: string },
    sections: FilteredSection[],
    trigger: HTMLElement,
  ) => {
    clearHideTimeout();
    const rect = trigger.getBoundingClientRect();
    const directCount = sections
      .filter((s) => !s.isSubgroup)
      .reduce((acc, s) => acc + s.items.length, 0);
    const subgroupCount = sections.filter((s) => s.isSubgroup).length;
    const totalRows = directCount + subgroupCount;
    const estimatedHeight = 20 + totalRows * 40 + (directCount > 0 && subgroupCount > 0 ? 12 : 0);
    const maxTop = window.innerHeight - 16 - estimatedHeight;
    const top = Math.max(12, Math.min(rect.top, maxTop));

    const entries: { text: string; hasChevron?: boolean }[] = [];
    if (!isWide) {
      entries.push({ text: group.title });
    }
    for (const section of sections) {
      if (section.isSubgroup) {
        entries.push({ text: section.title, hasChevron: true });
      } else {
        for (const item of section.items) {
          entries.push({ text: item.name });
        }
      }
    }
    const width = measureFlyoutWidth(entries, trigger);

    setFlyout({
      groupTitle: group.title,
      groupIcon: group.icon,
      sections,
      top,
      left: rect.right + 4,
      width,
      maxHeight: window.innerHeight - top - 16,
    });
    setSubFlyout(null);
  };

  const openSubgroupFlyout = (
    groupTitle: string,
    section: FilteredSection,
    trigger: HTMLElement,
  ) => {
    clearHideTimeout();
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = 16 + section.items.length * 40;
    const maxTop = window.innerHeight - 16 - estimatedHeight;
    const top = Math.max(12, Math.min(rect.top, maxTop));
    const subWidth = measureFlyoutWidth(
      section.items.map((item) => ({ text: item.name })),
      trigger,
    );
    const fitsRight = rect.right + 6 + subWidth <= window.innerWidth - 12;
    const left = fitsRight ? rect.right + 4 : Math.max(12, rect.left - subWidth - 4);

    setSubFlyout({
      key: `${groupTitle}/${section.title}`,
      title: section.title,
      icon: section.icon,
      items: section.items,
      top,
      left,
      width: subWidth,
      maxHeight: window.innerHeight - top - 16,
    });
  };

  const toggleMobileGroup = (key: string) => {
    setOpenMobileGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLinkClick = () => {
    closeAllFlyouts();
    setSearchTerm('');
    if (onCloseMobile) onCloseMobile();
  };

  useEffect(() => {
    if (isWide && shouldFocusSearchRef.current) {
      shouldFocusSearchRef.current = false;
      searchInputRef.current?.focus();
    }
    if (!isWide) {
      setSearchTerm('');
    }
  }, [isWide]);

  useEffect(() => {
    const context = findNavigationContext(pathname);
    if (context) {
      setOpenMobileGroups((current) => ({
        ...current,
        [context.group.title]: true,
        ...(context.subgroup && {
          [`${context.group.title}/${context.subgroup.title}`]: true,
        }),
      }));
    }
  }, [pathname]);

  useEffect(() => {
    closeAllFlyouts();
  }, [isExpanded, isOpenMobile, pathname]);

  useEffect(() => () => clearHideTimeout(), []);

  return (
    <>
      {/* Backdrop para Mobile */}
      {isOpenMobile && (
        <Box
          position="fixed"
          inset="0"
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          zIndex={100}
          display={{ base: 'block', md: 'none' }}
          onClick={onCloseMobile}
        />
      )}

      <Flex
        as="aside"
        direction="column"
        h="100vh"
        transition="width 0.25s ease, transform 0.25s ease"
        borderRightWidth="1px"
        borderColor="border.subtle"
        overflow="hidden"
        bg="bg.surface"
        color="fg.primary"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        position={{ base: 'fixed', md: isOpenMobile ? 'fixed' : 'relative' }}
        insetY={0}
        left={0}
        zIndex={isOpenMobile ? 101 : flyout ? 60 : 20}
        w={isOpenMobile ? '18rem' : isWide ? '17.5rem' : '4.5rem'}
        transform={{
          base: isOpenMobile ? 'translateX(0)' : 'translateX(-100%)',
          md: 'translateX(0)',
        }}
        shadow={isOpenMobile ? 'xl' : 'none'}
        onKeyDown={(e) => {
          if (e.key === 'Escape') closeAllFlyouts();
        }}
      >
        {/* Cabeçalho da Sidebar */}
        <Flex
          minH="56px"
          flexShrink={0}
          direction={isWide ? 'row' : 'column'}
          align="center"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          px={isWide ? 4 : 2}
          py={isWide ? 0 : 2}
          gap={isWide ? 0 : 1.5}
          justify={isWide ? 'space-between' : 'center'}
        >
          {isWide && (
            <HStack gap={2.5} overflow="hidden">
              <Flex
                w="32px"
                h="32px"
                rounded="sm"
                bg={{ base: 'bg.subtle', _dark: 'whiteAlpha.900' }}
                borderWidth="1px"
                borderColor="border.subtle"
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Image
                  src={logoImg}
                  alt="Logo"
                  width={22}
                  height={22}
                  style={{ objectFit: 'contain' }}
                  priority
                />
              </Flex>
              <Heading
                as="h1"
                color="fg.primary"
                fontWeight="700"
                fontSize="1.05rem"
                letterSpacing="-0.02em"
                lineHeight={1.1}
                whiteSpace="nowrap"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {appName}
              </Heading>
            </HStack>
          )}

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            h="30px"
            w="30px"
            minW="30px"
            onClick={onToggleExpanded}
            aria-label={isExpanded ? 'Recolher menu lateral' : 'Expandir menu lateral'}
            aria-pressed={!isExpanded}
            title={isExpanded ? 'Recolher menu lateral' : 'Expandir menu lateral'}
            display={{ base: 'none', md: 'flex' }}
            rounded="sm"
            color="fg.muted"
            _hover={{
              bg: 'bg.subtle',
              color: 'fg.primary',
            }}
          >
            <Icon
              icon={isExpanded ? 'lucide:chevron-left' : 'lucide:menu'}
              width={16}
              height={16}
            />
          </IconButton>

          {!isWide && (
            <Flex
              w="32px"
              h="32px"
              rounded="sm"
              bg={{ base: 'bg.subtle', _dark: 'whiteAlpha.900' }}
              borderWidth="1px"
              borderColor="border.subtle"
              align="center"
              justify="center"
            >
              <Image
                src={logoImg}
                alt="Logo"
                width={20}
                height={20}
                style={{ objectFit: 'contain' }}
                priority
              />
            </Flex>
          )}

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            h="32px"
            w="32px"
            minW="32px"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
            display={{ base: 'flex', md: 'none' }}
            rounded="sm"
            bg="bg.subtle"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted', color: 'fg.primary' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Barra de busca rápida de menus */}
        <Box
          flexShrink={0}
          px={isWide ? 3 : 2}
          py={2.5}
          bg="bg.subtle"
          borderBottomWidth="1px"
          borderColor="border.subtle"
        >
          {isWide ? (
            <Box position="relative">
              <Box
                position="absolute"
                left={2.5}
                top="50%"
                transform="translateY(-50%)"
                pointerEvents="none"
                color="fg.muted"
                zIndex={1}
                display="inline-flex"
              >
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                ref={searchInputRef}
                type="text"
                size="sm"
                placeholder="Buscar menu..."
                aria-label="Buscar menu"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (flyout) closeAllFlyouts();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchTerm('');
                    e.currentTarget.blur();
                  } else if (e.key === 'Enter' && searchResults.length > 0) {
                    const primeiro = searchResults[0].item;
                    handleLinkClick();
                    router.push(primeiro.path);
                  }
                }}
                pl={8}
                pr={searchTerm ? 7 : 3}
                h="34px"
                rounded="sm"
                fontSize="xs"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                color="fg.primary"
                _placeholder={{ color: 'fg.muted' }}
                _focus={{
                  borderColor: 'border.strong',
                  boxShadow: 'none',
                }}
              />
              {searchTerm && (
                <IconButton
                  type="button"
                  aria-label="Limpar busca"
                  title="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  rounded="sm"
                  onClick={() => {
                    setSearchTerm('');
                    searchInputRef.current?.focus();
                  }}
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>
          ) : (
            <Flex justify="center">
              <IconButton
                type="button"
                variant="ghost"
                size="sm"
                h="32px"
                w="32px"
                minW="32px"
                aria-label="Buscar menu"
                title="Buscar menu"
                rounded="sm"
                color="fg.muted"
                _hover={{
                  bg: 'bg.surface',
                  color: 'fg.primary',
                }}
                onClick={() => {
                  shouldFocusSearchRef.current = true;
                  onToggleExpanded();
                }}
              >
                <Icon icon="lucide:search" width={16} height={16} />
              </IconButton>
            </Flex>
          )}
        </Box>

        {/* Navegação (Box envolve Flex para scroll seguro no Chakra UI v3) */}
        <Box
          as="nav"
          aria-label="Navegação principal"
          flex="1"
          minH={0}
          overflowY="auto"
          overflowX="hidden"
          className="custom-scrollbar"
          onScroll={() => {
            if (flyout) closeAllFlyouts();
          }}
        >
          {isWide && isSearching ? (
            <Stack gap={0} py={2}>
              {searchResults.length === 0 ? (
                <Flex direction="column" align="center" justify="center" px={4} py={8} textAlign="center" gap={2}>
                  <Box color="fg.muted">
                    <Icon icon="lucide:search-x" width={22} height={22} />
                  </Box>
                  <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                    Nenhum menu encontrado
                  </Text>
                </Flex>
              ) : (
                searchResults.map(({ item, breadcrumb }) => {
                  const active = isItemActive(item);
                  return (
                    <Box
                      key={item.path}
                      asChild
                      position="relative"
                      display="flex"
                      alignItems="center"
                      gap={3}
                      w="full"
                      px={5}
                      py={2.5}
                      bg={active ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'transparent'}
                      color={active ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                      transition="background 0.15s, color 0.15s"
                      _hover={{
                        bg: active
                          ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                          : { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
                        color: active ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.primary',
                      }}
                    >
                      <Link
                        href={item.path}
                        onClick={handleLinkClick}
                        title={`${item.name} (${breadcrumb})`}
                        aria-current={active ? 'page' : undefined}
                      >
                        {active && (
                          <Box
                            position="absolute"
                            left={0}
                            top={0}
                            bottom={0}
                            w="3px"
                            bg={{ base: 'brand.600', _dark: 'brand.400' }}
                          />
                        )}
                        <Box
                          flexShrink={0}
                          display="inline-flex"
                          color={active ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                        >
                          <NavigationIcon icon={item.icon} size={16} />
                        </Box>
                        <Box minW={0} flex="1">
                          <Text
                            truncate
                            fontSize="0.8125rem"
                            fontWeight={active ? 'semibold' : 'medium'}
                            lineHeight="tight"
                          >
                            {item.name}
                          </Text>
                          <Text
                            truncate
                            fontSize="10px"
                            fontFamily="mono"
                            color="fg.muted"
                            mt={0.5}
                          >
                            {breadcrumb}
                          </Text>
                        </Box>
                      </Link>
                    </Box>
                  );
                })
              )}
            </Stack>
          ) : (
          <Flex direction="column" minH="full" py={2}>
            {navigationGroups.map((group) => {
              const sections: FilteredSection[] = navigationSections(group)
                .map((section) => ({
                  title: section.title,
                  icon: section.icon,
                  isSubgroup: section !== group,
                  items: section.items.filter((item) =>
                    hasPermission(item.requiredPermission),
                  ),
                }))
                .filter((section) => section.items.length > 0);

              const rotasPermitidas = sections.flatMap((section) => section.items);
              if (rotasPermitidas.length === 0) return null;

              const hasActiveChild = rotasPermitidas.some(isItemActive);
              const pinProps = group.pinToBottom
                ? { mt: 'auto', borderTopWidth: '1px', borderColor: 'border.subtle', pt: 2 }
                : {};

              /* Grupo com um único item sem subgrupos -> link direto */
              if (!group.subgroups && rotasPermitidas.length === 1) {
                const item = rotasPermitidas[0];
                return (
                  <Box key={group.title} {...pinProps}>
                    <SidebarLinkRow
                      item={item}
                      isActive={isItemActive(item)}
                      isWide={isWide}
                      onNavigate={handleLinkClick}
                    />
                  </Box>
                );
              }

              /* Mobile Drawer: accordion inline para toque confortável em telas pequenas */
              if (isOpenMobile) {
                const isMobileOpen = !!openMobileGroups[group.title];
                return (
                  <Box key={group.title} {...pinProps}>
                    <chakra.button
                      type="button"
                      onClick={() => toggleMobileGroup(group.title)}
                      aria-expanded={isMobileOpen}
                      position="relative"
                      display="flex"
                      alignItems="center"
                      w="full"
                      gap={3}
                      px={5}
                      py={2.5}
                      cursor="pointer"
                      bg={hasActiveChild ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'transparent'}
                      color={hasActiveChild ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                      fontWeight={hasActiveChild ? 'semibold' : 'medium'}
                      transition="background 0.15s, color 0.15s"
                      _hover={{
                        bg: hasActiveChild
                          ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                          : { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
                        color: hasActiveChild ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.primary',
                      }}
                    >
                      {hasActiveChild && (
                        <Box
                          position="absolute"
                          left={0}
                          top={0}
                          bottom={0}
                          w="3px"
                          bg={{ base: 'brand.600', _dark: 'brand.400' }}
                        />
                      )}
                      <Box
                        flexShrink={0}
                        display="inline-flex"
                        color={hasActiveChild ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                      >
                        <NavigationIcon icon={group.icon} size={17} />
                      </Box>
                      <Text flex="1" truncate textAlign="left" fontSize="0.8125rem" lineHeight="tight">
                        {group.title}
                      </Text>
                      <Box
                        flexShrink={0}
                        color="fg.muted"
                        transition="transform 0.2s"
                        transform={isMobileOpen ? 'rotate(90deg)' : 'rotate(0deg)'}
                      >
                        <Icon icon="lucide:chevron-right" width={14} height={14} />
                      </Box>
                    </chakra.button>

                    {isMobileOpen && (
                      <Stack gap={0} py={0.5} bg="bg.subtle">
                        {sections.map((section) => {
                          const key = `${group.title}/${section.title}`;
                          const open = !section.isSubgroup || !!openMobileGroups[key];
                          const subActive = section.items.some(isItemActive);
                          return (
                            <Box key={key}>
                              {section.isSubgroup && (
                                <chakra.button
                                  type="button"
                                  onClick={() => toggleMobileGroup(key)}
                                  aria-expanded={open}
                                  display="flex"
                                  alignItems="center"
                                  w="full"
                                  gap={2.5}
                                  pl={8}
                                  pr={5}
                                  py={2}
                                  cursor="pointer"
                                  color={subActive ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                                  fontWeight={subActive ? 'semibold' : 'medium'}
                                  _hover={{ color: 'fg.primary' }}
                                >
                                  <NavigationIcon icon={section.icon} size={15} />
                                  <Text flex="1" truncate textAlign="left" fontSize="0.8125rem">
                                    {section.title}
                                  </Text>
                                  <Box
                                    flexShrink={0}
                                    color="fg.muted"
                                    transition="transform 0.2s"
                                    transform={open ? 'rotate(90deg)' : 'rotate(0deg)'}
                                  >
                                    <Icon icon="lucide:chevron-right" width={13} height={13} />
                                  </Box>
                                </chakra.button>
                              )}
                              {open &&
                                section.items.map((item) => (
                                  <SidebarLinkRow
                                    key={item.path}
                                    item={item}
                                    isActive={isItemActive(item)}
                                    isWide
                                    indented
                                    onNavigate={handleLinkClick}
                                  />
                                ))}
                            </Box>
                          );
                        })}
                      </Stack>
                    )}
                  </Box>
                );
              }

              /* Desktop (expandido ou recolhido): item com seta ">" e flyout flutuante à direita */
              const isFlyoutOpen = flyout?.groupTitle === group.title;

              return (
                <Box
                  key={group.title}
                  {...pinProps}
                  onMouseLeave={scheduleHideFlyout}
                >
                  <chakra.button
                    type="button"
                    onMouseEnter={(e) => openGroupFlyout(group, sections, e.currentTarget)}
                    onFocus={(e) => openGroupFlyout(group, sections, e.currentTarget)}
                    onClick={(e) =>
                      isFlyoutOpen
                        ? closeAllFlyouts()
                        : openGroupFlyout(group, sections, e.currentTarget)
                    }
                    aria-haspopup="true"
                    aria-expanded={isFlyoutOpen}
                    aria-label={group.title}
                    title={!isWide ? group.title : undefined}
                    position="relative"
                    display="flex"
                    alignItems="center"
                    justifyContent={isWide ? 'flex-start' : 'center'}
                    w="full"
                    gap={3}
                    px={isWide ? 5 : 0}
                    py={2.5}
                    cursor="pointer"
                    bg={
                      hasActiveChild
                        ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                        : isFlyoutOpen
                          ? { base: 'brand.50/40', _dark: 'whiteAlpha.50' }
                          : 'transparent'
                    }
                    color={
                      hasActiveChild
                        ? { base: 'brand.700', _dark: 'brand.300' }
                        : isFlyoutOpen
                          ? 'fg.primary'
                          : 'fg.secondary'
                    }
                    fontWeight={hasActiveChild || isFlyoutOpen ? 'semibold' : 'medium'}
                    transition="background 0.15s, color 0.15s"
                    _hover={{
                      bg: hasActiveChild
                        ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                        : { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
                      color: hasActiveChild
                        ? { base: 'brand.700', _dark: 'brand.300' }
                        : 'fg.primary',
                    }}
                  >
                    {hasActiveChild && (
                      <Box
                        position="absolute"
                        left={0}
                        top={0}
                        bottom={0}
                        w="3px"
                        bg={{ base: 'brand.600', _dark: 'brand.400' }}
                      />
                    )}
                    <Box
                      flexShrink={0}
                      display="inline-flex"
                      color={
                        hasActiveChild
                          ? { base: 'brand.600', _dark: 'brand.400' }
                          : isFlyoutOpen
                            ? 'fg.primary'
                            : 'fg.muted'
                      }
                    >
                      <NavigationIcon icon={group.icon} size={isWide ? 17 : 19} />
                    </Box>
                    {isWide && (
                      <>
                        <Text
                          flex="1"
                          truncate
                          textAlign="left"
                          fontSize="0.8125rem"
                          lineHeight="tight"
                        >
                          {group.title}
                        </Text>
                        <Box
                          flexShrink={0}
                          display="inline-flex"
                          color={
                            hasActiveChild
                              ? { base: 'brand.600', _dark: 'brand.400' }
                              : 'fg.muted'
                          }
                        >
                          <Icon icon="lucide:chevron-right" width={14} height={14} />
                        </Box>
                      </>
                    )}
                  </chakra.button>
                </Box>
              );
            })}
          </Flex>
          )}
        </Box>

        {/* Rodapé com alternância de tema */}
        <Flex
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          p={2.5}
          direction="column"
          align={!isWide ? 'center' : 'stretch'}
        >
          <ThemeToggle isExpanded={isWide} />
        </Flex>
      </Flex>

      {/* Flyout flutuante de 1º nível (Submenus à direita da sidebar) */}
      {!isOpenMobile && flyout && (
        <Box
          position="fixed"
          style={{
            top: flyout.top,
            left: flyout.left,
            width: flyout.width,
            maxHeight: flyout.maxHeight,
            fontFamily: 'var(--font-public-sans), system-ui, sans-serif',
          }}
          zIndex={70}
          overflowY="auto"
          className="custom-scrollbar"
          rounded="md"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          bg="bg.surface"
          py={1.5}
          shadow="xl"
          onMouseEnter={clearHideTimeout}
          onMouseLeave={scheduleHideFlyout}
          onKeyDown={(e) => {
            if (e.key === 'Escape') closeAllFlyouts();
          }}
        >
          {!isWide && (
            <>
              <HStack gap={2} px={4} py={2}>
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                  <NavigationIcon icon={flyout.groupIcon} size={14} />
                </Box>
                <Text
                  truncate
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.12em"
                  textTransform="uppercase"
                  color="fg.muted"
                >
                  {flyout.groupTitle}
                </Text>
              </HStack>
              <Separator borderColor="border.subtle" mb={1} />
            </>
          )}

          {flyout.sections.map((section, idx) => {
            if (!section.isSubgroup) {
              return (
                <Box key={section.title}>
                  {section.items.map((item) => (
                    <Box
                      key={item.path}
                      onMouseEnter={() => setSubFlyout(null)}
                    >
                      <FlyoutLinkRow
                        item={item}
                        isActive={isItemActive(item)}
                        onNavigate={handleLinkClick}
                      />
                    </Box>
                  ))}
                </Box>
              );
            }

            const subKey = `${flyout.groupTitle}/${section.title}`;
            const isSubOpen = subFlyout?.key === subKey;
            const hasSubActive = section.items.some(isItemActive);
            const hasDirectBefore = idx > 0 && !flyout.sections[idx - 1].isSubgroup;

            return (
              <Box key={subKey}>
                {hasDirectBefore && <Separator borderColor="border.subtle" my={1} />}
                <chakra.button
                  type="button"
                  onMouseEnter={(e) => openSubgroupFlyout(flyout.groupTitle, section, e.currentTarget)}
                  onFocus={(e) => openSubgroupFlyout(flyout.groupTitle, section, e.currentTarget)}
                  onClick={(e) => openSubgroupFlyout(flyout.groupTitle, section, e.currentTarget)}
                  aria-haspopup="true"
                  aria-expanded={isSubOpen}
                  position="relative"
                  display="flex"
                  alignItems="center"
                  w="full"
                  gap={2.5}
                  px={4}
                  py={2.5}
                  cursor="pointer"
                  bg={
                    hasSubActive
                      ? { base: 'brand.50', _dark: 'brand.900/35' }
                      : isSubOpen
                        ? 'bg.subtle'
                        : 'transparent'
                  }
                  color={
                    hasSubActive
                      ? { base: 'brand.700', _dark: 'brand.300' }
                      : isSubOpen
                        ? 'fg.primary'
                        : 'fg.secondary'
                  }
                  fontWeight={hasSubActive || isSubOpen ? 'semibold' : 'medium'}
                  transition="background 0.15s, color 0.15s"
                  _hover={{
                    bg: hasSubActive
                      ? { base: 'brand.50', _dark: 'brand.900/35' }
                      : 'bg.subtle',
                    color: hasSubActive
                      ? { base: 'brand.700', _dark: 'brand.300' }
                      : 'fg.primary',
                  }}
                >
                  {hasSubActive && (
                    <Box
                      position="absolute"
                      left={0}
                      top={0}
                      bottom={0}
                      w="3px"
                      bg={{ base: 'brand.600', _dark: 'brand.400' }}
                    />
                  )}
                  <Box
                    flexShrink={0}
                    display="inline-flex"
                    color={
                      hasSubActive
                        ? { base: 'brand.600', _dark: 'brand.400' }
                        : 'fg.muted'
                    }
                  >
                    <NavigationIcon icon={section.icon} size={15} />
                  </Box>
                  <Text flex="1" truncate textAlign="left" fontSize="0.8125rem" lineHeight="tight">
                    {section.title}
                  </Text>
                  <Box flexShrink={0} display="inline-flex" color="fg.muted">
                    <Icon icon="lucide:chevron-right" width={13} height={13} />
                  </Box>
                </chakra.button>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Flyout flutuante de 2º nível (Subgrupos como Utilitários ou Cadastros da Unidade) */}
      {!isOpenMobile && subFlyout && (
        <Box
          position="fixed"
          style={{
            top: subFlyout.top,
            left: subFlyout.left,
            width: subFlyout.width,
            maxHeight: subFlyout.maxHeight,
            fontFamily: 'var(--font-public-sans), system-ui, sans-serif',
          }}
          zIndex={71}
          overflowY="auto"
          className="custom-scrollbar"
          rounded="md"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          bg="bg.surface"
          py={1.5}
          shadow="xl"
          onMouseEnter={clearHideTimeout}
          onMouseLeave={scheduleHideFlyout}
          onKeyDown={(e) => {
            if (e.key === 'Escape') closeAllFlyouts();
          }}
        >
          {subFlyout.items.map((item) => (
            <FlyoutLinkRow
              key={item.path}
              item={item}
              isActive={isItemActive(item)}
              onNavigate={handleLinkClick}
            />
          ))}
        </Box>
      )}
    </>
  );
}
