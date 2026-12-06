import Image from "next/image";
import Link from "next/link";

import { Container } from "@/src/components/Container";
import { categoryHref } from "@/src/lib/api/endpoints";
import type { HeaderItem, Post } from "@/src/lib/api/types";
import { SITE } from "@/src/lib/site";
import { cn, formatPublicationDate } from "@/src/lib/utils";

interface PostHeroProps {
  /** Публикация из getPost(): заголовок, дата, тип */
  post: Post;
  /** Пункт меню раздела, в котором лежит публикация (для крошек и ссылки) */
  category: HeaderItem | null;
}

/** Человекочитаемые названия типов публикаций. */
const TYPE_LABELS: Record<string, string> = {
  news: "Новость",
  description: "Описание раздела",
};

/**
 * Шапка страницы публикации: хлебные крошки, тип, заголовок и дата.
 *
 * Сделана по образцу CategoryHero — тот же тёмно-синий фон и та же эмблема-
 * водяной знак, чтобы переход из раздела в новость не выглядел как другая
 * страница другого сайта. Отличие только в содержимом: вместо описания
 * раздела здесь дата публикации.
 *
 * Ссылку на раздел берём из пункта меню (href уже посчитан в mappers.ts). Если
 * пункта меню нет (категорию не вывели в шапку), собираем её из slug категории,
 * который пришёл вместе с публикацией.
 */
export function PostHero({ post, category }: PostHeroProps) {
  const date = formatPublicationDate(post.publishedAt);

  const categoryTitle = category?.title ?? "Раздел";
  const categoryLink =
    category?.href ??
    (post.category.slug.length > 0 ? categoryHref(post.category.slug) : null);

  const typeLabel = post.type ? (TYPE_LABELS[post.type] ?? null) : null;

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

            {categoryLink && (
              <>
                <li aria-hidden="true" className="text-white/30">
                  /
                </li>

                <li>
                  <Link href={categoryLink} className="transition-colors hover:text-white">
                    {categoryTitle}
                  </Link>
                </li>
              </>
            )}

            <li aria-hidden="true" className="text-white/30">
              /
            </li>

            <li
              aria-current="page"
              className="max-w-[14rem] truncate text-white/90 sm:max-w-sm"
            >
              {post.title}
            </li>
          </ol>
        </nav>

        {typeLabel && (
          <p className="mt-8 text-xs font-semibold tracking-[0.24em] text-accent-sky uppercase">
            {typeLabel}
          </p>
        )}

        <h1
          className={cn(
            "max-w-4xl text-3xl leading-[1.1] font-bold text-balance sm:text-4xl lg:text-5xl",
            typeLabel ? "mt-3" : "mt-8",
          )}
        >
          {post.title}
        </h1>

        {date && <p className="mt-5 text-sm text-white/60">{date}</p>}
      </Container>
    </section>
  );
}
