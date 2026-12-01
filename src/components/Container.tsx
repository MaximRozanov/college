import type { ReactNode } from "react";

import { cn } from "@/src/lib/utils";

/**
 * Контейнер сетки: одна ширина и одни боковые отступы для всех секций.
 *
 * Зачем компонент, если это одна строка классов: раньше в шапке эти классы
 * были скопированы трижды, и любая правка (например, `max-w-7xl` → `max-w-6xl`)
 * требовала помнить про все копии. Теперь сетка страницы задаётся здесь.
 *
 *  • max-w-7xl (1280px) — рабочая ширина сайта-донора: на широких мониторах
 *    текст не растягивается на 2000px;
 *  • px-4 / sm:px-6 / lg:px-8 — отступы растут вместе с экраном: 16 → 24 → 32px;
 *  • w-full — чтобы блок внутри flex/grid не сжимался по содержимому.
 *
 * Это всегда <div>: если секции нужен семантический тег, он ставится снаружи
 * (`<section><Container>…`), а не подменяет контейнер.
 */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>
      {children}
    </div>
  );
}
