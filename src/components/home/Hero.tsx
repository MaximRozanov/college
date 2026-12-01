import Image from "next/image";
import Link from "next/link";

import { Container } from "@/src/components/Container";
import { ADMISSION_HREF, SPECIALTIES_HREF } from "@/src/lib/api/home";
import type { Block } from "@/src/lib/api/types";
import { SITE } from "@/src/lib/site";

import { Stats } from "./Stats";

interface HeroProps {
  /** Блок kind="hero" из list_block (может не прийти) */
  block: Block | null;
  /** Блоки kind="stat" — полоса цифр внизу баннера */
  stats: Block[];
}

/**
 * Баннер — по содержимому, а не «на весь экран».
 *
 * Сначала высота считалась как `calc(100dvh - <шапка>)`: эффектный первый
 * экран, но на ноутбуке 1280×800 под ним не оставалось ни пикселя следующей
 * секции — страница выглядела как один баннер. Теперь высоту задают только
 * отступы (py-12 → sm:py-16) и сам контент, а min-height не задан вовсе:
 * обрезать нечего по определению. На экране 800–900px заголовок, кнопки и
 * полоса цифр целиком помещаются в первый экран (замеры — в 4.13 WORKLOG),
 * а «Колледж сегодня» начинается сразу после прокрутки.
 */
export function Hero({ block, stats }: HeroProps) {
  const title = block?.title ?? SITE.name;
  const description = block?.description ?? SITE.description;

  return (
    <section className="relative isolate overflow-hidden bg-brand-dark text-white">
      {/*
       * Фон: градиент от основного тёмно-синего к brand-indigo (синий Blue 072 C
       * из палитры фонов брендбука). Он лежит отдельным слоем, потому что
       * эмблема ниже должна быть поверх него, но под текстом.
       */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-brand-dark via-brand-dark to-brand-indigo"
      />

      {/*
       * Эмблема — декоративная: aria-hidden и пустой alt (для next/image он
       * обязателен, если картинка не несёт смысла). size по высоте баннера,
       * opacity-10 — работает как водяной знак, не мешая читать текст.
       * На телефоне скрыта: она занимает пол-экрана и лезет под заголовок.
       */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-20 hidden h-[135%] w-auto opacity-10 lg:block"
      >
        <Image
          src={SITE.emblem.white.src}
          alt=""
          width={SITE.emblem.white.width}
          height={SITE.emblem.white.height}
          loading="eager"
          unoptimized
          className="h-full w-auto"
        />
      </div>

      <Container className="relative py-12 sm:py-16">
        <p className="text-xs font-semibold tracking-[0.28em] text-accent-sky uppercase">
          {SITE.city} · с {SITE.foundedYear} года
        </p>

        <h1 className="mt-4 max-w-4xl text-3xl leading-[1.1] font-bold text-white text-balance sm:text-4xl lg:text-5xl">
          {title}
        </h1>

        {/* Девиз колледжа — из SITE.tagline, акцидентным шрифтом брендбука */}
        <p className="mt-5 max-w-2xl border-l-2 border-accent-sky pl-4 font-heading text-lg text-brand-sky sm:text-xl lg:text-2xl">
          {SITE.tagline}
        </p>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
          {description}
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href={ADMISSION_HREF}
            className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-dark shadow-lg shadow-brand-dark/30 transition-colors hover:bg-brand-sky hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark focus-visible:outline-none"
          >
            Приёмная комиссия
          </Link>

          <Link
            href={SPECIALTIES_HREF}
            className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark focus-visible:outline-none"
          >
            Наши специальности
          </Link>
        </div>

        <Stats items={stats} />
      </Container>
    </section>
  );
}
