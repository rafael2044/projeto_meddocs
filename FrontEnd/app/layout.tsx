import type { CSSProperties } from "react";
import type { Metadata } from "next";
import {
  DM_Sans,
  Geist,
  Geist_Mono,
  Inter,
  JetBrains_Mono,
  Libre_Bodoni,
  Nunito_Sans,
  Plus_Jakarta_Sans,
  Public_Sans,
  Roboto,
} from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { FontSizeProvider } from "@/contexts/FontSizeContext";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/ThemeProvider";
import { type FontPresetKey, getActiveFontPresetKey } from "@/config/fontPresets";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Meddocs";

const fontSizeInitScript = `(function(){try{var s=localStorage.getItem('font-size');if(s==='pequena'){document.documentElement.style.fontSize='13px';}else if(s==='grande'){document.documentElement.style.fontSize='17px';}}catch(e){}})();`;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const roboto = Roboto({
  variable: "--font-roboto",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const libreBodoni = Libre_Bodoni({
  variable: "--font-libre-bodoni",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const FONT_LOADERS: Record<FontPresetKey, { sans: { variable: string }; mono: { variable: string }; sansVar: string; monoVar: string }> = {
  geist: { sans: geistSans, mono: geistMono, sansVar: "--font-geist-sans", monoVar: "--font-geist-mono" },
  inter: { sans: inter, mono: jetbrainsMono, sansVar: "--font-inter", monoVar: "--font-jetbrains-mono" },
  plusJakarta: { sans: plusJakarta, mono: jetbrainsMono, sansVar: "--font-plus-jakarta", monoVar: "--font-jetbrains-mono" },
  roboto: { sans: roboto, mono: jetbrainsMono, sansVar: "--font-roboto", monoVar: "--font-jetbrains-mono" },
  dmSans: { sans: dmSans, mono: jetbrainsMono, sansVar: "--font-dm-sans", monoVar: "--font-jetbrains-mono" },
  nunito: { sans: nunitoSans, mono: jetbrainsMono, sansVar: "--font-nunito-sans", monoVar: "--font-jetbrains-mono" },
  libreBodoni: { sans: publicSans, mono: jetbrainsMono, sansVar: "--font-public-sans", monoVar: "--font-jetbrains-mono" },
};

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Gestão completa de atendimento clínico",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const activeFont = FONT_LOADERS[getActiveFontPresetKey()];
  const bodyFontStyle = {
    "--font-app-sans": `var(${activeFont.sansVar})`,
    "--font-app-mono": `var(${activeFont.monoVar})`,
  } as CSSProperties;

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        className={`${activeFont.sans.variable} ${activeFont.mono.variable} ${libreBodoni.variable} ${publicSans.variable}`}
        style={bodyFontStyle}
      >
        <script dangerouslySetInnerHTML={{ __html: fontSizeInitScript }} />
        <AuthProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem={true} disableTransitionOnChange>
            <FontSizeProvider>
              {children}
            </FontSizeProvider>
          </ThemeProvider>
        </AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#334155",
              color: "#fff",
            },
            success: {
              style: { background: "#059669", color: "#fff" },
            },
            error: {
              style: { background: "#dc2626", color: "#fff" },
            },
          }}
        />
      </body>
    </html>
  );
}
