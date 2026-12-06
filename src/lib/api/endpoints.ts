/**
 * Адреса API и ссылки нашего сайта — все в одном месте.
 *
 * Зачем отдельный файл: если завтра API переедет на другой домен или появится
 * версия `/v2`, правим одну строку здесь, а не ищем URL по всему проекту.
 */

/**
 * Базовый адрес API.
 *
 * Читаем из переменной окружения (файл `.env.local`, он в .gitignore):
 *
 *   API_BASE_URL=http://127.0.0.1:8000/api
 *
 * Бэкенд лежит в папке `backend/` (см. его readme.md: `uv sync`, `migrate`,
 * `seed_demo`, `runserver`). Если переменная НЕ задана — работаем на фикстурах
 * из `fixtures/`: это данные, снятые с сайта колледжа (Joomla), разложенные по
 * форме ответа нашего API. Режим нужен, чтобы верстать без запущенного бэкенда.
 *
 *
 * `NEXT_PUBLIC_*` поддерживаем на случай, если адрес понадобится и в браузере
 * (переменные без префикса NEXT_PUBLIC_ доступны только на сервере).
 */
function resolveApiBaseUrl(): string | null {
  const value = process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;

  // Убираем пробелы и хвостовые слэши: "http://host/api/" → "http://host/api",
  // иначе в склейке получится двойной слэш "//list_header".
  const trimmed = value?.trim().replace(/\/+$/, "");

  return trimmed && trimmed.length > 0 ? trimmed : null;
}

/** Базовый адрес API, вычисленный один раз при старте. `null` — режим фикстур. */
export const API_BASE_URL = resolveApiBaseUrl();

/** Задан ли реальный API (иначе берём фикстуры). */
export const hasApiBaseUrl = API_BASE_URL !== null;

if (process.env.NODE_ENV !== "production" && !hasApiBaseUrl) {
  console.info(
    "[api] API_BASE_URL не задан — данные берутся из фикстур src/lib/api/fixtures/. " +
      "Чтобы ходить в настоящий API, пропиши адрес в .env.local (см. WORKLOG.txt, Шаг 2).",
  );
}

/**
 * Полный адрес запроса: `apiUrl(API_ENDPOINTS.listHeader)`.
 * Вынесено в функцию, потому что в режиме фикстур базового адреса нет вообще —
 * случайно собрать URL «вручную» не получится.
 */
export function apiUrl(path: string): string {
  if (API_BASE_URL === null) {
    throw new Error("API_BASE_URL не задан: режим фикстур не делает сетевых запросов.");
  }

  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** `/abiturientu/dokumenty/` → `abiturientu/dokumenty` (без слэшей по краям). */
function trimSlashes(value: string): string {
  return value.replace(/^\/+/, "").replace(/\/+$/, "");
}

/**
 * Точки входа API бэкенда — пути ОТНОСИТЕЛЬНО базового адреса.
 * Пути сделаны функциями/константами, чтобы нельзя было случайно
 * собрать URL вручную где-то ещё.
 *
 * Два правила, без которых Django отвечает не тем, что мы ждём:
 *  1. Слэш на конце обязателен. На путь без слэша Django отвечает 301, и
 *     fetch идёт вторым запросом (а в части окружений редирект вообще
 *     запрещён) — путь собираем только этими функциями.
 *  2. Категория адресуется ПУТЁМ, а не slug: `dokumenty` лежит внутри
 *     `abiturientu`, поэтому запрос идёт на `/api/abiturientu/dokumenty/`.
 *     У корневой категории путь совпадает со slug. Готовый путь отдаёт
 *     `buildSlugPathMap()` из `django.ts`.
 */
export const API_ENDPOINTS = {
  /** list_header — пункты шапки сайта */
  listHeader: "/list_header/",
  /** list_block — категории-блоки главной (с последними новостями) */
  listBlock: "/list_block/",
  /** get_tree — всё дерево категорий (для карты «slug → slug_path») */
  tree: "/get_tree/",
  /** Одна категория по иерархическому пути */
  category: (slugPath: string) => `/${trimSlashes(slugPath)}/`,
  /** Публикации категории (по умолчанию новости, type=news) */
  posts: (slugPath: string) => `/${trimSlashes(slugPath)}/posts/`,
  /**
   * Одна публикация: `/api/<slug_path>/posts/<post_slug>/`.
   * Бэкенд ищет публикацию внутри категории, поэтому нужны оба сегмента:
   * категория — иерархическим путём, публикация — своим плоским slug.
   */
  post: (slugPath: string, postSlug: string) =>
    `/${trimSlashes(slugPath)}/posts/${encodeURIComponent(trimSlashes(postSlug))}/`,
} as const;

/**
 * Приводит slug к «чистому» виду: " О-Колледже " → "о-колледже".
 * Нужно, потому что slug приходит и из API, и из адресной строки,
 * и оба источника могут содержать лишние пробелы/заглавные буквы.
 */
export function normalizeSlug(slug: string): string {
  return slug.trim().toLowerCase().replace(/\s+/g, "-");
}

/**
 * Внутренняя ссылка на страницу категории нашего сайта.
 * Всегда строится по slug — это и есть правило №4 из TASK.md:
 * `category_id` в ссылки не попадает никогда.
 *
 * Функция заодно защищает от пустого slug и от слэша внутри него
 * (`/category/a/b` — это уже не одна категория, а путь).
 */
export function categoryHref(slug: string): string {
  const normalized = normalizeSlug(slug);

  if (normalized.length === 0 || normalized.includes("/")) {
    throw new Error(`Некорректный slug категории: "${slug}". Ожидается непустая строка без "/".`);
  }

  return `/category/${encodeURIComponent(normalized)}`;
}

/**
 * Внутренняя ссылка на страницу публикации (новости):
 * `/category/<slug раздела>/<slug публикации>`.
 *
 * Как и categoryHref, строится только по slug: `category_id` в адресе не
 * участвует (правило №4 из TASK.md). Второй сегмент — плоский slug публикации,
 * а не полный путь из API (`/novosti/posts/…/`): полный путь привязан к
 * иерархии бэкенда, а наш роут адресует раздел одним сегментом.
 *
 * Оба slug'а проверяются: слэш внутри превратил бы ссылку в другой маршрут,
 * а пустая строка дала бы `/category//` — страницу, которой не существует.
 */
export function postHref(categorySlug: string, postSlug: string): string {
  const normalizedPost = normalizeSlug(postSlug);

  if (normalizedPost.length === 0 || normalizedPost.includes("/")) {
    throw new Error(
      `Некорректный slug публикации: "${postSlug}". Ожидается непустая строка без "/".`,
    );
  }

  return `${categoryHref(categorySlug)}/${encodeURIComponent(normalizedPost)}`;
}

/**
 * Убирает `category_id` (и `categoryId`) из query-строки ссылки, которую
 * прислал API, — например "/novosti?category_id=7&page=2" → "/novosti?page=2".
 * Остальные параметры сохраняются.
 */
export function withoutCategoryId(href: string): string {
  const queryIndex = href.indexOf("?");

  if (queryIndex === -1) {
    return href;
  }

  const path = href.slice(0, queryIndex);
  const params = new URLSearchParams(href.slice(queryIndex + 1));

  params.delete("category_id");
  params.delete("categoryId");

  const query = params.toString();
  return query.length > 0 ? `${path}?${query}` : path;
}
