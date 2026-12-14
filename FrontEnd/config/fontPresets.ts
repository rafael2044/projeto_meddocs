export interface FontPreset {
  label: string;
  sansVariable: string;
  monoVariable: string;
}

export const FONT_PRESETS = {
  /** Geist (Padrão moderno e nítido) */
  geist: {
    label: 'Geist',
    sansVariable: '--font-geist-sans',
    monoVariable: '--font-geist-mono',
  },
  /** Inter (Ultra-legível para dashboards e tabelas médicas) */
  inter: {
    label: 'Inter',
    sansVariable: '--font-inter',
    monoVariable: '--font-jetbrains-mono',
  },
  /** Plus Jakarta Sans (Moderno, geométrico e amigável) */
  plusJakarta: {
    label: 'Plus Jakarta Sans',
    sansVariable: '--font-plus-jakarta',
    monoVariable: '--font-jetbrains-mono',
  },
  /** Roboto (Clássico, ótima densidade em formulários e tabelas) */
  roboto: {
    label: 'Roboto',
    sansVariable: '--font-roboto',
    monoVariable: '--font-jetbrains-mono',
  },
  /** DM Sans (Limpo e minimalista) */
  dmSans: {
    label: 'DM Sans',
    sansVariable: '--font-dm-sans',
    monoVariable: '--font-jetbrains-mono',
  },
  /** Nunito Sans (Suave e acolhedor para sistemas de saúde) */
  nunito: {
    label: 'Nunito Sans',
    sansVariable: '--font-nunito-sans',
    monoVariable: '--font-jetbrains-mono',
  },

  /** Swiss Editorial (Public Sans + JetBrains Mono, combinada com Libre Bodoni nos títulos) */
  libreBodoni: {
    label: 'Swiss Editorial (Public Sans)',
    sansVariable: '--font-public-sans',
    monoVariable: '--font-jetbrains-mono',
  },
} satisfies Record<string, FontPreset>;

export type FontPresetKey = keyof typeof FONT_PRESETS;

/**
 * Altere a fonte do sistema inteiro trocando esta constante
 * ou definindo NEXT_PUBLIC_FONT no arquivo .env.local
 * Opções: 'geist' | 'inter' | 'plusJakarta' | 'roboto' | 'dmSans' | 'nunito' | 'libreBodoni'
 */
export const DEFAULT_FONT_PRESET: FontPresetKey = 'geist';

export function getActiveFontPresetKey(): FontPresetKey {
  const envFont = process.env.NEXT_PUBLIC_FONT as FontPresetKey | undefined;
  if (envFont && envFont in FONT_PRESETS) {
    return envFont;
  }
  return DEFAULT_FONT_PRESET;
}

export function getActiveFontPreset(): FontPreset {
  return FONT_PRESETS[getActiveFontPresetKey()];
}
