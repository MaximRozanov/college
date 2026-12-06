import Link from "next/link";

import { Container } from "@/src/components/Container";
import { ArrowRightIcon } from "@/src/components/icons";
import type { Block } from "@/src/lib/api/types";
import { cn } from "@/src/lib/utils";

interface RelatedPostsProps {
  /** Другие материалы раздела из ответа post/<slug>/other_posts */
  items: Block[];
}

/**
 * «Другие материалы раздела» — карточки внизу страницы публикации.
 *
 * Данные приходят из того же ответа, что и сама публикация (`other_posts`),
 * поэтому дополнительных запросов нет. Каждая карточка ведёт на страницу
 * материала: href уже посчитан адаптером (postHref), а если его нет — карточка
 * остаётся без ссылки, а не ведёт «в никуда».
 *
 * Оформление повторяет карточки страницы раздела (ContentGrid): посетитель
 * должен узнавать элементы, а не привыкать к новому виду на каждой странице.
 */
export function RelatedPosts({ items }: RelatedPostsProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="related-title" className="bg-brand-dark/5 py-12 sm:py-16">
      <Container>
        <h2 id="related-title" className="text-2xl font-bold text-brand-dark sm:text-3xl">
          Другие материалы раздела
        </h2>

        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="h-full">
              <RelatedCard item={item} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** Карточка чужой публикации. Ссылка — только если адаптер её посчитал. */
function RelatedCard({ item }: { item: Block }) {
  const content = (
    <>
      {item.subtitle && (
        <p className="text-xs font-semibold tracking-[0.2em] text-brand-blue uppercase">
          {item.subtitle}
        </p>
      )}

      <h3 className="mt-3 text-lg leading-snug font-bold text-brand-dark text-balance">
        {item.title}
      </h3>

      {item.href && (
        <span className="mt-5 inline-flex items-center gap-2 self-start text-sm font-semibold text-brand-blue transition-colors group-hover:text-brand-dark">
          Читать
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      )}
    </>
  );

  const className = "flex h-full flex-col rounded-2xl bg-white p-6 ring-1 ring-brand-dark/10";

  if (!item.href) {
    return <article className={className}>{content}</article>;
  }

  return (
    <Link
      href={item.href}
      className={cn(
        className,
        "group transition duration-200",
        "hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-dark/10",
        "focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:outline-none",
      )}
    >
      {content}
    </Link>
  );
}
