import type { Config } from "tailwindcss";

/**
 * Тема проекта: СПб ГБПОУ «Педагогический колледж им. Н. А. Некрасова».
 *
 * Все значения взяты из брендбука (docs/brandbook/):
 *  - «Основная цветовая палитра.pdf»            → блок brand.*
 *  - «Цветовая палитра фирменных элементов.pdf» → блок accent.*
 *  - «Брендбук … а4.pdf», раздел 3.3 «Палитра фонов» → brand.indigo / brand.sky
 *
 * Шрифты брендбука (Shobhika — заголовки, Onest — текст) подключены через
 * next/font/local в app/layout.tsx (шаг 3). В утилиты Tailwind они попадают не
 * отсюда, а из блока @theme в app/globals.css (--font-sans → Onest,
 * --font-heading → Shobhika): этот файл читается в режиме совместимости,
 * а @theme — родной способ Tailwind v4.
 *
 * В проекте используется Tailwind CSS v4: этот файл подключается к стилям
 * директивой `@config "../tailwind.config.ts";` в app/globals.css.
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Основная палитра (брендбук, раздел 3.1) */
        brand: {
          dark: "#2C346B", // основной тёмно-синий, Pantone 654C
          blue: "#2569AC", // яркий синий, Pantone 301C
          indigo: "#2C34CE", // синий Blue 072 C (палитра фонов, раздел 3.3)
          sky: "#3C8ED3", // светло-синий (палитра фонов, раздел 3.3), Pantone 2995C
          black: "#1A1A1A", // рекомендованный «чёрный», Pantone Neutral Black C
          white: "#FFFFFF", // рекомендованный «белый»
        },
        /* Палитра фирменных элементов (брендбук, раздел 3.2) */
        accent: {
          coral: "#DC7351", // коралловый, Pantone 7416C
          green: "#86BF6B", // зелёный, Pantone 7489C
          orange: "#E89E47", // оранжевый, Pantone 157C
          violet: "#AC8EC1", // сиреневый, Pantone 7446C
          mint: "#80C7BA", // мятный, Pantone 570C
          sky: "#73B5E0", // голубой, Pantone 2915C
        },
      },
    },
  },
};

export default config;
