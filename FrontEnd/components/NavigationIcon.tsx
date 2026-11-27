'use client';

import { useState } from 'react';
import { Box } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface NavigationIconProps {
  icon: string;
  size?: number;
}

export function NavigationIcon({ icon, size = 16 }: NavigationIconProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Box
      as="span"
      position="relative"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      w={`${size}px`}
      h={`${size}px`}
      aria-hidden="true"
    >
      {!loaded && (
        <Box
          as="span"
          position="absolute"
          inset="0"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
        >
          <Icon icon="lucide:circle-dot" width={size} height={size} />
        </Box>
      )}
      <Box
        as="span"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        w="full"
        h="full"
        opacity={loaded ? 1 : 0}
      >
        <Icon icon={icon} width={size} height={size} onLoad={() => setLoaded(true)} />
      </Box>
    </Box>
  );
}
