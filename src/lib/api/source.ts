/**
 * Источник данных: настоящий API или локальные фикстуры.
 *
 * Правило простое и живёт в одном месте:
 *   API_BASE_URL задан   → идём в API (apiFetch);
 *   API_BASE_URL не задан → отдаём JSON из `fixtures/`.
 *
 * Компоненты об этом ничего не знают: они вызывают функции из `categories.ts`,
 * а те — функции отсюда. Формат ответа в обоих случаях одинаковый (`unknown`),
 * поэтому дальше по конвейеру (zod → нормализация → сортировка) разницы нет.
 */

import { ApiError, apiFetch } from "./client";
import { API_ENDPOINTS, apiUrl, hasApiBaseUrl } from "./endpoints";
import { blocksFixture, getCategoryFixture, headerFixture } from "./fixtures";

/** Откуда берутся данные в текущем запуске — видно в логах и в отладке. */
export type DataSource = "api" | "fixtures";

export const DATA_SOURCE: DataSource = hasApiBaseUrl ? "api" : "fixtures";

/** Ответ `list_header`: из API или из фикстуры. */
export async function loadHeaderPayload(): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    return apiFetch(apiUrl(API_ENDPOINTS.listHeader));
  }

  return headerFixture;
}

/** Ответ `list_block`: из API или из фикстуры. */
export async function loadBlocksPayload(): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    return apiFetch(apiUrl(API_ENDPOINTS.listBlock));
  }

  return blocksFixture;
}

/**
 * Ответ `category/<slug>`: из API или из фикстуры.
 *
 * Если фикстуры нет — бросаем `ApiError` со статусом 404, как это сделал бы
 * HTTP-сервер. Благодаря этому `getCategory()` одинаково возвращает `null`
 * в обоих режимах, а страница показывает notFound() вместо пустой вёрстки.
 */
export async function loadCategoryPayload(slug: string): Promise<unknown> {
  if (DATA_SOURCE === "api") {
    return apiFetch(apiUrl(API_ENDPOINTS.category(slug)));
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
