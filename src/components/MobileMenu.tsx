"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { HeaderItem } from "@/src/lib/api/types";
import { cn } from "@/src/lib/utils";

import { MenuLink } from "./MenuLink";

/**
 * Мобильное меню (бургер) — единственный клиентский компонент в шапке.
 *
 * Почему клиентский: панель должна закрываться сама после перехода по ссылке
 * и по Esc. На чистом CSS/HTML это делается через <details>, но тогда открытое
 * меню остаётся висеть поверх новой страницы — на телефоне это выглядит как
 * зависший интерфейс.
 *
 * Данные (items) приходят из серверного Header.tsx как обычные объекты:
 * HeaderItem — плоская структура без функций, её спокойно можно передать в
 * клиентский компонент.
 */

interface MobileMenuProps {
  items: HeaderItem[];
  className?: string;
}

export function MobileMenu({ items, className }: MobileMenuProps) {
  /*
   * Состояние — путь, на котором меню открыли, а не флаг «открыто».
   * Открытость вычисляется: после перехода pathname меняется, поэтому меню
   * закрывается само, без useEffect(() => setOpen(false), [pathname]) —
   * синхронный setState в эффекте даёт лишний рендер и запрещён правилом
   * react-hooks/set-state-in-effect.
   */
  const [openedPath, setOpenedPath] = useState<string | null>(null);
  const pathname = usePathname();
  const open = openedPath === pathname;

  function toggleMenu() {
    setOpenedPath((current) => (current === pathname ? null : pathname));
  }

  // Esc закрывает меню, как любой оверлей.
  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenedPath(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <div className={cn("xl:hidden", className)}>
      <button
        type="button"
        onClick={toggleMenu}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Закрыть меню" : "Открыть меню"}
        className={cn(
          "flex size-10 items-center justify-center rounded-md text-white transition-colors",
          "hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none",
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          aria-hidden="true"
          className="size-6"
        >
          {open ? (
            <>
              <path d="m6 6 12 12" />
              <path d="M18 6 6 18" />
            </>
          ) : (
            <>
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </>
          )}
        </svg>
      </button>

      {open && (
        /*
         * absolute inset-x-0 top-full — панель на всю ширину шапки, сразу под
         * ней. Считается от <header> (у него position: sticky), поэтому
         * вёрстка не зависит от ширины контейнера с логотипом.
         */
        <div
          id="mobile-menu"
          className={cn(
            "absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto",
            "border-t border-white/10 bg-brand-dark px-4 pt-2 pb-6 shadow-2xl shadow-brand-dark/40",
          )}
        >
          <nav aria-label="Мобильное меню">
            <ul className="divide-y divide-white/10">
              {items.map((item) => (
                <li key={item.id} className="py-1.5">
                  <MenuLink
                    item={item}
                    className="flex items-center gap-2 py-1.5 text-base font-medium text-white/95 transition-colors hover:text-white aria-[current=page]:text-white"
                  />

                  {/* Подпункты на мобильных не прячем в аккордеон: лишний тап
                      ради двух-четырёх ссылок только мешает */}
                  {item.children.length > 0 && (
                    <ul className="mt-1 mb-1 ml-1 space-y-0.5 border-l border-white/15 pl-3">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <MenuLink
                            item={child}
                            className="flex items-center gap-2 py-1.5 text-sm text-white/70 transition-colors hover:text-white"
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
