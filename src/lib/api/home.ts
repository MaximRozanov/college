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

import { getBlocks } from "./categories";
import { categoryHref } from "./endpoints";
import type { Block } from "./types";

/**
 * Slug'и категорий, на которые ссылается главная.
 *
 * Это единственное место, где такие ссылки записаны: переехал раздел в CMS —
 * меняется одна строка здесь, а не десять ссылок в компонентах. Ссылка всегда
 * собирается через categoryHref() — по slug, без category_id (правило №4).
 *
 * Сейчас в бэкенде есть три корневые категории:
 *   • «Абитуриентам» (abiturientam) — шапка, с подразделами «Документы» и
 *     «Поступление»;
 *   • «Студентам» (studentam) — блок главной, но публикаций в нём нет;
 *   • «Новости» (novosti) — шапка и блок главной, в нём лежат сами новости.
 *
 * Поэтому NEWS_HREF ведёт в novosti: именно там публикации, которые главная
 * показывает в секции «Новости». Разделов «О колледже», «Музеи» и
 * «Специальности» в CMS пока нет, поэтому константы ABOUT_HREF/MUSEUMS_HREF/
 * SPECIALTIES_HREF ведут на «Абитуриентам». Секции, которые ими пользуются
 * (AboutSection, SpecialtiesSection), без данных бэкенда не рисуются — ссылок
 * на странице просто нет. Когда разделы появятся, достаточно поменять slug
 * в нужной строке.
 */
export const ADMISSION_HREF = categoryHref("abiturientam");
export const ABOUT_HREF = categoryHref("abiturientam");
export const MUSEUMS_HREF = categoryHref("abiturientam");
export const SPECIALTIES_HREF = categoryHref("abiturientam");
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
 * `"use cache"` здесь не ставим: getBlocks() уже кэширован через
 * cacheLife("hours"), а лишний слой кэша только запутал бы инвалидацию.
 */
export async function getHomeContent(): Promise<HomeContent> {
  const blocks = await getBlocks();

  return {
    hero: findByKind(blocks, "hero"),
    stats: filterByKind(blocks, "stat"),
    about: findByKind(blocks, "about"),
    museums: findByKind(blocks, "museums"),
    specialties: findByKind(blocks, "specialties"),
    /*
     * В бэкенде специальности — не отдельные блоки с `kind="specialty"`, а
     * обычные публикации внутри раздела. Поэтому секция специальностей пуста
     * и SpecialtiesSection не рисуется. Если понадобится — здесь можно
     * положить блоки из getCategory("<slug раздела со специальностями>").
     */
    specialtyItems: [],
    news: findByKind(blocks, "news"),
    newsItems: filterByKind(blocks, "news-item"),
  };
}
