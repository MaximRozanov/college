"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { HeaderItem } from "@/src/lib/api/types";

/**
 * Один пункт меню.
 *
 * Зачем отдельный компонент: и шапка (Header.tsx), и мобильное меню
 * (MobileMenu.tsx) рисуют одни и те же ссылки. Здесь же собрано правило
 * «внешняя ссылка открывается в новой вкладке» — в одном месте, а не в двух.
 *
 * Правило по TASK.md: href уже готов в HeaderItem — его собрал слой API
 * (по slug либо из url, который отдал сервер), компонент href не вычисляет.
 *
 * Почему клиентский: подсветка активного пункта требует текущего адреса
 * (usePathname). Серверный компонент узнать его не может — layout и шапка
 * статические, а `headers()` сломал бы пререндер. Состояния у компонента нет,
 * поэтому в браузер уезжает только сам компонент, без логики.
 *
 * Как включается подсветка: активному пункту ставится aria-current="page",
 * а внешний вид задают классы `aria-[current=page]:…` у вызывающей стороны —
 * в шапке, в выпадающей панели и в бургере они разные. Так один и тот же
 * атрибут работает и для скринридера, и для стилей.
 */

/** Стрелка «откроется на другом сайте» — видно до клика. */
function ExternalIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6 3h7v7" />
      <path d="M13 3 3 13" />
    </svg>
  );
}

/** Галочка «у пункта есть подпункты»; поворачивается при открытии панели. */
function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

interface MenuLinkProps {
  item: HeaderItem;
  /** Классы ссылки задаёт вызывающий: в шапке и в бургере они разные */
  className?: string;
  /** Показать галочку подпунктов */
  withChevron?: boolean;
}

export function MenuLink({ item, className, withChevron = false }: MenuLinkProps) {
  const pathname = usePathname();

  /*
   * Сравниваем полный путь: внутренние ссылки у нас всегда /category/<slug>
   * (их строит слой API), поэтому хватает строгого равенства. Внешние ссылки
   * активными не бывают — они открываются на другом сайте.
   */
  const isActive = !item.isExternal && pathname === item.href;

  const content = (
    <>
      <span>{item.title}</span>

      {item.isExternal && <ExternalIcon className="size-3 shrink-0 opacity-75" />}

      {withChevron && (
        <ChevronIcon className="size-3 shrink-0 opacity-60 transition-transform duration-200 group-hover:rotate-180" />
      )}
    </>
  );

  // Внешняя ссылка — обычный <a>: next/link для чужого домена не нужен
  // (prefetch всё равно не сработает), а rel/target обязательны по TASK.md.
  if (item.isExternal) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link href={item.href} aria-current={isActive ? "page" : undefined} className={className}>
      {content}
    </Link>
  );
}
