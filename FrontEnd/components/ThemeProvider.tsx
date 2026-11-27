'use client'

import { ChakraProvider } from '@chakra-ui/react'
import { ThemeProvider as NextThemesProvider, type ThemeProviderProps } from 'next-themes'
import { chakraSystem } from '@/config/chakraTheme'

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
    return (
        <NextThemesProvider {...props}>
            <ChakraProvider value={chakraSystem}>
                {children}
            </ChakraProvider>
        </NextThemesProvider>
    )
}