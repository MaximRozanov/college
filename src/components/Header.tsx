import Image from "next/image";
import Link from "next/link";

import { getHeaderMenu } from "@/src/lib/api/categories";
import type { HeaderItem } from "@/src/lib/api/types";
import { SITE } from "@/src/lib/site";
import { cn } from "@/src/lib/utils";

import { Container } from "./Container";
import { MenuLink } from "./MenuLink";
import { MobileMenu } from "./MobileMenu";

/**
 * Шапка сайта — серверный компонент.
 *
 * Данные приходят только из слоя API: getHeaderMenu() уже сходил в list_header
 * (или взял фикстуру — решает source.ts), проверил ответ схемой zod,
 * нормализовал поля и отсортировал пункты и подпункты по position. Здесь
 * остаётся чистовая вёрстка, никакой работы с данными.
 *
 * Как устроены два уровня:
 *  • верхний — горизонтальный список на широких экранах (xl и больше);
 *  • подпункты — выпадающая панель, которая открывается на наведение мыши И на
 *    фокус (group-focus-within). Поэтому меню работает с клавиатуры и остаётся
 *    серверным компонентом: в браузер не уезжает ни строчки логики;
 *  • на мобильных и планшетах (< xl) меню прячется в бургер — это единственная
 *    клиентская часть шапки, MobileMenu.tsx.
 *
 * Оформление — брендбук: тёмно-синий фон (#2C346B, brand.dark), белый текст и
 * белая версия логотипа. Акценты — из палитры фирменных элементов.
 */

/** Классы пункта верхнего уровня. */
const topLevelLink = cn(
  "relative flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-2",
  "text-sm font-medium text-white/85 transition-colors",
  "hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white focus-visible:outline-none",
  // Подчёркивание акцентным цветом появляется при наведении и при фокусе
  "after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0",
  "after:rounded-full after:bg-accent-sky after:transition-transform after:duration-200",
  "group-hover:after:scale-x-100 group-focus-within:after:scale-x-100",
  // Активный пункт (MenuLink ставит aria-current="page") — как под наведением,
  // но подчёркивание уже развёрнуто: видно, в каком разделе мы находимся.
  "aria-[current=page]:bg-white/10 aria-[current=page]:text-white aria-[current=page]:after:scale-x-100",
);

/**
 * Выпадающая панель подпунктов.
 *
 * `pt-2` — прозрачный отступ между пунктом и карточкой: эти 8 пикселей
 * принадлежат самой панели, поэтому мышь, проходящая через них, меню не
 * закрывает. `invisible` убирает ссылки из Tab-порядка, пока панель закрыта
 * (с одним `opacity-0` Tab «проваливался» бы в невидимые ссылки).
 */
function Dropdown({ items }: { items: HeaderItem[] }) {
  return (
    <div
      className={cn(
        "invisible absolute top-full left-0 z-50 w-72 pt-2 opacity-0",
        "transition duration-150 ease-out group-hover:visible group-hover:opacity-100",
        "group-focus-within:visible group-focus-within:opacity-100",
      )}
    >
      <ul className="overflow-hidden rounded-xl border border-brand-dark/10 bg-white py-1.5 shadow-xl shadow-brand-dark/25">
        {items.map((child) => (
          <li key={child.id}>
            <MenuLink
              item={child}
              className={cn(
                "flex items-center gap-2 border-l-2 border-transparent px-4 py-2.5",
                "text-sm text-brand-dark transition-colors",
                "hover:border-accent-sky hover:bg-brand-dark/5 hover:text-brand-blue",
                "focus-visible:border-accent-sky focus-visible:bg-brand-dark/5 focus-visible:outline-none",
                // Активный подпункт (aria-current="page" от MenuLink)
                "aria-[current=page]:border-accent-sky aria-[current=page]:bg-brand-dark/5",
                "aria-[current=page]:font-semibold aria-[current=page]:text-brand-blue",
              )}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Header() {
  const menu = await getHeaderMenu();

  return (
    <header className="sticky top-0 z-50 bg-brand-dark text-white shadow-md shadow-brand-dark/20">
      {/* Верхняя полоса: девиз и телефон. На телефонах её нет — там каждый пиксель на счету */}
      <div className="hidden bg-brand-indigo sm:block">
        <Container className="flex items-center justify-between gap-4 py-1.5 text-xs text-white/80">
          <p className="truncate">{SITE.tagline}</p>
          <a
            href={SITE.phoneHref}
            className="shrink-0 font-medium text-white/90 transition-colors hover:text-white hover:underline"
          >
            {SITE.phone}
          </a>
        </Container>
      </div>

      <Container className="flex items-center gap-4 py-3">
        <Link
          href="/"
          aria-label={`${SITE.name} — на главную`}
          className="shrink-0 rounded-md focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          {/*
           * SVG отдаём как есть (unoptimized): оптимизатор картинок для
           * вектора бесполезен, а размеры берём из viewBox.
           * loading="eager" — логотип в первом экране, ленивая загрузка тут вредна.
           */}
          <Image
            src={SITE.logo.src}
            alt={SITE.logo.alt}
            width={SITE.logo.width}
            height={SITE.logo.height}
            loading="eager"
            unoptimized
            className="h-10 w-auto sm:h-12"
          />
        </Link>

        <nav aria-label="Главное меню" className="ml-auto hidden xl:block">
          <ul className="flex items-center gap-1">
            {menu.map((item) => (
              <li key={item.id} className="group relative">
                <MenuLink
                  item={item}
                  className={topLevelLink}
                  withChevron={item.children.length > 0}
                />

                {item.children.length > 0 && <Dropdown items={item.children} />}
              </li>
            ))}
          </ul>
        </nav>

        <MobileMenu items={menu} className="ml-auto xl:ml-0" />
      </Container>
    </header>
  );
}
