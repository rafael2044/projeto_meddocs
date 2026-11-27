'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type FontSize = 'pequena' | 'media' | 'grande';

export const FONT_SIZE_STORAGE_KEY = 'font-size';

export const FONT_SIZE_PX: Record<FontSize, string> = {
  pequena: '13px',
  media: '15px',
  grande: '17px',
};

export const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
  { value: 'pequena', label: 'Pequena' },
  { value: 'media', label: 'Média' },
  { value: 'grande', label: 'Grande' },
];

interface FontSizeContextData {
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
}

const FontSizeContext = createContext<FontSizeContextData | undefined>(undefined);

export function FontSizeProvider({ children }: { children: ReactNode }) {
  const [fontSize, setFontSizeState] = useState<FontSize>('media');

  useEffect(() => {
    const saved = window.localStorage.getItem(FONT_SIZE_STORAGE_KEY) as FontSize | null;
    if (saved && saved in FONT_SIZE_PX) {
      setFontSizeState(saved);
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.fontSize = FONT_SIZE_PX[fontSize];
  }, [fontSize]);

  const setFontSize = useCallback((size: FontSize) => {
    setFontSizeState(size);
    window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, size);
    document.documentElement.style.fontSize = FONT_SIZE_PX[size];
  }, []);

  return (
    <FontSizeContext.Provider value={{ fontSize, setFontSize }}>
      {children}
    </FontSizeContext.Provider>
  );
}

export function useFontSize() {
  const context = useContext(FontSizeContext);
  if (!context) {
    throw new Error('useFontSize deve ser usado dentro de um FontSizeProvider');
  }
  return context;
}
