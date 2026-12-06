import Link from "next/link";

import { Container } from "@/src/components/Container";
import { ArrowRightIcon, MapPinIcon } from "@/src/components/icons";
import { SpecialtyIcon, specialtyTone } from "@/src/components/home/SpecialtyIcon";
import type { Block } from "@/src/lib/api/types";
import { cn } from "@/src/lib/utils";

interface ContentGridProps {
  /** Блоки категории из category/<slug> — уже отсортированы по position */
  items: Block[];
}

/**
 * Содержимое категории — карточки её блоков.
 *
 * Стиль повторяет карточки главной (белая плашка, тонкая обводка, подъём и
 * тень при наведении): посетитель пришёл из меню, и раздел не должен
 * выглядеть как другая страница другого сайта.
 *
 * Блоки бывают разных типов (`kind`), и оформление зависит только от него:
 *  • specialty — цветная плашка с иконкой специальности, как на главной;
 *  • address — плашка с меткой на карте: адрес узнаётся с первого взгляда;
 *  • text / news-item / всё остальное — просто заголовок и текст, без иконки,
 *    иначе пришлось бы рисовать бессмысленный глиф для любого типа.
 *
 * Карточка публикации (news-item) ведёт на страницу материала — ссылку считает
 * адаптер Django (postHref). Если ссылки нет (режим фикстур или блок без
 * отдельной страницы), карточка остаётся некликабельной: ссылка «в никуда»
 * хуже, чем её отсутствие.
 */
export function ContentGrid({ items }: ContentGridProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="content-title" className="bg-brand-dark/5 py-12 sm:py-16">
      <Container>
        <h2 id="content-title" className="text-2xl font-bold text-brand-dark sm:text-3xl">
          Материалы раздела
        </h2>

        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="h-full">
              <ContentCard item={item} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** Карточка материала. Ссылка — только если адаптер её посчитал. */
function ContentCard({ item }: { item: Block }) {
  const content = (
    <>
      <BlockIcon item={item} />

      {item.subtitle && (
        <p className="text-xs font-semibold tracking-[0.2em] text-brand-blue uppercase">
          {item.subtitle}
        </p>
      )}

      <h3 className="mt-3 text-lg leading-snug font-bold text-brand-dark text-balance">
        {item.title}
      </h3>

      {item.description && (
        <p className="mt-3 text-sm leading-relaxed text-brand-black/60">
          {item.description}
        </p>
      )}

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

/** Плашка с иконкой — только для типов, у которых иконка есть в проекте. */
function BlockIcon({ item }: { item: Block }) {
  if (item.kind === "specialty") {
    return (
      <span
        className={cn(
          "mb-5 flex size-12 items-center justify-center rounded-xl ring-1",
          specialtyTone(item.slug),
        )}
      >
        <SpecialtyIcon slug={item.slug} />
      </span>
    );
  }

  if (item.kind === "address") {
    return (
      <span className="mb-5 flex size-12 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/25">
        <MapPinIcon className="size-6" />
      </span>
    );
  }

  return null;
}
