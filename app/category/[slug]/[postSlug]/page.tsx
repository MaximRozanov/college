import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PostContent } from "@/src/components/post/PostContent";
import { PostHero } from "@/src/components/post/PostHero";
import { RelatedPosts } from "@/src/components/post/RelatedPosts";
import {
  getCategoryNavigation,
  getHeaderMenu,
  getPost,
  getPostSlugs,
} from "@/src/lib/api/categories";
import { SITE } from "@/src/lib/site";

/**
 * Страница публикации (новости) — динамический роут
 * `/category/<slug раздела>/<slug публикации>`.
 *
 * Почему вложенный роут, а не отдельный `/news/<slug>`: публикации живут
 * внутри категорий (новости — в разделе «Новости»), и адрес повторяет эту
 * структуру. Заодно сохраняются крошки и ссылка «назад в раздел».
 *
 * Данные: getPost() ходит в `/api/<slug_path>/posts/<post_slug>/` (или в
 * фикстуры, но публикаций там нет) и возвращает публикацию вместе с другими
 * материалами раздела. Slug раздела в адресе плоский (`novosti`), а бэкенд
 * ищет категорию по иерархическому пути — путь подставляет getPost().
 *
 * 404: на отсутствующую публикацию getPost() возвращает null (API ответил 404),
 * страница вызывает notFound() и показывает app/not-found.tsx с кодом 404.
 * Остальные ошибки (сеть, 500, битый JSON) не скрываются — это ошибки
 * разработчика, а не пользователя.
 */

/**
 * Значение-заглушка для generateStaticParams.
 *
 * Cache Components требует, чтобы динамический роут вернул хотя бы один набор
 * параметров, иначе сборка падает (empty-generate-static-params). В режиме
 * фикстур публикаций нет вовсе, поэтому отдаём заглушку, а страница её
 * отбрасывает через notFound() ещё до запроса данных.
 */
const STATIC_PLACEHOLDER = "__post__";

/**
 * Какие страницы публикаций собрать заранее.
 *
 * Slug'и берём из меню (там перечислены все разделы), а публикации каждого
 * раздела — из его `/posts/`. На сборке с запущенным бэкендом все новости
 * получают готовый HTML; новая публикация, добавленная после сборки, будет
 * отрисована при первом заходе (dynamicParams по умолчанию true).
 *
 * В режиме фикстур списки пустые — возвращаем заглушку.
 */
export async function generateStaticParams(): Promise<{ slug: string; postSlug: string }[]> {
  const menu = await getHeaderMenu();
  const slugs = new Set<string>();

  for (const item of menu) {
    if (!item.isExternal) {
      slugs.add(item.slug);
    }

    for (const child of item.children) {
      if (!child.isExternal) {
        slugs.add(child.slug);
      }
    }
  }

  const nested = await Promise.all(
    [...slugs].map(async (slug) =>
      (await getPostSlugs(slug)).map((postSlug) => ({ slug, postSlug })),
    ),
  );
  const params = nested.flat();

  return params.length > 0
    ? params
    : [{ slug: STATIC_PLACEHOLDER, postSlug: STATIC_PLACEHOLDER }];
}

/**
 * Требовать полной статики на этапе навигации — по той же причине, что и на
 * странице раздела: иначе notFound() для несуществующей новости срабатывает
 * уже после отправки кода 200, и 404 приходит только со второго захода.
 */
export const ensureStatic = "navigation";

/**
 * Метаданные страницы: <title> и <meta name="description">.
 * Для описания берём описание категории (в самой публикации его нет).
 */
export async function generateMetadata({
  params,
}: PageProps<"/category/[slug]/[postSlug]">): Promise<Metadata> {
  const { slug, postSlug } = await params;
  const post = await getPost(slug, postSlug);

  if (!post) {
    return { title: "Публикация не найдена" };
  }

  return {
    title: post.title,
    description: post.category.description ?? SITE.description,
  };
}

export default async function PostPage({ params }: PageProps<"/category/[slug]/[postSlug]">) {
  const { slug, postSlug } = await params;

  // Заглушка generateStaticParams — не публикация: сразу 404, без запросов.
  if (slug === STATIC_PLACEHOLDER || postSlug === STATIC_PLACEHOLDER) {
    notFound();
  }

  /*
   * Два запроса параллельно: публикация и её место в меню независимы.
   * Пункт меню нужен для крошек («Главная / Новости / …») — в ответе
   * публикации есть только путь категории, но не её название.
   */
  const [post, navigation] = await Promise.all([
    getPost(slug, postSlug),
    getCategoryNavigation(slug),
  ]);

  if (!post) {
    notFound();
  }

  return (
    <>
      <PostHero post={post} category={navigation.item} />
      <PostContent post={post} />
      <RelatedPosts items={post.related} />
    </>
  );
}
