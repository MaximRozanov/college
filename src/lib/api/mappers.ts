/**
 * Превращение «сырого» JSON от API в наши типы (см. `types.ts`).
 *
 * Здесь происходит три вещи:
 *  1. Валидация через zod — если сервер прислал не то (нет slug, title не строка
 *     и т.п.), мы получаем понятную ошибку с указанием поля, а не `undefined`
 *     где-то в JSX через полэкрана.
 *  2. Нормализация — обрезаем пробелы, приводим slug к нижнему регистру,
 *     считаем `href` (по slug!), определяем внешние ссылки.
 *  3. Сортировка по `position` (это прямо требуется в TASK.md для шапки).
 *
 * Ни один компонент не должен читать сырой JSON напрямую: он берёт результат
 * функций из этого файла через `categories.ts`.
 */

import { z } from "zod";

import { categoryHref, normalizeSlug, withoutCategoryId } from "./endpoints";
import type { Block, Category, HeaderItem, Post } from "./types";

/**
 * Ошибка «API ответил, но формат не тот».
 * Отдельный класс, чтобы в логах и тестах можно было отличить ошибку данных
 * (`ApiValidationError`) от сетевой/HTTP-ошибки (`ApiError` из client.ts).
 */
export class ApiValidationError extends Error {
  /** Список проблем в человекочитаемом виде (по одной на строку). */
  readonly issues: readonly string[];

  constructor(resource: string, issues: readonly string[]) {
    super(`Ответ «${resource}» не прошёл валидацию:\n${issues.join("\n")}`);
    this.name = "ApiValidationError";
    this.issues = issues;
  }
}

/* ------------------------------------------------------------------ */
/* Схемы: как выглядит сырой JSON                                      */
/* ------------------------------------------------------------------ */

/**
 * id может прийти числом (12) или строкой ("12", uuid) — приводим к строке.
 * Если id нет вообще, в мапперах подставим slug (см. `raw.id ?? slug`).
 */
const idSchema = z.union([z.string().min(1), z.number()]).transform((value) => String(value));

/** Обязательный непустой текст (title, slug). Обрезаем пробелы по краям. */
const requiredTextSchema = z.string().trim().min(1);

/** Необязательный текст: null/undefined/"" → null. Так UI проверяет одно условие. */
const optionalTextSchema = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value && value.length > 0 ? value : null));

/**
 * position приводим к числу: API любит отдавать "3" вместо 3.
 * Если поля нет — 0, чтобы сортировка не падала на undefined.
 */
const positionSchema = z
  .coerce.number()
  .nullish()
  .transform((value) => (typeof value === "number" && Number.isFinite(value) ? value : 0));

/**
 * Пункт меню без подпунктов — базовая схема. Из неё строятся оба уровня:
 * и подпункт выпадающего списка, и сам пункт верхнего уровня.
 */
const rawHeaderLeafSchema = z.object({
  id: idSchema.optional(),
  title: requiredTextSchema,
  slug: requiredTextSchema,
  /** Ссылка, если API её отдаёт (внешний раздел, PDF и т.п.) */
  url: z.string().nullish(),
  position: positionSchema,
});

/**
 * Пункт меню верхнего уровня: то же самое + необязательный список подпунктов.
 *
 * Ограничиваемся двумя уровнями (меню → выпадающий список). У сайта-донора
 * вложенность глубже, но в шапке третий уровень всё равно не помещается,
 * а рекурсивная схема (`z.lazy`) заметно усложняет и zod-, и TS-типы.
 * Если API пришлёт третий уровень, он просто отбросится при валидации.
 */
const rawHeaderItemSchema = rawHeaderLeafSchema.extend({
  children: z
    .array(rawHeaderLeafSchema)
    .nullish()
    .transform((value) => value ?? []),
});

const rawHeaderListSchema = z.array(rawHeaderItemSchema);

const rawBlockSchema = z.object({
  id: idSchema.optional(),
  slug: requiredTextSchema,
  title: requiredTextSchema,
  subtitle: optionalTextSchema,
  description: optionalTextSchema,
  /** Тип блока: "hero", "news", ... — если API его отдаёт */
  kind: optionalTextSchema,
  image: optionalTextSchema,
  /**
   * Ссылка на страницу материала. Приходит только из адаптера Django
   * (для карточек-новостей); в фикстурах её нет — тогда карточка не кликабельна.
   */
  href: optionalTextSchema,
  position: positionSchema,
});

const rawBlockListSchema = z.array(rawBlockSchema);

const rawCategorySchema = z.object({
  id: idSchema.optional(),
  slug: requiredTextSchema,
  title: requiredTextSchema,
  description: optionalTextSchema,
  blocks: z
    .array(rawBlockSchema)
    .nullish()
    .transform((value) => value ?? []),
});

/**
 * Один блок содержимого публикации. Все «лишние» для типа поля допустимы и
 * получают пустые значения: так компонент проверяет только `kind`.
 */
const rawPostBlockSchema = z.object({
  kind: requiredTextSchema,
  text: optionalTextSchema,
  /** Уровень заголовка: "2", 2, null → число; нечисло → 0 */
  level: z
    .coerce.number()
    .nullish()
    .transform((value) => (typeof value === "number" && Number.isFinite(value) ? value : 0)),
  items: z
    .array(z.string())
    .nullish()
    .transform((value) => value ?? []),
  ordered: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  url: optionalTextSchema,
  caption: optionalTextSchema,
});

/**
 * Публикация целиком. Это уже форма адаптера Django (`adaptPostDetail`), а не
 * сырой ответ бэкенда: name→title, полный slug→плоский и т.д.
 */
const rawPostSchema = z.object({
  id: idSchema.optional(),
  slug: requiredTextSchema,
  title: requiredTextSchema,
  type: optionalTextSchema,
  coverImage: optionalTextSchema,
  publishedAt: optionalTextSchema,
  category: z.object({
    slug: requiredTextSchema,
    description: optionalTextSchema,
  }),
  content: z
    .array(rawPostBlockSchema)
    .nullish()
    .transform((value) => value ?? []),
  related: z
    .array(rawBlockSchema)
    .nullish()
    .transform((value) => value ?? []),
});

/* ------------------------------------------------------------------ */
/* Вспомогательные функции разбора ответа                              */
/* ------------------------------------------------------------------ */

/**
 * Многие CMS заворачивают ответ в «конверт»: { "data": ... } или { "result": ... }.
 * Разворачиваем один уровень. Если конверта нет — возвращаем как есть.
 */
function unwrapEnvelope(payload: unknown): unknown {
  if (payload !== null && typeof payload === "object" && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>;
    const inner = record.data ?? record.result;

    if (inner !== undefined) {
      return inner;
    }
  }

  return payload;
}

/**
 * Достаёт массив из ответа. Поддерживаем три жизненных варианта:
 *   [...]               — голый массив;
 *   { "data": [...] }   — конверт с массивом;
 *   { "items": [...] }  — конверт с именованным списком.
 * Если ничего не подошло — бросаем ApiValidationError, чтобы не гадать молча.
 */
function extractList(payload: unknown, resource: string): unknown[] {
  const value = unwrapEnvelope(payload);

  if (Array.isArray(value)) {
    return value;
  }

  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;

    for (const key of ["items", "list", "results", "rows"]) {
      const candidate = record[key];

      if (Array.isArray(candidate)) {
        return candidate;
      }
    }
  }

  throw new ApiValidationError(resource, [
    "ожидался массив или объект с массивом в поле data / items / list / results",
  ]);
}

/**
 * Проверяет значение схемой и возвращает типизированный результат.
 * При ошибке собираем все проблемы разом (zod проходит по всем полям,
 * а не падает на первом) и кидаем ApiValidationError.
 */
function parseWithSchema<T>(schema: z.ZodType<T>, value: unknown, resource: string): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new ApiValidationError(resource, z.prettifyError(result.error).split("\n"));
  }

  return result.data;
}

/** Внешняя ли ссылка: "https://..." или протокол-относительная "//cdn...". */
function isExternalHref(href: string): boolean {
  return /^(https?:)?\/\//i.test(href);
}

/**
 * Ссылка на файл: "/docs/prikaz.pdf", "/files/smeta.docx".
 *
 * Такие адреса из API оставляем как есть: это документ, а не раздел сайта,
 * и подменять его на /category/<slug> нельзя — файл по такой ссылке не откроется.
 */
function isFileHref(href: string): boolean {
  return /\/[^/?#]+\.[a-z0-9]{2,5}([?#]|$)/i.test(href);
}

/**
 * Сортировка по position (по возрастанию), БЕЗ изменения исходного массива.
 * Array.prototype.sort в современном JS стабильный: элементы с одинаковой
 * позицией сохранят порядок, в котором их прислал сервер.
 */
export function sortByPosition<T extends { position: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position);
}


/* ------------------------------------------------------------------ */
/* Мапперы: сырой JSON → наши типы                                     */
/* ------------------------------------------------------------------ */

type RawHeaderLeaf = z.output<typeof rawHeaderLeafSchema>;
type RawHeaderItem = z.output<typeof rawHeaderItemSchema>;
type RawBlock = z.output<typeof rawBlockSchema>;

/**
 * Один пункт меню (лист или подпункт) → HeaderItem.
 * `children` здесь всегда пустой: подпункты подставляет toHeaderParent().
 */
function toHeaderItem(raw: RawHeaderLeaf): HeaderItem {
  const slug = normalizeSlug(raw.slug);
  const urlFromApi = raw.url?.trim();
  const apiHref = urlFromApi ? withoutCategoryId(urlFromApi) : null;

  /*
   * Правило №4 TASK.md + шаг 5: внутренняя ссылка строится по slug.
   *
   * API сайта-донора отдаёт свои пути — например
   * "/abiturientam?category_id=42&page=1". У нас разделы живут на
   * /category/<slug>, поэтому путь донора привёл бы к 404 сразу после клика
   * по меню. Ссылку из API берём только в двух случаях: чужой домен
   * (edu.gov.ru) и файл (pdf/docx). Всё остальное — categoryHref(slug).
   */
  const keepApiHref = apiHref !== null && (isExternalHref(apiHref) || isFileHref(apiHref));
  const href = keepApiHref ? apiHref : categoryHref(slug);

  return {
    id: raw.id ?? slug,
    title: raw.title,
    slug,
    href,
    position: raw.position,
    isExternal: isExternalHref(href),
    children: [],
  };
}

/** Пункт верхнего уровня: он же + отсортированные подпункты. */
function toHeaderParent(raw: RawHeaderItem): HeaderItem {
  return {
    ...toHeaderItem(raw),
    children: sortByPosition(raw.children.map(toHeaderItem)),
  };
}

function toBlock(raw: RawBlock): Block {
  const slug = normalizeSlug(raw.slug);

  return {
    id: raw.id ?? slug,
    slug,
    title: raw.title,
    subtitle: raw.subtitle,
    description: raw.description,
    kind: raw.kind,
    image: raw.image,
    href: raw.href,
    position: raw.position,
  };
}

/**
 * `list_header` → пункты меню, отсортированные по position.
 * Это то, что будет рендерить Header.tsx на шаге 3.
 */
export function mapHeaderMenu(payload: unknown): HeaderItem[] {
  const list = extractList(payload, "list_header");
  const parsed = parseWithSchema(rawHeaderListSchema, list, "list_header");

  // Сортируем и верхний уровень, и подпункты: сервер порядок не гарантирует.
  return sortByPosition(parsed.map(toHeaderParent));
}

/**
 * `list_block` → блоки главной страницы, отсортированные по position.
 */
export function mapBlocks(payload: unknown): Block[] {
  const list = extractList(payload, "list_block");
  const parsed = parseWithSchema(rawBlockListSchema, list, "list_block");

  return sortByPosition(parsed.map(toBlock));
}

/**
 * `category/<slug>` → категория с отсортированными блоками.
 */
export function mapCategory(payload: unknown): Category {
  const raw = parseWithSchema(rawCategorySchema, unwrapEnvelope(payload), "category");
  const slug = normalizeSlug(raw.slug);

  return {
    id: raw.id ?? slug,
    slug,
    title: raw.title,
    description: raw.description,
    blocks: sortByPosition(raw.blocks.map(toBlock)),
  };
}

/**
 * `post/<slug_path>/posts/<post_slug>/` → публикация.
 *
 * Адаптер Django уже привёл ответ к нашей форме, поэтому здесь остаются
 * проверка схемы и нормализация slug'ов. `related` сортируются по position —
 * порядок карточек не должен зависеть от того, как их вернул сервер.
 */
export function mapPost(payload: unknown): Post {
  const raw = parseWithSchema(rawPostSchema, unwrapEnvelope(payload), "post");
  const slug = normalizeSlug(raw.slug);

  return {
    id: raw.id ?? slug,
    slug,
    title: raw.title,
    type: raw.type,
    coverImage: raw.coverImage,
    publishedAt: raw.publishedAt,
    category: {
      slug: normalizeSlug(raw.category.slug),
      description: raw.category.description,
    },
    content: raw.content,
    related: sortByPosition(raw.related.map(toBlock)),
  };
}

