import Image from "next/image";
import Link from "next/link";

import { Container } from "@/src/components/Container";
import type { HeaderItem } from "@/src/lib/api/types";
import { SITE } from "@/src/lib/site";

interface CategoryHeroProps {
  /** Заголовок категории (поле title ответа category/<slug>) */
  title: string;
  /** Описание категории; в данных его может не быть */
  description: string | null;
  /** Родительский пункт меню — из него собирается вторая «крошка» */
  parent: HeaderItem | null;
}

/**
 * Шапка страницы категории: хлебные крошки, заголовок, описание.
 *
 * Почему отдельный компонент, а не разметка в page.tsx: страница категории —
 * единственное место, где нужен <h1> (на главной он в hero), и хочется, чтобы
 * он выглядел так же, как первый экран главной: тот же тёмно-синий фон, та же
 * эмблема-водяной знак, тот же акцидентный шрифт. Здесь это собрано один раз.
 *
 * Крошки строятся по данным, а не по разбору URL: «Главная / О колледже /
 * История» — это ссылка на главную, ссылка на родительский раздел (href уже
 * готов в HeaderItem) и текущая страница текстом с aria-current="page".
 */
export function CategoryHero({ title, description, parent }: CategoryHeroProps) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-dark text-white">
      {/*
        * Эмблема брендбука как водяной знак: белая версия и opacity-10, чтобы
        * не мешать тексту. aria-hidden — это декорация, скринридер её пропускает.
        */}
      <Image
        src={SITE.emblem.white.src}
        alt=""
        width={SITE.emblem.white.width}
        height={SITE.emblem.white.height}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -right-10 -z-10 h-[130%] w-auto -translate-y-1/2 opacity-10"
      />

      <Container className="py-12 sm:py-16">
        <nav aria-label="Хлебные крошки" className="text-xs text-white/60">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <li>
              <Link href="/" className="transition-colors hover:text-white">
                Главная
              </Link>
            </li>

            <li aria-hidden="true" className="text-white/30">
              /
            </li>

            {parent && (
              <>
                <li>
                  <Link href={parent.href} className="transition-colors hover:text-white">
                    {parent.title}
                  </Link>
                </li>

                <li aria-hidden="true" className="text-white/30">
                  /
                </li>
              </>
            )}

            <li aria-current="page" className="text-white/90">
              {title}
            </li>
          </ol>
        </nav>

        <p className="mt-8 text-xs font-semibold tracking-[0.24em] text-accent-sky uppercase">
          {parent ? parent.title : "Раздел"}
        </p>

        <h1 className="mt-3 max-w-4xl text-3xl leading-[1.1] font-bold text-balance sm:text-4xl lg:text-5xl">
          {title}
        </h1>

        {description && (
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            {description}
          </p>
        )}
      </Container>
    </section>
  );
}
