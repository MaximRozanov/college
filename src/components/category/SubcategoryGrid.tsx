import Link from "next/link";

import { Container } from "@/src/components/Container";
import { ArrowRightIcon } from "@/src/components/icons";
import type { HeaderItem } from "@/src/lib/api/types";
import { cn } from "@/src/lib/utils";

interface SubcategoryGridProps {
  /** Подпункты пункта меню этой категории (у листовых категорий массив пуст) */
  items: HeaderItem[];
}

/**
 * Подразделы категории — сетка карточек-ссылок.
 *
 * Откуда берутся «дети»: в ответе `category/<slug>` вложенности нет, она живёт
 * в меню (`list_header`). Поэтому список приходит из getCategoryNavigation(),
 * а не из самой категории — там, где CMS реально хранит структуру разделов.
 *
 * Карточка сделана ссылкой целиком (а не «карточка + ссылка внутри»): на
 * телефоне попасть по большой области проще, а вложенная ссылка внутри ссылки
 * была бы невалидным HTML и ломала бы работу с клавиатуры.
 */
export function SubcategoryGrid({ items }: SubcategoryGridProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="subcategories-title" className="py-12 sm:py-16">
      <Container>
        <h2 id="subcategories-title" className="text-2xl font-bold text-brand-dark sm:text-3xl">
          В этом разделе
        </h2>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="h-full">
              <SubcategoryCard item={item} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** Одна карточка-ссылка. Внешние ссылки открываются в новой вкладке. */
function SubcategoryCard({ item }: { item: HeaderItem }) {
  const className = cn(
    "group flex h-full items-start justify-between gap-4 rounded-2xl bg-white p-6",
    "ring-1 ring-brand-dark/10 transition duration-200",
    "hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-dark/10",
    "focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:outline-none",
  );

  const content = (
    <>
      <span className="text-base leading-snug font-semibold text-brand-dark text-balance">
        {item.title}
      </span>

      <ArrowRightIcon className="mt-0.5 size-4 shrink-0 text-brand-blue transition-transform group-hover:translate-x-0.5" />
    </>
  );

  if (item.isExternal) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link href={item.href} className={className}>
      {content}
    </Link>
  );
}
