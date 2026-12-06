import Image from "next/image";
import Link from "next/link";

import { Container } from "@/src/components/Container";
import { ArrowRightIcon } from "@/src/components/icons";
import { SectionHeading } from "@/src/components/SectionHeading";
import { NEWS_HREF } from "@/src/lib/api/home";
import type { Block } from "@/src/lib/api/types";
import { SITE } from "@/src/lib/site";
import { cn } from "@/src/lib/utils";

interface NewsSectionProps {
  /** Блок kind="news" — заголовок секции и описание */
  heading: Block | null;
  /** Блоки kind="news-item" из list_block */
  items: Block[];
}

/**
 * Фоны «обложек» карточек.
 *
 * Настоящих фотографий в данных нет (у новостных блоков нет поля image),
 * поэтому обложка — градиентная заглушка в цветах брендбука с эмблемой.
 * Три варианта чередуются по индексу: соседние карточки не сливаются в одно
 * пятно, но и вёрстка не зависит от содержимого блока.
 *
 * Классы лежат массивом, а не собираются склейкой строк: Tailwind ищет утилиты
 * статическим поиском по файлу, и `bg-${color}` он бы просто не нашёл.
 */
const COVER_TONES = [
  "bg-gradient-to-br from-brand-dark via-brand-dark to-brand-blue",
  "bg-gradient-to-br from-brand-indigo via-brand-blue to-brand-sky",
  "bg-gradient-to-br from-brand-blue via-brand-dark to-brand-indigo",
] as const;

/**
 * Новости: три карточки в ряд (на планшете — две, на телефоне — одна).
 *
 * Карточка собрана из того, что реально есть в данных: подпись-тема
 * (subtitle), заголовок, короткий текст (description) и ссылка «Подробнее».
 * Дат в list_block нет, поэтому вместо даты — тема новости: пустое место под
 * «красивую» дату пришлось бы заполнять выдуманным числом.
 *
 * «Подробнее» ведёт на страницу новости: ссылку считает адаптер Django
 * (postHref) и кладёт в item.href. Если ссылки нет (режим фикстур), остаётся
 * переход в раздел новостей — так кнопка никогда не бывает пустой.
 */
export function NewsSection({ heading, items }: NewsSectionProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <SectionHeading
          title={heading?.title ?? "Новости"}
          description={heading?.description}
          action={{ href: NEWS_HREF, label: "Все новости" }}
        />

        <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <li key={item.id} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-brand-dark/10 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-dark/10">
                {/* Обложка-заглушка: градиент + эмблема + тема новости */}
                <div
                  className={cn(
                    "relative flex h-40 items-end overflow-hidden p-5",
                    COVER_TONES[index % COVER_TONES.length],
                  )}
                >
                  <Image
                    src={SITE.emblem.white.src}
                    alt=""
                    width={SITE.emblem.white.width}
                    height={SITE.emblem.white.height}
                    unoptimized
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-6 -bottom-12 h-44 w-auto opacity-15 transition-transform duration-300 group-hover:scale-105"
                  />

                  {item.subtitle && (
                    <span className="relative rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur-sm">
                      {item.subtitle}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg leading-snug font-bold text-brand-dark text-balance">
                    {item.title}
                  </h3>

                  {item.description && (
                    <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-brand-black/60">
                      {item.description}
                    </p>
                  )}

                  <Link
                    href={item.href ?? NEWS_HREF}
                    className="mt-6 inline-flex items-center gap-2 self-start text-sm font-semibold text-brand-blue transition-colors hover:text-brand-dark"
                  >
                    Подробнее
                    <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
