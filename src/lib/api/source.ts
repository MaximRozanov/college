/**
 * Источник данных: настоящий API или локальные фикстуры.
 *
 * Правило простое и живёт в одном месте:
 *   API_BASE_URL задан   → идём в API (apiFetch) и приводим ответ адаптером;
 *   API_BASE_URL не задан → отдаём JSON из `fixtures/`.
 *
 * Здесь же — единственное место, где формат бэкенда превращается в наш:
 * функции из `django.ts` (name → title, order → position, Editor.js → текст
 * и т.д.). Дальше по конвейеру (zod → нормализация → сортировка) данные уже
 * неотличимы от фикстур, поэтому mappers.ts и компоненты не меняются.
 */

import { ApiError, apiFetch } from "./client";
import {
  adaptBlocks,
  adaptCategory,
  adaptHeaderMenu,
  adaptPostDetail,
  adaptPostSlugs,
  buildSlugPathMap,
} from "./django";
import { API_ENDPOINTS, apiUrl, hasApiBaseUrl } from "./endpoints";
import { blocksFixture, getCategoryFixture, headerFixture } from "./fixtures";

/** Откуда берутся данные в текущем запуске — видно в логах и в отладке. */
export type DataSource = "api" | "fixtures";

export const DATA_SOURCE: DataSource = hasApiBaseUrl ? "api" : "fixtures";

/** Ответ `list_header`: из API (уже приведённый к нашей форме) или из фикстуры. */
export async function loadHeaderPayload(): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    return adaptHeaderMenu(await apiFetch(apiUrl(API_ENDPOINTS.listHeader)));
  }

  return headerFixture;
}

/** Ответ `list_block`: из API (уже приведённый к нашей форме) или из фикстуры. */
export async function loadBlocksPayload(): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    return adaptBlocks(await apiFetch(apiUrl(API_ENDPOINTS.listBlock)));
  }

  return blocksFixture;
}

/**
 * Дерево категорий — нужно только для карты «slug → slug_path».
 *
 * В режиме фикстур отдельного дерева нет: структуры из list_header хватает,
 * потому что глубже двух уровней фикстуры всё равно не содержат.
 */
export async function loadTreePayload(): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    return apiFetch(apiUrl(API_ENDPOINTS.tree));
  }

  return headerFixture;
}

/** Карта «плоский slug → путь в бэкенде» (`dokumenty` → `abiturientu/dokumenty`). */
export async function loadSlugPathMap(): Promise<Record<string, string>> {
  return buildSlugPathMap(await loadTreePayload());
}

/**
 * Ответ `category/<slug_path>` вместе с публикациями раздела.
 *
 * Почему два запроса: `/api/<slug_path>/` отдаёт саму категорию и описание,
 * а карточки материалов лежат в `/api/<slug_path>/posts/`. Запросы
 * независимы, поэтому идут параллельно.
 *
 * Если фикстуры нет — бросаем `ApiError` со статусом 404, как это сделал бы
 * HTTP-сервер. Благодаря этому `getCategory()` одинаково возвращает `null`
 * в обоих режимах, а страница показывает notFound() вместо пустой вёрстки.
 */
export async function loadCategoryPayload(
  slug: string,
  slugPath: string,
): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    const [category, posts] = await Promise.all([
      apiFetch(apiUrl(API_ENDPOINTS.category(slugPath))),
      apiFetch(apiUrl(API_ENDPOINTS.posts(slugPath))),
    ]);

    return adaptCategory(category, posts);
  }

  const payload = getCategoryFixture(slug);

  if (payload === null) {
    throw new ApiError(`Категория «${slug}» отсутствует в фикстурах`, {
      status: 404,
      url: `fixtures:/category/${slug}`,
    });
  }

  return payload;
}

/**
 * Slugs публикаций раздела — для generateStaticParams.
 *
 * В режиме API берём первую страницу `/api/<slug_path>/posts/`: на сборке
 * нужно перечислить существующие страницы новостей, чтобы отдать их статикой.
 * В режиме фикстур публикаций нет (фикстуры описывают только разделы), поэтому
 * список пустой — страницы новостей в этом режиме отвечают 404.
 */
export async function loadPostSlugs(slugPath: string): Promise<string[]> {
  if (DATA_SOURCE === "api") {
    return adaptPostSlugs(await apiFetch(apiUrl(API_ENDPOINTS.posts(slugPath))));
  }

  return [];
}

/**
 * Одна публикация: `/api/<slug_path>/posts/<post_slug>/`.
 *
 * Ответ бэкенда содержит и саму публикацию, и «другие материалы» категории,
 * поэтому второго запроса не нужно. В фикстурах публикаций нет — бросаем 404:
 * getPost() вернёт null, и страница покажет notFound() вместо пустой вёрстки.
 */
export async function loadPostPayload(
  slug: string,
  slugPath: string,
  postSlug: string,
): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    return adaptPostDetail(
      await apiFetch(apiUrl(API_ENDPOINTS.post(slugPath, postSlug))),
      slug,
    );
  }

  throw new ApiError(`Публикация «${postSlug}» недоступна в режиме фикстур`, {
    status: 404,
    url: `fixtures:/category/${slug}/${postSlug}`,
  });
}
