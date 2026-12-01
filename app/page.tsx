import { AboutSection } from "@/src/components/home/AboutSection";
import { Hero } from "@/src/components/home/Hero";
import { NewsSection } from "@/src/components/home/NewsSection";
import { SpecialtiesSection } from "@/src/components/home/SpecialtiesSection";
import { getHomeContent } from "@/src/lib/api/home";

/**
 * Главная страница.
 *
 * Устроена как список секций: баннер с цифрами → новости → специальности →
 * «Колледж сегодня». Порядок отличается от сайта-донора (там «о вузе» идёт
 * перед направлениями и новостями) по просьбе заказчика: свежие новости
 * должны попадать в первый экран прокрутки, сразу под баннером.
 *
 * Подвал живёт в layout.tsx, потому что нужен и страницам категорий.
 *
 * Данные приходят одним вызовом getHomeContent(): внутри он параллельно
 * запрашивает list_block и category/spetsialnosti, раскладывает блоки по
 * секциям и отдаёт готовую структуру. Здесь нет ни одного `filter`, ни одной
 * проверки на `kind` — страница только расставляет компоненты.
 *
 * Если какая-то секция не пришла из API (например, у блока нет данных), её
 * компонент сам вернёт null и не оставит после себя пустой блок с отступами.
 */
export default async function Home() {
  const { hero, stats, about, museums, specialties, specialtyItems, news, newsItems } =
    await getHomeContent();

  return (
    <>
      <Hero block={hero} stats={stats} />
      {/*
       * Новости стоят сразу под баннером: они меняются чаще всего, и логично
       * показать их до «витрины» специальностей. Данные те же — порядок
       * элементов в HomeContent на порядок секций не влияет, он задаётся
       * только здесь.
       */}
      <NewsSection heading={news} items={newsItems} />
      <SpecialtiesSection heading={specialties} items={specialtyItems} />
      <AboutSection about={about} museums={museums} />
    </>
  );
}
