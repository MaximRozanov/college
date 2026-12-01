/**
 * Контент главной страницы — в одном месте.
 *
 * Зачем отдельный модуль: главная состоит из четырёх секций, но данные для них
 * лежат в двух разных запросах (`list_block` и `category/spetsialnosti`).
 * Разбирать этот список по `kind` прямо в page.tsx — значит держать в файле
 * вёрстки логику «какие блоки к какой секции относятся». Здесь она собрана
 * один раз и в типизированном виде.
 *
 * Компоненты по-прежнему не видят сырой JSON: всё уже проверено zod и
 * отсортировано по position в mappers.ts.
 */

import { getBlocks, getCategory } from "./categories";
import { categoryHref } from "./endpoints";
import type { Block } from "./types";

/**
 * Slug'и категорий, на которые ссылается главная.
 *
 * Страницы `/category/<slug>` появятся на шаге 5, но ссылки ставим уже сейчас:
 * без них кнопки и «Подробнее» ведут в никуда. Ссылка всегда собирается через
 * categoryHref() — то есть по slug, без category_id (правило №4 TASK.md).
 */
export const ADMISSION_HREF = categoryHref("abiturientam");
export const ABOUT_HREF = categoryHref("o-kolledzhe");
export const MUSEUMS_HREF = categoryHref("muzei");
export const SPECIALTIES_HREF = categoryHref("spetsialnosti");
export const NEWS_HREF = categoryHref("novosti");

/** Структура главной: секция + её элементы. */
export interface HomeContent {
  /** Баннер: заголовок, девиз, вводный текст */
  hero: Block | null;
  /** Цифры под баннером (1872, 4, 2) */
  stats: Block[];
  /** «Колледж сегодня» */
  about: Block | null;
  /** Карточка про музеи в секции «О колледже» */
  museums: Block | null;
  /** Заголовок секции «Специальности» */
  specialties: Block | null;
  /** Сами специальности — блоки из category/spetsialnosti */
  specialtyItems: Block[];
  /** Заголовок секции «Новости» */
  news: Block | null;
  /** Новостные карточки — блоки kind="news-item" из list_block */
  newsItems: Block[];
}

/** Первый блок нужного типа или null — чтобы в JSX не было `?.` на каждом шаге. */
function findByKind(blocks: readonly Block[], kind: string): Block | null {
  return blocks.find((block) => block.kind === kind) ?? null;
}

/** Все блоки нужного типа — например, три цифры или три новости. */
function filterByKind(blocks: readonly Block[], kind: string): Block[] {
  return blocks.filter((block) => block.kind === kind);
}

/**
 * Всё, что нужно главной, за один вызов.
 *
 * `"use cache"` здесь не ставим: обе внутренние функции (getBlocks,
 * getCategory) уже кэшированы через cacheLife('hours'), а лишний слой кэша
 * только запутал бы инвалидацию. Запросы выполняются параллельно: секции
 * независимы, ждать их по очереди незачем.
 */
export async function getHomeContent(): Promise<HomeContent> {
  const [blocks, specialtiesCategory] = await Promise.all([
    getBlocks(),
    getCategory("spetsialnosti"),
  ]);

  return {
    hero: findByKind(blocks, "hero"),
    stats: filterByKind(blocks, "stat"),
    about: findByKind(blocks, "about"),
    museums: findByKind(blocks, "museums"),
    specialties: findByKind(blocks, "specialties"),
    /*
     * Специальности берём из своей категории, а не из текста блока
     * «Специальности»: в list_block это одна строка-перечисление, а в
     * category/spetsialnosti — по блоку на специальность, с описанием.
     * Если категории нет (404), getCategory вернёт null — секция просто
     * не отрисуется, сборка не упадёт.
     */
    specialtyItems: specialtiesCategory
      ? filterByKind(specialtiesCategory.blocks, "specialty")
      : [],
    news: findByKind(blocks, "news"),
    newsItems: filterByKind(blocks, "news-item"),
  };
}
