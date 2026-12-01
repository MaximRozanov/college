import { Container } from "@/src/components/Container";
import { MapPinIcon } from "@/src/components/icons";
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
 * Карточки не кликабельны: отдельных страниц у блоков нет (в плане их нет),
 * а ссылка «в никуда» хуже, чем её отсутствие.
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
              <article className="flex h-full flex-col rounded-2xl bg-white p-6 ring-1 ring-brand-dark/10">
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
              </article>
            </li>
          ))}
        </ul>
      </Container>
    </section>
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
