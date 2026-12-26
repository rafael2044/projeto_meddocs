'use client';

import { Box, Flex, IconButton, Spinner, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useEffect, useRef } from 'react';
import toast, { resolveValue, useToaster } from 'react-hot-toast';
import type { Toast, ToastType } from 'react-hot-toast';

const appearances = {
  success: { label: 'Sucesso', icon: 'lucide:circle-check', color: 'emerald' },
  error: { label: 'Erro', icon: 'lucide:circle-alert', color: 'rose' },
  loading: { label: 'Em andamento', icon: 'lucide:loader-circle', color: 'brand' },
  blank: { label: 'Informação', icon: 'lucide:info', color: 'brand' },
  custom: { label: 'Notificação', icon: 'lucide:bell', color: 'brand' },
} satisfies Record<ToastType, { label: string; icon: string; color: string }>;

function ToastNotification({ notification, offset, updateHeight }: {
  notification: Toast;
  offset: number;
  updateHeight: (id: string, height: number) => void;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const measuredHeight = useRef(notification.height);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Measure layout height, unaffected by exit transforms. Only publish actual
    // size changes so rendering the toast cannot trigger a measurement loop.
    const measure = () => {
      const height = element.offsetHeight;
      if (height > 0 && height !== measuredHeight.current) {
        measuredHeight.current = height;
        updateHeight(notification.id, height);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [notification.id, updateHeight]);

  const position = notification.position || 'top-right';
  const fromTop = position.startsWith('top');
  const appearance = appearances[notification.type];
  const accent = {
    base: `${appearance.color}.600`,
    _dark: `${appearance.color}.400`,
  };

  return (
    <Flex
      ref={elementRef}
      position="absolute"
      left={0}
      right={0}
      top={fromTop ? 0 : undefined}
      bottom={fromTop ? undefined : 0}
      justify={position.endsWith('center') ? 'center' : position.endsWith('right') ? 'flex-end' : 'flex-start'}
      pointerEvents="none"
      opacity={notification.visible ? 1 : 0}
      transform={`translateY(${offset * (fromTop ? 1 : -1)}px)`}
      transition="transform 200ms ease, opacity 150ms ease"
      _motionReduce={{ transition: 'none' }}
    >
      {notification.type === 'custom' ? (
        <Box pointerEvents={notification.visible ? 'auto' : 'none'}>
          {resolveValue(notification.message, notification)}
        </Box>
      ) : (
        <Box
          pointerEvents={notification.visible ? 'auto' : 'none'}
          className={notification.className}
          style={{
            background: 'var(--chakra-colors-bg-surface)',
            color: 'var(--chakra-colors-fg-primary)',
            border: '1px solid var(--chakra-colors-border-subtle)',
            borderRadius: '6px',
            padding: 0,
            width: 'min(400px, calc(100vw - 32px))',
            maxWidth: 'calc(100vw - 32px)',
            boxShadow: 'var(--chakra-shadows-lg)',
            fontFamily: 'var(--font-public-sans), system-ui, sans-serif',
            ...notification.style,
          }}
        >
          <Flex
            w="full"
            minW={0}
            align="flex-start"
            gap={3}
            p={4}
            borderLeftWidth="3px"
            borderLeftColor={accent}
            rounded="md"
          >
            <Flex
              align="center"
              justify="center"
              boxSize={8}
              flexShrink={0}
              rounded="sm"
              color={accent}
              bg={{ base: `${appearance.color}.50`, _dark: `${appearance.color}.950` }}
              aria-hidden="true"
            >
              {notification.icon ?? (notification.type === 'loading' ? (
                <Spinner size="sm" />
              ) : (
                <Icon icon={appearance.icon} width={18} height={18} />
              ))}
            </Flex>
            <Box flex={1} minW={0} {...notification.ariaProps}>
              <Text
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color={accent}
                mb={1}
              >
                {appearance.label}
              </Text>
              <Box fontSize="sm" lineHeight={1.5} color="fg.primary" overflowWrap="anywhere">
                {resolveValue(notification.message, notification)}
              </Box>
            </Box>
            <IconButton
              aria-label="Fechar notificação"
              title="Fechar notificação"
              type="button"
              variant="ghost"
              size="2xs"
              rounded="sm"
              color="fg.muted"
              flexShrink={0}
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              _focusVisible={{ outline: '2px solid', outlineColor: 'border.strong', outlineOffset: '2px' }}
              onClick={() => toast.dismiss(notification.id)}
            >
              <Icon icon="lucide:x" width={14} height={14} />
            </IconButton>
          </Flex>
        </Box>
      )}
    </Flex>
  );
}

export function AppToaster() {
  const { toasts, handlers } = useToaster({ duration: 4000 });

  return (
    <Box
      position="fixed"
      inset={4}
      zIndex={9999}
      pointerEvents="none"
      onMouseEnter={handlers.startPause}
      onMouseLeave={handlers.endPause}
    >
      {toasts.map((notification) => (
        <ToastNotification
          key={notification.id}
          notification={notification}
          offset={handlers.calculateOffset(notification, { defaultPosition: 'top-right', gutter: 10 })}
          updateHeight={handlers.updateHeight}
        />
      ))}
    </Box>
  );
}
