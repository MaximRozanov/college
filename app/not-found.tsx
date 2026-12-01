import Link from "next/link";

import { Container } from "@/src/components/Container";
import { NEWS_HREF } from "@/src/lib/api/home";

/**
 * Страница 404 — её показывает notFound().
 *
 * Где используется: в динамическом роуте /category/[slug], когда категории с
 * таким slug нет (getCategory вернул null), и на любой другой несуществующий
 * адрес сайта. React-компонент не получает никаких props: Next не передаёт
 * сюда запрошенный путь, поэтому текст общий.
 *
 * Файл лежит в корне app/, поэтому работает для всего сайта и рендерится
 * внутри корневого layout — с шапкой и подвалом, как обычная страница.
 * Ответ при этом отдаётся с HTTP-кодом 404 (это важно для поисковиков),
 * а Next дополнительно ставит <meta name="robots" content="noindex">.
 */
export default function NotFound() {
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.24em] text-brand-blue uppercase">
            Ошибка 404
          </p>

          <h1 className="mt-3 text-3xl leading-tight font-bold text-brand-dark text-balance sm:text-4xl">
            Страница не найдена
          </h1>

          <p className="mt-5 text-base leading-relaxed text-brand-black/65">
            Возможно, ссылка устарела или в адресе опечатка. Откройте раздел заново
            из меню — все страницы сайта собраны там.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-brand-dark px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              На главную
            </Link>

            <Link
              href={NEWS_HREF}
              className="inline-flex items-center gap-2 rounded-full border border-brand-dark/15 px-6 py-3 text-sm font-semibold text-brand-dark transition-colors hover:border-brand-dark hover:bg-brand-dark hover:text-white focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Новости колледжа
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
