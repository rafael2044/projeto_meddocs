import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';
import { type ColorScale, getActiveThemePreset } from './themePresets';

function toColorTokens(scale: ColorScale) {
  return {
    50: { value: scale[50] },
    100: { value: scale[100] },
    200: { value: scale[200] },
    300: { value: scale[300] },
    400: { value: scale[400] },
    500: { value: scale[500] },
    600: { value: scale[600] },
    700: { value: scale[700] },
    800: { value: scale[800] },
    900: { value: scale[900] },
    950: { value: scale[950] },
  };
}

const activePreset = getActiveThemePreset();
const primaryTokens = toColorTokens(activePreset.primary);

const customConfig = defineConfig({
  // Tailwind CSS removido — Chakra UI v3 gerencia o preflight nativamente.
  preflight: true,
  theme: {
    tokens: {
      fonts: {
        heading: { value: 'var(--font-app-sans), system-ui, sans-serif' },
        body: { value: 'var(--font-app-sans), system-ui, sans-serif' },
        mono: { value: 'var(--font-app-mono), monospace' },
      },
      colors: {
        // A paleta primária do preset alimenta tanto `brand` quanto `blue`,
        // garantindo que botões, links, badges e focos troquem automaticamente.
        brand: primaryTokens,
        blue: primaryTokens,
        emerald: {
          50: { value: '#ecfdf5' },
          100: { value: '#d1fae5' },
          200: { value: '#a7f3d0' },
          300: { value: '#6ee7b7' },
          400: { value: '#34d399' },
          500: { value: '#10b981' },
          600: { value: '#059669' },
          700: { value: '#047857' },
          800: { value: '#065f46' },
          900: { value: '#064e3b' },
          950: { value: '#022c22' },
        },
        amber: {
          50: { value: '#fffbeb' },
          100: { value: '#fef3c7' },
          200: { value: '#fde68a' },
          300: { value: '#fcd34d' },
          400: { value: '#fbbf24' },
          500: { value: '#f59e0b' },
          600: { value: '#d97706' },
          700: { value: '#b45309' },
          800: { value: '#92400e' },
          900: { value: '#78350f' },
          950: { value: '#451a03' },
        },
        slate: {
          50: { value: '#f8fafc' },
          100: { value: '#f1f5f9' },
          200: { value: '#e2e8f0' },
          300: { value: '#cbd5e1' },
          400: { value: '#94a3b8' },
          500: { value: '#64748b' },
          600: { value: '#475569' },
          700: { value: '#334155' },
          800: { value: '#1e293b' },
          900: { value: '#0f172a' },
          950: { value: '#020617' },
        },
        indigo: {
          50: { value: '#eef2ff' },
          100: { value: '#e0e7ff' },
          200: { value: '#c7d2fe' },
          300: { value: '#a5b4fc' },
          400: { value: '#818cf8' },
          500: { value: '#6366f1' },
          600: { value: '#4f46e5' },
          700: { value: '#4338ca' },
          800: { value: '#3730a3' },
          900: { value: '#312e81' },
          950: { value: '#1e1b4b' },
        },
        violet: {
          50: { value: '#f5f3ff' },
          100: { value: '#ede9fe' },
          200: { value: '#ddd6fe' },
          300: { value: '#c4b5fd' },
          400: { value: '#a78bfa' },
          500: { value: '#8b5cf6' },
          600: { value: '#7c3aed' },
          700: { value: '#6d28d9' },
          800: { value: '#5b21b6' },
          900: { value: '#4c1d95' },
          950: { value: '#2e1065' },
        },
        rose: {
          50: { value: '#fff1f2' },
          100: { value: '#ffe4e6' },
          200: { value: '#fecdd3' },
          300: { value: '#fda4af' },
          400: { value: '#fb7185' },
          500: { value: '#f43f5e' },
          600: { value: '#e11d48' },
          700: { value: '#be123c' },
          800: { value: '#9f1239' },
          900: { value: '#881337' },
          950: { value: '#4c0519' },
        },
        sky: {
          50: { value: '#f0f9ff' },
          100: { value: '#e0f2fe' },
          200: { value: '#bae6fd' },
          300: { value: '#7dd3fc' },
          400: { value: '#38bdf8' },
          500: { value: '#0ea5e9' },
          600: { value: '#0284c7' },
          700: { value: '#0369a1' },
          800: { value: '#075985' },
          900: { value: '#0c4a6e' },
          950: { value: '#082f49' },
        },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          canvas: { value: { base: activePreset.light.canvas, _dark: activePreset.dark.canvas } },
          surface: { value: { base: activePreset.light.surface, _dark: activePreset.dark.surface } },
          subtle: { value: { base: activePreset.light.subtle, _dark: activePreset.dark.subtle } },
          muted: { value: { base: activePreset.light.muted, _dark: activePreset.dark.muted } },
        },
        fg: {
          primary: { value: { base: activePreset.light.textPrimary, _dark: activePreset.dark.textPrimary } },
          secondary: { value: { base: activePreset.light.textSecondary, _dark: activePreset.dark.textSecondary } },
          muted: { value: { base: activePreset.light.textMuted, _dark: activePreset.dark.textMuted } },
        },
        border: {
          DEFAULT: { value: { base: activePreset.light.borderSubtle, _dark: activePreset.dark.borderSubtle } },
          input: { value: { base: activePreset.light.borderInput, _dark: activePreset.dark.borderInput } },
          subtle: { value: { base: activePreset.light.borderSubtle, _dark: activePreset.dark.borderSubtle } },
          strong: { value: { base: activePreset.light.borderStrong, _dark: activePreset.dark.borderStrong } },
        },
        table: {
          rowBorder: { value: { base: activePreset.light.tableRowBorder, _dark: activePreset.dark.tableRowBorder } },
          headerBorder: { value: { base: activePreset.light.tableHeaderBorder, _dark: activePreset.dark.tableHeaderBorder } },
        },
      },
    },
  },
});

export const chakraSystem = createSystem(defaultConfig, customConfig);
