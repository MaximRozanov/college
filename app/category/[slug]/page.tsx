import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Container } from "@/src/components/Container";
import { CategoryHero } from "@/src/components/category/CategoryHero";
import { ContentGrid } from "@/src/components/category/ContentGrid";
import { SubcategoryGrid } from "@/src/components/category/SubcategoryGrid";
import { getCategory, getCategoryNavigation, getHeaderMenu } from "@/src/lib/api/categories";
import { SITE } from "@/src/lib/site";

/**
 * Страница категории — динамический роут /category/<slug> (шаг 5).
 *
 * Откуда берётся slug: из адресной строки. В Next.js 15+ `params` — это
 * Promise (раньше был обычным объектом), поэтому его обязательно ждут:
 * `const { slug } = await params`. Тип параметров даёт глобальный помощник
 * PageProps<"/category/[slug]"> — он же проверяет, что имя сегмента написано
 * без опечаток.
 *
 * Что делает getCategory(slug): ходит в category/<slug> (или берёт фикстуру)
 * и возвращает категорию с уже отсортированными блоками. На отсутствующую
 * категорию возвращает null — тогда страница вызывает notFound(), и Next
 * показывает 404 (app/not-found.tsx) с кодом ответа 404, а не пустую вёрстку.
 * Важно: notFound() именно вызывают, а не возвращают — внутри он бросает
 * служебную ошибку и прерывает рендер.
 *
 * Из чего состоит страница:
 *  1. CategoryHero — хлебные крошки, <h1> с названием и описание категории;
 *  2. SubcategoryGrid — карточки-ссылки на подразделы (дети пункта меню);
 *  3. ContentGrid — карточки блоков самой категории.
 * Пункты 2 и 3 могут отсутствовать независимо друг от друга: у части
 * разделов есть только материалы, у части — только подразделы.
 */

/**
 * Какие страницы собрать заранее.
 *
 * Список берём из меню: это единственное место, где перечислены все slug'и
 * разделов (верхний уровень + подпункты). Так на сборке появляются готовые
 * HTML-страницы, и переход по меню не ждёт сервер.
 *
 * Требование Cache Components: функция обязана вернуть хотя бы один параметр,
 * иначе сборка падает с ошибкой empty-generate-static-params. Меню непустое
 * (иначе шапке нечего рисовать), но на всякий случай пустой список мы бы
 * увидели сразу на сборке — это лучше, чем молча получить пустой сайт.
 *
 * Slug'и, которых в списке нет, не отбрасываются автоматически: запрос всё
 * равно обрабатывается (dynamicParams по умолчанию = true), и если категории
 * нет — страница вызовет notFound(). Как именно отдаётся такой запрос,
 * описано ниже, в комментарии к ensureStatic.
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const menu = await getHeaderMenu();
  const slugs = new Set<string>();

  for (const item of menu) {
    if (!item.isExternal) {
      slugs.add(item.slug);
    }

    for (const child of item.children) {
      if (!child.isExternal) {
        slugs.add(child.slug);
      }
    }
  }

  return [...slugs].map((slug) => ({ slug }));
}

/**
 * Требовать полной статики на этапе навигации.
 *
 * Зачем: с Partial Prefetching Next умеет отдать «оболочку» страницы сразу
 * (код 200), а содержимое досылать потом. Для несуществующей категории это
 * означало бы, что notFound() срабатывает уже после отправки кода 200, и 404
 * приходит только со второго захода. `'navigation'` заставляет сервер сначала
 * доделать страницу и только потом ответить — значит отсутствующий раздел
 * сразу получает честный 404.
 *
 * Заодно это защита на будущее: если кто-то добавит в страницу запрос без
 * `use cache` (cookies, headers, searchParams), сборка упадёт с понятной
 * ошибкой, а не превратит раздел в динамический незаметно.
 *
 * Альтернатива — `dynamicParams = false` — с Cache Components запрещена:
 * сборка падает с ошибкой «not compatible with cacheComponents».
 */
export const ensureStatic = "navigation";

/**
 * Метаданные страницы: <title> и <meta name="description">.
 *
 * Шаблон заголовка из layout.tsx добавляет название колледжа: в итоге
 * получается «Новости — Педагогический колледж им. Н. А. Некрасова».
 * notFound() здесь не вызываем: за 404 отвечает сама страница, а метаданные
 * для несуществующей категории просто остаются нейтральными.
 */
export async function generateMetadata({
  params,
}: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);

  if (!category) {
    return { title: "Раздел не найден" };
  }

  return {
    title: category.title,
    description: category.description ?? SITE.description,
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;

  /*
   * Два запроса параллельно: категория и её место в меню независимы.
   * getCategoryNavigation нужен для подразделов и крошек — в самой категории
   * этой информации нет (см. комментарий в categories.ts).
   */
  const [category, navigation] = await Promise.all([
    getCategory(slug),
    getCategoryNavigation(slug),
  ]);

  if (!category) {
    notFound();
  }

  const subcategories = navigation.item?.children ?? [];
  /*
   * Описание раздела — тоже содержимое: у «Документов» в бэкенде есть только
   * оно и ни одной новости. Без этой проверки страница с текстом в hero
   * показывала бы ещё и «в разделе пока нет материалов».
   */
  const hasContent =
    subcategories.length > 0 ||
    category.blocks.length > 0 ||
    category.description !== null;

  return (
    <>
      <CategoryHero
        title={category.title}
        description={category.description}
        parent={navigation.parent}
      />

      <SubcategoryGrid items={subcategories} />

      <ContentGrid items={category.blocks} />

      {!hasContent && <EmptyState />}
    </>
  );
}

/** Заглушка для пустого раздела: пустая страница выглядит как ошибка. */
function EmptyState() {
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <p className="rounded-2xl bg-brand-dark/5 p-8 text-center text-sm leading-relaxed text-brand-black/60">
          В этом разделе пока нет материалов — они появятся, когда CMS отдаст содержимое.
        </p>
      </Container>
    </section>
  );
}
