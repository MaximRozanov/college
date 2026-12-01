import type { Metadata } from "next";
import localFont from "next/font/local";

import { Footer } from "@/src/components/Footer";
import { Header } from "@/src/components/Header";
import { SITE } from "@/src/lib/site";

import "./globals.css";

/*
 * Шрифты брендбука — локальные файлы из public/fonts, без запросов к Google
 * Fonts: next/font сам разложит их по /_next, добавит @font-face, preload и
 * метрики фолбэка (это убирает прыжок текста при загрузке).
 *
 *  • Onest — основной текстовый шрифт. Вариативный: один файл на все веса
 *    100–900, поэтому weight задаётся диапазоном.
 *  • Shobhika — акцидентный шрифт для заголовков. Вариативной версии нет,
 *    поэтому два файла: regular (400) и bold (700).
 *
 * `variable` превращает шрифт в CSS-переменную на <html>; в app/globals.css
 * она подключается к Tailwind (font-sans / font-heading).
 */
const onest = localFont({
  src: "../public/fonts/Onest-VariableFont_wght.ttf",
  variable: "--font-onest",
  weight: "100 900",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});

const shobhika = localFont({
  src: [
    { path: "../public/fonts/shobhika_regular.otf", weight: "400", style: "normal" },
    { path: "../public/fonts/shobhika_bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-shobhika",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const metadata: Metadata = {
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${onest.variable} ${shobhika.variable}`}>
      <body className="flex min-h-dvh flex-col bg-white font-sans text-brand-black antialiased">
        {/* Шапка — серверный компонент: меню приходит из getHeaderMenu() */}
        <Header />
        <main className="flex-1">{children}</main>
        {/*
          * Подвал — тоже серверный и тоже на данных API (getHeaderMenu).
          * Стоит в layout, а не в главной: он нужен всем страницам, включая
          * категории шага 5.
          */}
        <Footer />
      </body>
    </html>
  );
}

