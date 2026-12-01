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
 *   API_BASE_URL=http://localhost:8000/api
 *
 * Если переменная НЕ задана — работаем на фикстурах из `fixtures/`:
 * публичного API с эндпоинтами list_header / list_block / category у сайта
 * колледжа нет (это Joomla, /api/* там отдаёт HTML-404), поэтому данные для
 * разработки взяты с живого сайта и лежат в JSON.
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

/**
 * Точки входа API из TASK.md — пути ОТНОСИТЕЛЬНО базового адреса.
 * Пути сделаны функциями/константами, чтобы нельзя было случайно
 * собрать URL вручную где-то ещё.
 */
export const API_ENDPOINTS = {
  /** list_header — пункты шапки сайта */
  listHeader: "/list_header",
  /** list_block — блоки главной страницы */
  listBlock: "/list_block",
  /** category/<slug> — одна категория. id категории в URL не используется! */
  category: (slug: string) => `/category/${encodeURIComponent(normalizeSlug(slug))}`,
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
