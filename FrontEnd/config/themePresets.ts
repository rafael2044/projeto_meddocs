export interface ColorScale {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
}

export interface ModePalette {
  canvas: string;
  surface: string;
  subtle: string;
  muted: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderSubtle: string;
  borderStrong: string;
  borderInput: string;
  tableRowBorder: string;
  tableHeaderBorder: string;
}

export interface ThemePreset {
  label: string;
  primary: ColorScale;
  light: ModePalette;
  dark: ModePalette;
}

const SLATE_LIGHT: ModePalette = {
  canvas: '#f8fafc',
  surface: '#ffffff',
  subtle: '#f1f5f9',
  muted: '#e2e8f0',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',
  borderSubtle: '#e2e8f0',
  borderStrong: '#cbd5e1',
  borderInput: '#94a3b8',
  tableRowBorder: '#f1f5f9',
  tableHeaderBorder: '#e2e8f0',
};

const SLATE_DARK: ModePalette = {
  canvas: '#0f172a',
  surface: '#1e293b',
  subtle: '#0f172a',
  muted: '#334155',
  textPrimary: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  borderSubtle: '#2a3649',
  borderStrong: '#475569',
  borderInput: '#64748b',
  tableRowBorder: 'rgba(51, 65, 85, 0.35)',
  tableHeaderBorder: 'rgba(51, 65, 85, 0.6)',
};

export const THEME_PRESETS = {
  /** Azul Hospitalar (Padrão) */
  azul: {
    label: 'Azul Hospitalar',
    primary: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
      950: '#172554',
    },
    light: SLATE_LIGHT,
    dark: SLATE_DARK,
  },

  /** Teal Saúde (Verde-azulado clínico moderno) */
  teal: {
    label: 'Teal Saúde',
    primary: {
      50: '#f0fdfa',
      100: '#ccfbf1',
      200: '#99f6e4',
      300: '#5eead4',
      400: '#2dd4bf',
      500: '#14b8a6',
      600: '#0d9488',
      700: '#0f766e',
      800: '#115e59',
      900: '#134e4a',
      950: '#042f2e',
    },
    light: SLATE_LIGHT,
    dark: SLATE_DARK,
  },

  /** Verde Clínico (Esmeralda) */
  verde: {
    label: 'Verde Clínico',
    primary: {
      50: '#ecfdf5',
      100: '#d1fae5',
      200: '#a7f3d0',
      300: '#6ee7b7',
      400: '#34d399',
      500: '#10b981',
      600: '#059669',
      700: '#047857',
      800: '#065f46',
      900: '#064e3b',
      950: '#022c22',
    },
    light: SLATE_LIGHT,
    dark: SLATE_DARK,
  },

  /** Índigo Moderno */
  indigo: {
    label: 'Índigo Moderno',
    primary: {
      50: '#eef2ff',
      100: '#e0e7ff',
      200: '#c7d2fe',
      300: '#a5b4fc',
      400: '#818cf8',
      500: '#6366f1',
      600: '#4f46e5',
      700: '#4338ca',
      800: '#3730a3',
      900: '#312e81',
      950: '#1e1b4b',
    },
    light: SLATE_LIGHT,
    dark: SLATE_DARK,
  },

  /** Grafite Minimalista (Cinza neutro + Azul petróleo) */
  grafite: {
    label: 'Grafite Minimal',
    primary: {
      50: '#f0f9ff',
      100: '#e0f2fe',
      200: '#bae6fd',
      300: '#7dd3fc',
      400: '#38bdf8',
      500: '#0ea5e9',
      600: '#0284c7',
      700: '#0369a1',
      800: '#075985',
      900: '#0c4a6e',
      950: '#082f49',
    },
    light: {
      ...SLATE_LIGHT,
      canvas: '#fafafa',
      subtle: '#f4f4f5',
      muted: '#e4e4e7',
      borderSubtle: '#e4e4e7',
      borderStrong: '#d4d4d8',
      borderInput: '#a1a1aa',
      tableRowBorder: '#f4f4f5',
      tableHeaderBorder: '#e4e4e7',
    },
    dark: {
      ...SLATE_DARK,
      canvas: '#09090b',
      surface: '#18181b',
      subtle: '#111114',
      muted: '#27272a',
      borderSubtle: '#27272a',
      borderStrong: '#3f3f46',
      borderInput: '#52525b',
      tableRowBorder: 'rgba(63, 63, 70, 0.35)',
      tableHeaderBorder: 'rgba(63, 63, 70, 0.65)',
    },
  },
  /** Roxo */
  roxo: {
    label: 'Roxo',
    primary: {
      50: '#faf5ff',
      100: '#f3e8ff',
      200: '#e9d5ff',
      300: '#d8b4fe',
      400: '#c084fc',
      500: '#a855f7',
      600: '#9333ea',
      700: '#7e22ce',
      800: '#6b21a8',
      900: '#581c87',
      950: '#3b0764',
    },
    light: SLATE_LIGHT,
    dark: SLATE_DARK,
  },

  /** Laranja */
  laranja: {
    label: 'Laranja',
    primary: {
      50: '#fff7ed',
      100: '#ffedd5',
      200: '#fed7aa',
      300: '#fdba74',
      400: '#fb923c',
      500: '#f97316',
      600: '#ea580c',
      700: '#c2410c',
      800: '#9a3412',
      900: '#7c2d12',
      950: '#431407',
    },
    light: SLATE_LIGHT,
    dark: SLATE_DARK,
  },

  /** Minimalist Swiss — Editorial moderno com azul-petróleo clínico e neutros suaves */
  minimalist: {
    label: 'Minimalist Swiss',
    primary: {
      50: '#f0f9fa',
      100: '#d8f1f4',
      200: '#b5e3e9',
      300: '#81ced9',
      400: '#45b0c2',
      500: '#1f8fa3',
      600: '#0f7488',
      700: '#0d5e70',
      800: '#104e5d',
      900: '#12414e',
      950: '#072a34',
    },
    light: {
      canvas: '#f5f7fa',
      surface: '#ffffff',
      subtle: '#eef2f6',
      muted: '#e2e8f0',
      textPrimary: '#0f172a',
      textSecondary: '#334155',
      textMuted: '#64748b',
      borderSubtle: '#e2e8f0',
      borderStrong: '#cbd5e1',
      borderInput: '#cbd5e1',
      tableRowBorder: '#eef2f6',
      tableHeaderBorder: '#cbd5e1',
    },
    dark: {
      canvas: '#0b1117',
      surface: '#111922',
      subtle: '#16202b',
      muted: '#1e2b38',
      textPrimary: '#f1f5f9',
      textSecondary: '#cbd5e1',
      textMuted: '#94a3b8',
      borderSubtle: '#1e2b38',
      borderStrong: '#2c3d4f',
      borderInput: '#33475c',
      tableRowBorder: 'rgba(51, 71, 92, 0.35)',
      tableHeaderBorder: '#2c3d4f',
    },
  },
} satisfies Record<string, ThemePreset>;

export type ThemePresetKey = keyof typeof THEME_PRESETS;

/**
 * Altere o tema do sistema inteiro trocando esta constante
 * ou definindo NEXT_PUBLIC_THEME no arquivo .env.local
 * Opções: 'azul' | 'teal' | 'verde' | 'indigo' | 'grafite' | 'roxo' | 'laranja' | 'minimalist'
 */
export const DEFAULT_THEME_PRESET: ThemePresetKey = 'roxo';

export function getActiveThemePreset(): ThemePreset {
  const envTheme = process.env.NEXT_PUBLIC_THEME as ThemePresetKey | undefined;
  if (envTheme && envTheme in THEME_PRESETS) {
    return THEME_PRESETS[envTheme];
  }
  return THEME_PRESETS[DEFAULT_THEME_PRESET];
}
