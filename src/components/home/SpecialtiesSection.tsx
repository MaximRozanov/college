import Link from "next/link";

import { Container } from "@/src/components/Container";
import { ArrowRightIcon } from "@/src/components/icons";
import { SectionHeading } from "@/src/components/SectionHeading";
import { SPECIALTIES_HREF } from "@/src/lib/api/home";
import type { Block } from "@/src/lib/api/types";
import { cn } from "@/src/lib/utils";

import { SpecialtyIcon, specialtyTone } from "./SpecialtyIcon";

interface SpecialtiesSectionProps {
  /** Блок kind="specialties" — заголовок и вводный текст секции */
  heading: Block | null;
  /** Блоки kind="specialty" из category/spetsialnosti */
  items: Block[];
}

/**
 * Специальности: четыре карточки в ряд на широком экране.
 *
 * Сетка 1 → 2 → 4 колонок: на телефоне карточки идут столбиком (иначе текст
 * сжимается до 3 слов в строку), на планшете — по две, на десктопе — все
 * четыре сразу, как в разделе направлений подготовки у донора.
 */
export function SpecialtiesSection({ heading, items }: SpecialtiesSectionProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section id="specialties" className="scroll-mt-28 bg-brand-dark/5 py-12 sm:py-16">
      <Container>
        <SectionHeading
          eyebrow="Абитуриентам"
          title={heading?.title ?? "Специальности"}
          description={heading?.description}
          action={{ href: SPECIALTIES_HREF, label: "Все специальности" }}
        />

        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id} className="h-full">
              {/*
               * Карточка — <article>: это самодостаточная единица контента
               * (заголовок + описание + ссылка), а не просто оформление.
               */}
              <article className="group flex h-full flex-col rounded-2xl bg-white p-6 ring-1 ring-brand-dark/10 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-dark/10">
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-xl ring-1",
                    specialtyTone(item.slug),
                  )}
                >
                  <SpecialtyIcon slug={item.slug} />
                </span>

                <h3 className="mt-5 text-lg leading-snug font-bold text-brand-dark text-balance">
                  {item.title}
                </h3>

                {item.description && (
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-brand-black/60">
                    {item.description}
                  </p>
                )}

                {/*
                 * Все карточки ведут на общую страницу раздела: отдельных
                 * страниц специальностей в плане нет. Когда появятся — сюда
                 * встанет собственный href, а ссылка на раздел переедет в
                 * заголовок секции.
                 */}
                <Link
                  href={SPECIALTIES_HREF}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-dark"
                >
                  Подробнее
                  <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
