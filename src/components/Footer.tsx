import Image from "next/image";

import { cacheLife } from "next/cache";

import { Container } from "@/src/components/Container";
import { MapPinIcon, PhoneIcon } from "@/src/components/icons";
import { MenuLink } from "@/src/components/MenuLink";
import { getHeaderMenu } from "@/src/lib/api/categories";
import { SITE } from "@/src/lib/site";

/**
 * Год для копирайта.
 *
 * Наивный `const year = new Date().getFullYear()` в компоненте в Next 16 не
 * работает: с включённым cacheComponents страница пререндерится, а текущее
 * время — «нестабильное значение», и сборка падает с
 * «Next.js encountered the unstable value `new Date()` while prerendering».
 *
 * Документированный способ — вычислить значение внутри `'use cache'`: тогда
 * оно считается один раз при пререндере и лежит в кэше. Профиль 'days' значит
 * «раз в сутки пересчитать»: копирайту этого более чем достаточно, а
 * подставлять 'hours' ради одного числа — лишняя работа на каждый час.
 */
async function getCopyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");

  return new Date().getFullYear();
}

/**
 * Подвал сайта — строгий, в основном тёмно-синем цвете бренда.
 *
 * Почему он в layout.tsx, а не в page.tsx: подвал нужен на всех страницах,
 * включая категории шага 5. Если положить его в главную, придётся дублировать
 * в каждой странице (и однажды забыть).
 *
 * Меню берём из getHeaderMenu(), а не отдельным списком ссылок: подвал и шапка
 * не должны разъезжаться. Функция кэширована, поэтому второй вызов в рамках
 * одного рендера ничего не стоит. Пункты меню рендерит тот же MenuLink, что и
 * в шапке, — значит внешние ссылки и в подвале откроются в новой вкладке.
 */
export async function Footer() {
  const menu = await getHeaderMenu();
  const year = await getCopyrightYear();

  return (
    <footer className="bg-brand-dark text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-16">
        {/* Логотип и официальное название */}
        <div className="sm:col-span-2 lg:col-span-5">
          <Image
            src={SITE.logo.src}
            alt={SITE.logo.alt}
            width={SITE.logo.width}
            height={SITE.logo.height}
            unoptimized
            className="h-10 w-auto sm:h-12"
          />

          <p className="mt-6 max-w-md text-sm leading-relaxed text-white/60">
            {SITE.description}
          </p>

          <p className="mt-4 font-heading text-base text-brand-sky">{SITE.tagline}</p>
        </div>

        {/* Те же разделы, что в шапке */}
        <nav aria-label="Разделы сайта" className="lg:col-span-4">
          <h2 className="text-xs font-semibold tracking-[0.2em] text-white/45 uppercase">
            Разделы
          </h2>

          <ul className="mt-5 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
            {menu.map((item) => (
              <li key={item.id}>
                <MenuLink
                  item={item}
                  className="inline-flex items-center gap-1.5 text-sm text-white/75 transition-colors hover:text-white"
                />
              </li>
            ))}
          </ul>
        </nav>

        {/* Адреса и телефон — из паспорта сайта */}
        <div className="lg:col-span-3">
          <h2 className="text-xs font-semibold tracking-[0.2em] text-white/45 uppercase">
            Контакты
          </h2>

          <ul className="mt-5 space-y-3 text-sm text-white/75">
            {SITE.addresses.map((address) => (
              <li key={address} className="flex gap-2.5 leading-relaxed">
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-brand-sky" />
                {address}
              </li>
            ))}

            <li className="flex gap-2.5">
              <PhoneIcon className="mt-0.5 size-4 shrink-0 text-brand-sky" />
              <a
                href={SITE.phoneHref}
                className="transition-colors hover:text-white hover:underline"
              >
                {SITE.phone}
              </a>
            </li>
          </ul>
        </div>
      </Container>

      {/* Нижняя полоса: копирайт и полное официальное название */}
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-6 text-xs leading-relaxed text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {SITE.name}
          </p>
          <p className="max-w-2xl sm:text-right">{SITE.fullName}</p>
        </Container>
      </div>
    </footer>
  );
}
