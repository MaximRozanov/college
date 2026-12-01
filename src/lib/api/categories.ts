/**
 * Запросы к API — «публичный» слой: компоненты вызывают только эти функции.
 *
 * Цепочка вызова одного запроса:
 *   getHeaderMenu()          ← этот файл: кэш + смысл запроса
 *     → loadHeaderPayload()  ← source.ts: API или фикстуры (решает API_BASE_URL)
 *       → apiFetch()         ← client.ts: fetch, таймаут, HTTP-ошибки
 *         → mapHeaderMenu()  ← mappers.ts: zod-валидация, нормализация, сортировка
 *
 * Функции асинхронные и предназначены для серверных компонентов
 * (layout.tsx, page.tsx) — в браузер этот код не попадает.
 */

import { cacheLife } from "next/cache";

import { ApiError } from "./client";
import { normalizeSlug } from "./endpoints";
import { mapBlocks, mapCategory, mapHeaderMenu } from "./mappers";
import { loadBlocksPayload, loadCategoryPayload, loadHeaderPayload } from "./source";
import type { Block, Category, HeaderItem } from "./types";

/*
 * Про кэш.
 *
 * В next.config.ts включён `cacheComponents: true`, и в этой модели fetch по
 * умолчанию НЕ кэшируется. Чтобы данные не запрашивались на каждый заход,
 * помечаем функцию директивой 'use cache' и задаём время жизни через
 * cacheLife('hours') — контент колледжа меняется нечасто, часа кэша достаточно.
 *
 * Важно: cacheLife('hours') — встроенный профиль Next.js (stale 5 мин,
 * revalidate 1 час, expire 1 день). Меняем срок — меняем только строку ниже.
 */

/**
 * `list_header` — пункты шапки, отсортированные по position.
 */
export async function getHeaderMenu(): Promise<HeaderItem[]> {
  "use cache";
  cacheLife("hours");

  const payload = await loadHeaderPayload();

  return mapHeaderMenu(payload);
}

/**
 * `list_block` — блоки главной страницы, отсортированные по position.
 */
export async function getBlocks(): Promise<Block[]> {
  "use cache";
  cacheLife("hours");

  const payload = await loadBlocksPayload();

  return mapBlocks(payload);
}

/**
 * `category/<slug>` — одна категория по slug.
 *
 * Возвращает `null`, если категории нет (API ответил 404) — это штатная
 * ситуация для динамического роута: страница вызовет `notFound()` и покажет
 * 404. Остальные ошибки (сеть, 500, битый JSON) пробрасываем наверх —
 * их должен увидеть разработчик, а не пользователь с пустой страницей.
 */
export async function getCategory(slug: string): Promise<Category | null> {
  "use cache";
  cacheLife("hours");

  const normalizedSlug = normalizeSlug(slug);

  try {
    const payload = await loadCategoryPayload(normalizedSlug);

    return mapCategory(payload);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }

    throw error;
  }
}

/**
 * Где категория находится в меню: её собственный пункт и родитель (если есть).
 *
 * Зачем это нужно странице категории:
 *  • `item.children` — подразделы. В ответе `category/<slug>` вложенности нет,
 *    а в `list_header` она есть: «О колледже» → «История», «Музеи», «Вакансии».
 *    Именно эти подпункты и рисуются сеткой карточек на странице раздела;
 *  • `parent` — для «хлебных крошек»: «Главная / О колледже / История».
 *
 * Ищем по slug, а не по href: href — производная величина (см. mappers.ts),
 * а slug — то, что пришло и из URL, и из данных, и он же ключ маршрута.
 *
 * Возвращаем объект даже для категории, которой нет в меню (например, если
 * slug пришёл из API, но пункт меню не заведён): оба поля будут null, и
 * страница отрисуется без подразделов и без крошек родителя.
 */
export interface CategoryNavigation {
  /** Пункт меню, ссылка которого ведёт на эту категорию */
  item: HeaderItem | null;
  /** Пункт верхнего уровня, в подпунктах которого лежит категория */
  parent: HeaderItem | null;
}

export async function getCategoryNavigation(slug: string): Promise<CategoryNavigation> {
  "use cache";
  cacheLife("hours");

  const normalizedSlug = normalizeSlug(slug);
  const menu = await getHeaderMenu();

  // Сначала проверяем верхний уровень: «Музеи» в фикстурах есть и как
  // самостоятельный пункт, и как подпункт «О колледже» — отдельная страница
  // принадлежит верхнему уровню, поэтому его и считаем «своим» пунктом.
  const topLevel = menu.find((item) => item.slug === normalizedSlug);

  if (topLevel) {
    return { item: topLevel, parent: null };
  }

  for (const item of menu) {
    const child = item.children.find((candidate) => candidate.slug === normalizedSlug);

    if (child) {
      return { item: child, parent: item };
    }
  }

  return { item: null, parent: null };
}
