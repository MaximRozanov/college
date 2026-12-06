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
 * Отдельная тонкость — формат slug. После обновления бэкенда поле `slug` у
 * категорий и публикаций содержит ПОЛНЫЙ путь с слэшами:
 *   категория:  "/abiturientam/dokumenty/"
 *   публикация: "/novosti/posts/universitet-obyavlyaet…/"
 * Наш сайт адресует раздел одним сегментом (`/category/<slug>`), поэтому все
 * такие значения прогоняются через flattenSlug()/postSlugFromPath() и наружу
 * (в mappers и компоненты) уже не попадают.
 *
 * Важно: адаптер НЕ прячет ошибки бэкенда. Если в ответе нет slug или name,
 * бросается ApiValidationError с именем поля — как это делает mappers.ts.
 */

import { normalizeSlug, postHref } from "./endpoints";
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

/** Убирает слэши по краям: "/novosti/" → "novosti". */
function trimSlashes(value: string): string {
  return value.replace(/^\/+/, "").replace(/\/+$/, "");
}

/**
 * Последний сегмент пути — плоский slug: "/abiturientam/dokumenty/" → "dokumenty".
 *
 * Бэкенд отдаёт в поле `slug` полный путь с ведущим и хвостовым слэшем, а наши
 * роуты (`/category/<slug>`) работают с одним сегментом. Фикстуры хранят уже
 * плоский slug — для них функция возвращает значение без изменений.
 */
export function flattenSlug(value: string): string {
  const segments = trimSlashes(value).split("/").filter(Boolean);

  return segments[segments.length - 1] ?? "";
}

/**
 * Slug публикации из её полного пути: "/novosti/posts/kak-proshla-nedelya/"
 * → "kak-proshla-nedelya".
 *
 * Если поля `posts` в пути нет (старый формат API или фикстура), берётся
 * последний сегмент: для плоского slug результат тот же.
 */
export function postSlugFromPath(value: string): string {
  const trimmed = trimSlashes(value);
  const marker = "/posts/";
  const index = trimmed.lastIndexOf(marker);

  return index === -1
    ? flattenSlug(trimmed)
    : flattenSlug(trimmed.slice(index + marker.length));
}

/**
 * Обязательный slug: пустое значение после нормализации — ошибка данных.
 * Проверка нужна потому, что flattenSlug("/") вернул бы пустую строку,
 * а ссылка `/category/` ведёт не туда.
 */
function requireSlug(value: unknown, resource: string, field: string): string {
  const text = requireText(value, resource, field);
  const slug = flattenSlug(text);

  if (slug.length === 0) {
    throw new ApiValidationError(resource, [
      `поле «${field}» не содержит slug: "${text}"`,
    ]);
  }

  return slug;
}

/* ------------------------------------------------------------------ */
/* list_header → массив пунктов меню                                   */
/* ------------------------------------------------------------------ */

/**
 * Ответ `/api/list_header/`:
 *   [{ id, name, slug, order, site_location, children: [{ id, name, slug, order }] }]
 *
 * Здесь `slug` — полный путь ("/abiturientam/", "/abiturientam/dokumenty/"),
 * поэтому в наш плоский slug он превращается через requireSlug(). Путь для
 * запросов к API собирается отдельно — из дерева категорий (buildSlugPathMap).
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
        slug: requireSlug(item.slug, `${resource} (подпункт)`, "slug"),
        position: asNumber(item.order),
      };
    });

    return {
      id: asId(raw.id),
      title: requireText(raw.name, resource, "name"),
      slug: requireSlug(raw.slug, resource, "slug"),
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
 * Заголовок добавляется только для категорий, у которых новости есть. В новом
 * бэкенде блоков-категорий несколько (например, «Студентам» с пустым списком и
 * «Новости» с публикациями), и заголовок первой попавшейся категории выдал бы
 * секцию новостей под чужим названием.
 *
 * Новости дедуплицируются по id: в бэкенде один и тот же список последних
 * новостей может прийти в каждом блоке, и без дедупликации на главной
 * появились бы одинаковые карточки.
 *
 * `PostListSerializer` не отдаёт содержимое публикации, поэтому у карточки
 * нет текста (description = null): в подписи стоит название категории.
 * Ссылка на страницу новости строится из slug категории и slug публикации —
 * ровно так же, как у карточек на странице раздела.
 */
export function adaptBlocks(payload: unknown): unknown {
  const blocks: unknown[] = [];
  const seenPosts = new Set<string>();

  for (const node of asArray(payload)) {
    const raw = asRecord(node) ?? {};

    const categorySlug = requireSlug(raw.slug, "list_block", "slug");
    const categoryTitle = requireText(raw.name, "list_block", "name");
    const categoryId = asId(raw.id) ?? categorySlug;
    const order = asNumber(raw.order);

    const news = asArray(raw.news);

    if (news.length === 0) {
      continue;
    }

    blocks.push({
      id: `block-${categoryId}`,
      slug: `${categorySlug}-heading`,
      kind: NEWS_HEADING_KIND,
      title: categoryTitle,
      position: order * 1000,
    });

    news.forEach((post, index) => {
      const item = asRecord(post) ?? {};
      const postSlug = postSlugFromPath(
        requireText(item.slug, "list_block.news", "slug"),
      );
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
        href: postHref(categorySlug, postSlug),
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
  const slug = requireSlug(raw.slug, "category", "slug");

  return {
    id: asId(raw.id),
    slug,
    title: requireText(raw.name, "category", "name"),
    description: descriptionPost
      ? editorJsToText(descriptionPost.content)
      : null,
    blocks: adaptPosts(postsPayload, slug),
  };
}

/**
 * Список публикаций → блоки для ContentGrid.
 *
 * DRF отдаёт страницу в конверте `{ results: [...] }`, но адаптер понимает и
 * голый массив — на случай, если пагинацию на бэкенде отключат.
 *
 * `categorySlug` нужен, чтобы у карточки появилась ссылка на страницу
 * публикации. В ответе `/posts/` slug публикации — полный путь
 * ("/novosti/posts/…/"): из него берётся последний сегмент, а раздел
 * подставляется из аргумента. Без `categorySlug` (например, для чужих
 * списков) карточка останется без ссылки, а не с угаданной.
 */
export function adaptPosts(payload: unknown, categorySlug?: string): unknown[] {
  const raw = asRecord(payload);
  const list = Array.isArray(payload) ? payload : asArray(raw?.results);

  return list.map((post, index) => {
    const item = asRecord(post) ?? {};
    const slug = postSlugFromPath(requireText(item.slug, "posts", "slug"));
    const type = asText(item.type) ?? "news";

    return {
      id: asId(item.id) ?? slug,
      slug,
      kind: type,
      title: requireText(item.name, "posts", "name"),
      subtitle: POST_TYPE_LABELS[type] ?? null,
      image: asText(item.cover_image_url) ?? undefined,
      href: categorySlug ? postHref(categorySlug, slug) : null,
      position: index,
    };
  });
}

/* ------------------------------------------------------------------ */
/* post/<slug_path>/posts/<post_slug>/ → публикация                     */
/* ------------------------------------------------------------------ */

/**
 * Ответ `/api/<slug_path>/posts/<post_slug>/`:
 *   { post: { id, name, slug, type, cover_image_url, content,
 *             category_path, category_description, publication_datetime, … },
 *     other_posts: { count, next, previous, results: [...] } }
 *
 * Что получается:
 *   • title        ← name;
 *   • slug         ← последний сегмент полного slug ("…/posts/<slug>/");
 *   • coverImage   ← cover_image_url;
 *   • publishedAt  ← publication_datetime (ISO, с часовым поясом);
 *   • category     ← из category_path (полный путь категории) и
 *                    category_description (Editor.js-объект описания);
 *   • content      ← адаптированные блоки Editor.js (adaptPostContent);
 *   • related      ← other_posts (те же блоки, что и карточки раздела).
 *
 * `fallbackCategorySlug` — slug из адреса страницы. Бэкенд всегда присылает
 * category_path, но если поле вдруг окажется пустым, ссылки в «других
 * материалах» всё равно должны вести на реальный раздел.
 */
export function adaptPostDetail(
  payload: unknown,
  fallbackCategorySlug: string,
): unknown {
  const resource = "post";
  const raw = asRecord(payload) ?? {};
  const post = asRecord(raw.post);

  if (post === null) {
    throw new ApiValidationError(resource, [
      "ответ не содержит объект «post»",
    ]);
  }

  const categoryPath = asText(post.category_path);
  const categorySlug = categoryPath === null
    ? fallbackCategorySlug
    : flattenSlug(categoryPath) || fallbackCategorySlug;

  const categoryDescription = asRecord(post.category_description);

  return {
    id: asId(post.id),
    slug: postSlugFromPath(requireText(post.slug, resource, "slug")),
    title: requireText(post.name, resource, "name"),
    type: asText(post.type),
    coverImage: asText(post.cover_image_url),
    publishedAt: asText(post.publication_datetime),
    category: {
      slug: categorySlug,
      description: categoryDescription
        ? editorJsToText(categoryDescription.content)
        : null,
    },
    content: adaptPostContent(post.content),
    related: adaptPosts(raw.other_posts, categorySlug),
  };
}

/**
 * Содержимое Editor.js → блоки нашей формы.
 *
 * Поддерживаются типы, которые реально встречаются в новостях и для которых
 * есть вёрстка: paragraph, header, list, quote, image. Всё остальное
 * (delimiter, embed, таблицы) пропускается: пустой абзац в вёрстке хуже, чем
 * его отсутствие.
 *
 * Текст очищается от HTML (`stripHtml`) — компоненты не вставляют разметку
 * из CMS как HTML, поэтому теги вроде `<b>` в данных не должны до них дойти.
 */
export function adaptPostContent(content: unknown): unknown[] {
  const raw = asRecord(content);

  if (raw === null) {
    return [];
  }

  const blocks: unknown[] = [];

  for (const node of asArray(raw.blocks)) {
    const block = asRecord(node);

    if (block === null) {
      continue;
    }

    const type = asText(block.type);
    const data = asRecord(block.data) ?? {};

    switch (type) {
      case "paragraph": {
        const text = stripHtml(data.text);

        if (text !== null) {
          blocks.push({ kind: "paragraph", text });
        }
        break;
      }

      case "header": {
        const text = stripHtml(data.text);

        if (text !== null) {
          blocks.push({
            kind: "header",
            text,
            level: asNumber(data.level),
          });
        }
        break;
      }

      case "list": {
        const items = asArray(data.items)
          .map((item) => stripHtml(item))
          .filter((item): item is string => item !== null);

        if (items.length > 0) {
          blocks.push({
            kind: "list",
            items,
            ordered: asText(data.style) === "ordered",
          });
        }
        break;
      }

      case "quote": {
        const text = stripHtml(data.text);

        if (text !== null) {
          blocks.push({
            kind: "quote",
            text,
            caption: stripHtml(data.caption),
          });
        }
        break;
      }

      case "image": {
        const file = asRecord(data.file);
        const url = asText(file?.url) ?? asText(data.url);

        if (url !== null) {
          blocks.push({
            kind: "image",
            url,
            caption: stripHtml(data.caption),
          });
        }
        break;
      }
    }
  }

  return blocks;
}

/**
 * Slugs публикаций из ответа `/api/<slug_path>/posts/`.
 *
 * Нужен для generateStaticParams: на сборке мы заранее знаем, какие страницы
 * новостей существуют, и отдаём их статикой. Полный путь ("/novosti/posts/…/")
 * превращается в плоский slug — он же второй сегмент нашего роута.
 */
export function adaptPostSlugs(payload: unknown): string[] {
  const raw = asRecord(payload);
  const list = Array.isArray(payload) ? payload : asArray(raw?.results);

  return list.map((post) =>
    postSlugFromPath(
      requireText(asRecord(post)?.slug, "posts", "slug"),
    ),
  );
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
 * Карта «плоский slug → путь в бэкенде»: `dokumenty` → `abiturientam/dokumenty`.
 *
 * Зачем. Наш роут — `/category/<slug>` (один сегмент), а бэкенд ищет категорию
 * по иерархическому пути `/api/<slug_path>/`. Один и тот же slug может жить в
 * разных ветках, поэтому угадать путь нельзя — его надо взять из дерева.
 *
 * Источник — `get_tree`: там дерево целиком, включая разделы, которых нет в
 * шапке. Новый бэкенд отдаёт в поле `slug` уже готовый полный путь
 * ("/abiturientam/dokumenty/") — он очищается от слэшей по краям. Для старого
 * формата и фикстур (плоский slug) путь собирается из вложенности
 * (`parent/child`).
 *
 * Ключ нормализуется (`normalizeSlug`), значение — реальные slug из CMS:
 * если в CMS slug с заглавной буквой, запрос уйдёт с ней.
 * При совпадении slug'ов в разных ветках побеждает первый по порядку обхода:
 * плоский роут физически не может различить такие категории.
 */
export function buildSlugPathMap(payload: unknown): Record<string, string> {
  const map: Record<string, string> = {};

  const walk = (nodes: unknown[], prefix: string): void => {
    for (const node of nodes) {
      const raw = asRecord(node);

      if (raw === null) {
        continue;
      }

      const rawSlug = asText(raw.slug);

      if (rawSlug === null) {
        continue;
      }

      /*
       * Новый бэкенд уже отдаёт в поле slug полный путь с слэшами
       * ("/abiturientam/dokumenty/"), поэтому его достаточно очистить по
       * краям. Старый формат API и фикстуры содержат плоский slug — тогда
       * путь собираем из префикса родителя.
       */
      const path = rawSlug.includes("/")
        ? trimSlashes(rawSlug)
        : prefix.length > 0
          ? `${prefix}/${rawSlug}`
          : rawSlug;

      const flatSlug = flattenSlug(rawSlug);

      if (flatSlug.length === 0) {
        continue;
      }

      if (!Object.prototype.hasOwnProperty.call(map, normalizeSlug(flatSlug))) {
        map[normalizeSlug(flatSlug)] = path;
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
