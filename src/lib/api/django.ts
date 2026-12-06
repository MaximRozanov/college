/**
 * Адаптер ответов Django → форма, которую уже умеют читать `mappers.ts`.
 *
 * Зачем он нужен. Бэкенд (`backend/`) — источник истины, и его формат отличается
 * от того, что ждёт наш слой валидации:
 *
 *   бэкенд                                    наш слой
 *   ──────                                    ────────
 *   name                                      title
 *   order                                     position
 *   news[] (у категории-блока)                блоки kind="news-item"
 *   description = объект поста Editor.js      description = строка
 *   /api/<slug_path>/ (путь, а не slug)       /category/<slug> (плоский slug)
 *
 * Вместо того чтобы переписывать zod-схемы и все компоненты, здесь сырой JSON
 * бэкенда приводится к «каноническому» виду (такому же, как в `fixtures/`),
 * и дальше конвейер не меняется:
 *
 *   apiFetch() → adapt…() → zod-схема (mappers.ts) → компоненты
 *
 * Важно: адаптер НЕ прячет ошибки бэкенда. Если в ответе нет slug или name,
 * бросается ApiValidationError с именем поля — как это делает mappers.ts.
 */

import { normalizeSlug } from "./endpoints";
import { ApiValidationError } from "./mappers";

/* ------------------------------------------------------------------ */
/* Безопасное чтение «сырого» JSON                                     */
/* ------------------------------------------------------------------ */

type JsonObject = Record<string, unknown>;

/** Объект (не массив, не null) или null. */
function asRecord(value: unknown): JsonObject | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

/** Массив или пустой массив — чтобы не проверять `Array.isArray` в цикле. */
function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** id из Django (число) → строка; пустое значение → undefined. */
function asId(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return undefined;
}

/** Непустая строка (или число как строка) или null. */
function asText(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

/** Обязательный текст: пусто → ApiValidationError (а не тихий `undefined`). */
function requireText(value: unknown, resource: string, field: string): string {
  const text = asText(value);

  if (text === null) {
    throw new ApiValidationError(resource, [
      `поле «${field}» отсутствует или пустое`,
    ]);
  }

  return text;
}

/** order → position: "3", 3 и null превращаются в число (null → 0). */
function asNumber(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);

  return Number.isFinite(number) ? number : 0;
}

/* ------------------------------------------------------------------ */
/* list_header → массив пунктов меню                                   */
/* ------------------------------------------------------------------ */

/**
 * Ответ `/api/list_header/`:
 *   [{ id, name, slug, order, site_location, children: [{ id, name, slug, order }] }]
 *
 * Превращается в форму фикстуры:
 *   [{ id, title, slug, position, children: [{ id, title, slug, position }] }]
 *
 * Поля `site_location` и `url` в ответе бэкенда отсутствуют, поэтому ссылку
 * на страницу раздела построит mappers.ts: /category/<slug>.
 */
export function adaptHeaderMenu(payload: unknown): unknown {
  const resource = "list_header";

  return asArray(payload).map((node) => {
    const raw = asRecord(node) ?? {};

    const children = asArray(raw.children).map((child) => {
      const item = asRecord(child) ?? {};

      return {
        id: asId(item.id),
        title: requireText(item.name, `${resource} (подпункт)`, "name"),
        slug: requireText(item.slug, `${resource} (подпункт)`, "slug"),
        position: asNumber(item.order),
      };
    });

    return {
      id: asId(raw.id),
      title: requireText(raw.name, resource, "name"),
      slug: requireText(raw.slug, resource, "slug"),
      position: asNumber(raw.order),
      children,
    };
  });
}

/* ------------------------------------------------------------------ */
/* list_block → блоки главной                                          */
/* ------------------------------------------------------------------ */

/** Карточки новостей на главной. */
const NEWS_ITEM_KIND = "news-item";

/** Заголовок секции новостей. */
const NEWS_HEADING_KIND = "news";

/**
 * Ответ `/api/list_block/`:
 *   [{ id, name, slug, order, news: [{ id, name, slug, type, cover_image_url, … }] }]
 *
 * Бэкенд отдаёт категории-блоки, а главная работает с «плоским» списком
 * блоков. Поэтому на каждую категорию получаются:
 *   • один блок kind="news" — заголовок секции (название категории);
 *   • по блоку kind="news-item" на каждую новость.
 *
 * Новости дедуплицируются по id: в бэкенде один и тот же список последних
 * новостей приходит в каждом блоке, и без дедупликации на главной появились
 * бы одинаковые карточки.
 *
 * `PostListSerializer` не отдаёт содержимое публикации, поэтому у карточки
 * нет текста (description = null): в подписи стоит название категории.
 */
export function adaptBlocks(payload: unknown): unknown {
  const blocks: unknown[] = [];
  const seenPosts = new Set<string>();

  for (const node of asArray(payload)) {
    const raw = asRecord(node) ?? {};

    const categorySlug = requireText(raw.slug, "list_block", "slug");
    const categoryTitle = requireText(raw.name, "list_block", "name");
    const categoryId = asId(raw.id) ?? categorySlug;
    const order = asNumber(raw.order);

    blocks.push({
      id: `block-${categoryId}`,
      slug: `${categorySlug}-heading`,
      kind: NEWS_HEADING_KIND,
      title: categoryTitle,
      position: order * 1000,
    });

    asArray(raw.news).forEach((post, index) => {
      const item = asRecord(post) ?? {};
      const postSlug = requireText(item.slug, "list_block.news", "slug");
      const postId = asId(item.id) ?? postSlug;

      if (seenPosts.has(postId)) {
        return;
      }

      seenPosts.add(postId);

      blocks.push({
        id: `post-${postId}`,
        slug: `${categorySlug}-${postSlug}`,
        kind: NEWS_ITEM_KIND,
        title: requireText(item.name, "list_block.news", "name"),
        subtitle: categoryTitle,
        image: asText(item.cover_image_url) ?? undefined,
        position: order * 1000 + index + 1,
      });
    });
  }

  return blocks;
}

/* ------------------------------------------------------------------ */
/* category/<slug_path> → категория                                    */
/* ------------------------------------------------------------------ */

/** Подписи типов публикаций для карточек (тип → текст над заголовком). */
const POST_TYPE_LABELS: Record<string, string> = {
  news: "Новость",
  description: "Описание раздела",
};

/**
 * Ответ `/api/<slug_path>/`:
 *   { id, name, slug, slug_path, order, site_location,
 *     description: { id, name, slug, content, updated_at } | null,
 *     children: [{ id, name, slug, order }] }
 *
 * Плюс ответ `/api/<slug_path>/posts/` — публикации раздела
 * (`{ count, next, previous, results: [...] }`).
 *
 * Что получается:
 *   • title       ← name;
 *   • description ← текст из Editor.js-объекта description.content;
 *   • blocks      ← публикации раздела (карточки ContentGrid).
 *
 * Подразделы сюда не попадают: они приходят из меню (getCategoryNavigation),
 * как и раньше — см. комментарий в categories.ts.
 */
export function adaptCategory(payload: unknown, postsPayload: unknown): unknown {
  const raw = asRecord(payload) ?? {};
  const descriptionPost = asRecord(raw.description);

  return {
    id: asId(raw.id),
    slug: requireText(raw.slug, "category", "slug"),
    title: requireText(raw.name, "category", "name"),
    description: descriptionPost
      ? editorJsToText(descriptionPost.content)
      : null,
    blocks: adaptPosts(postsPayload),
  };
}

/**
 * Список публикаций → блоки для ContentGrid.
 *
 * DRF отдаёт страницу в конверте `{ results: [...] }`, но адаптер понимает и
 * голый массив — на случай, если пагинацию на бэкенде отключат.
 */
export function adaptPosts(payload: unknown): unknown[] {
  const raw = asRecord(payload);
  const list = Array.isArray(payload) ? payload : asArray(raw?.results);

  return list.map((post, index) => {
    const item = asRecord(post) ?? {};
    const slug = requireText(item.slug, "posts", "slug");
    const type = asText(item.type) ?? "news";

    return {
      id: asId(item.id) ?? slug,
      slug,
      kind: type,
      title: requireText(item.name, "posts", "name"),
      subtitle: POST_TYPE_LABELS[type] ?? null,
      image: asText(item.cover_image_url) ?? undefined,
      position: index,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Editor.js → простой текст                                           */
/* ------------------------------------------------------------------ */

/**
 * Editor.js отдаёт не строку, а объект:
 *   { time, version, blocks: [{ type: "paragraph", data: { text: "…" } }] }
 *
 * Нам нужен обычный текст: он идёт в <p> под заголовком раздела и в
 * <meta name="description">. HTML-теги внутри текста (`<b>`, `<a href>`) не
 * поддерживаются компонентами, поэтому они вырезаются.
 *
 * Абзацы склеиваются пробелом: CategoryHero рисует один <p>, где перевод
 * строки всё равно свернётся в пробел.
 */
export function editorJsToText(content: unknown): string | null {
  const raw = asRecord(content);

  if (raw === null) {
    return null;
  }

  const parts: string[] = [];

  for (const block of asArray(raw.blocks)) {
    const data = asRecord(asRecord(block)?.data);

    if (data === null) {
      continue;
    }

    const text = stripHtml(data.text);

    if (text !== null) {
      parts.push(text);
    }

    // Блок «список»: Editor.js хранит строки в data.items.
    for (const item of asArray(data.items)) {
      const itemText = stripHtml(item);

      if (itemText !== null) {
        parts.push(itemText);
      }
    }
  }

  return parts.length > 0 ? parts.join(" ") : null;
}

/** Строка без HTML-тегов и лишних пробелов. */
function stripHtml(value: unknown): string | null {
  const text = asText(value);

  if (text === null) {
    return null;
  }

  const plain = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

  return plain.length > 0 ? plain : null;
}

/* ------------------------------------------------------------------ */
/* Дерево категорий → карта «slug → slug_path»                         */
/* ------------------------------------------------------------------ */

/**
 * Карта «плоский slug → путь в бэкенде»: `dokumenty` → `abiturientu/dokumenty`.
 *
 * Зачем. Наш роут — `/category/<slug>` (один сегмент), а бэкенд ищет категорию
 * по иерархическому пути `/api/<slug_path>/`. Один и тот же slug может жить в
 * разных ветках, поэтому угадать путь нельзя — его надо взять из дерева.
 *
 * Путь собирается из вложенности (`parent/child`), поэтому `get_tree` подходит
 * лучше, чем `list_header`: там дерево целиком, а не только шапка.
 *
 * Ключ нормализуется (`normalizeSlug`), значение — реальные slug из CMS:
 * если в CMS slug с заглавной буквой, запрос уйдёт с ней.
 * При совпадении slug'ов в разных ветках побеждает первый по порядку обхода:
 * плоский роут физически не может различить такие категории (см. документ
 * INTEGRACIA-FRONT-BACK.txt, раздел про ограничения).
 */
export function buildSlugPathMap(payload: unknown): Record<string, string> {
  const map: Record<string, string> = {};

  const walk = (nodes: unknown[], prefix: string): void => {
    for (const node of nodes) {
      const raw = asRecord(node);

      if (raw === null) {
        continue;
      }

      const slug = asText(raw.slug);

      if (slug === null) {
        continue;
      }

      const path = prefix.length > 0 ? `${prefix}/${slug}` : slug;

      if (!Object.prototype.hasOwnProperty.call(map, normalizeSlug(slug))) {
        map[normalizeSlug(slug)] = path;
      }

      walk(asArray(raw.children), path);
    }
  };

  // `get_tree` отвечает массивом, фикстура list_header — конвертом { data: [...] }.
  const envelope = asRecord(payload);
  const roots = Array.isArray(payload) ? payload : asArray(envelope?.data);

  walk(roots, "");

  return map;
}
