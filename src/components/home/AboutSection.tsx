import Image from "next/image";
import Link from "next/link";

import { Container } from "@/src/components/Container";
import { ArrowRightIcon, MapPinIcon, PhoneIcon } from "@/src/components/icons";
import { SectionHeading } from "@/src/components/SectionHeading";
import { ABOUT_HREF, MUSEUMS_HREF } from "@/src/lib/api/home";
import type { Block } from "@/src/lib/api/types";
import { SITE } from "@/src/lib/site";

interface AboutSectionProps {
  /** Блок kind="about" — «Колледж сегодня» */
  about: Block | null;
  /** Блок kind="museums" — карточка про музеи справа */
  museums: Block | null;
}

/**
 * «Колледж сегодня»: текст блока слева, карточка музеев и адреса справа.
 *
 * Сетка 12 колонок (7 / 5) повторяет приём донора: широкий текстовый столбец
 * и более узкая боковая карточка, которая не тянется на всю ширину.
 */
export function AboutSection({ about, museums }: AboutSectionProps) {
  if (!about) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <SectionHeading
            eyebrow="О колледже"
            title={about.title}
            description={about.description}
            action={{ href: ABOUT_HREF, label: "Подробнее о колледже" }}
          />

          {/*
           * Адреса и телефон — из SITE, а не из текста блока contacts: в
           * list_block контакты лежат одной строкой «196247, … Телефон: …»,
           * а нам нужны отдельные строки, ссылка tel: и иконки.
           */}
          <ul className="mt-8 space-y-4 border-t border-brand-dark/10 pt-6">
            {SITE.addresses.map((address) => (
              <li key={address} className="flex gap-3 text-sm leading-relaxed text-brand-black/70">
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-brand-blue" />
                <span>
                  <span className="font-semibold text-brand-dark">Учебная площадка: </span>
                  {address}
                </span>
              </li>
            ))}

            <li className="flex gap-3 text-sm text-brand-black/70">
              <PhoneIcon className="mt-0.5 size-4 shrink-0 text-brand-blue" />
              <span>
                <span className="font-semibold text-brand-dark">Приёмная комиссия: </span>
                <a
                  href={SITE.phoneHref}
                  className="underline decoration-brand-blue/40 underline-offset-4 transition-colors hover:text-brand-blue"
                >
                  {SITE.phone}
                </a>
              </span>
            </li>
          </ul>
        </div>

        {museums && (
          <div className="lg:col-span-5">
            {/*
             * Карточка на светлом фоне: синяя эмблема как водяной знак в углу.
             * overflow-hidden обрезает её по скруглению, иначе угол эмблемы
             * вылезает за пределы карточки.
             */}
            <article className="relative isolate overflow-hidden rounded-3xl bg-brand-dark/5 p-7 ring-1 ring-brand-dark/10 sm:p-9">
              <Image
                src={SITE.emblem.blue.src}
                alt=""
                width={SITE.emblem.blue.width}
                height={SITE.emblem.blue.height}
                unoptimized
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -bottom-10 -z-10 h-56 w-auto opacity-[0.07]"
              />

              <p className="text-xs font-semibold tracking-[0.24em] text-brand-blue uppercase">
                Наследие
              </p>

              <h3 className="mt-3 text-2xl leading-snug font-bold text-brand-dark">
                {museums.title}
              </h3>

              {museums.description && (
                <p className="mt-4 text-sm leading-relaxed text-brand-black/65">
                  {museums.description}
                </p>
              )}

              <Link
                href={MUSEUMS_HREF}
                className="group mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-dark"
              >
                Подробнее о музеях
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </article>
          </div>
        )}
      </Container>
    </section>
  );
}
