import { cn } from "@/src/lib/utils";

/**
 * Иконки специальностей.
 *
 * В public/brand/icons/ лежат только логотипы и эмблема в четырёх цветах —
 * готовых иконок специальностей в брендбуке нет. Поэтому глифы нарисованы
 * inline-SVG (кубики, книга, палитра, мяч) и покрашены цветами палитры
 * фирменных элементов: `currentColor` берётся из контейнера, где лежат
 * классы `text-accent-*`.
 *
 * Выбор цвета — по slug, а не по заголовку: заголовок редактор может
 * переписать («Дошкольное образование» → «Дошкольное отделение»), а slug
 * останется прежним. Если API пришлёт новую специальность, сработает
 * FALLBACK — карточка отрисуется нейтральным цветом бренда, а не сломается.
 */

interface SpecialtyIconProps {
  slug: string;
  className?: string;
}

const FALLBACK_TONE = "bg-brand-dark/5 text-brand-dark ring-brand-dark/10";

/** Классы плашки под иконкой: фон, цвет глифа и обводка в одном тоне. */
const TONE_BY_SLUG: Record<string, string> = {
  // Дошкольное образование — коралловый: тёплый, «детский»
  "doshkolnoe-obrazovanie": "bg-accent-coral/10 text-accent-coral ring-accent-coral/25",
  // Преподавание в начальных классах — синий бренда: школьная классика
  "prepodavanie-v-nachalnyh-klassah": "bg-brand-blue/10 text-brand-blue ring-brand-blue/25",
  // Педагогика дополнительного образования — сиреневый: творчество
  "pedagogika-dopolnitelnogo-obrazovaniya":
    "bg-accent-violet/15 text-accent-violet ring-accent-violet/30",
  // Физическая культура — зелёный: спорт
  "fizicheskaya-kultura": "bg-accent-green/15 text-accent-green ring-accent-green/30",
};

/** Классы плашки для специальности с данным slug. */
export function specialtyTone(slug: string): string {
  return TONE_BY_SLUG[slug] ?? FALLBACK_TONE;
}

/**
 * Глиф специальности. Общий каркас SVG вынесен в ICON_BASE-настройки:
 * одинаковая толщина линии и скругления — иначе четыре иконки рядом
 * выглядят как из разных наборов.
 */
export function SpecialtyIcon({ slug, className }: SpecialtyIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      {slug === "doshkolnoe-obrazovanie" && <BlocksGlyph />}
      {slug === "prepodavanie-v-nachalnyh-klassah" && <BookGlyph />}
      {slug === "pedagogika-dopolnitelnogo-obrazovaniya" && <PaletteGlyph />}
      {slug === "fizicheskaya-kultura" && <BallGlyph />}

      {!TONE_BY_SLUG[slug] && <BookGlyph />}
    </svg>
  );
}

/** Кубики: два в основании, один сверху. */
function BlocksGlyph() {
  return (
    <>
      <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6" />
      <rect x="13" y="13" width="7.5" height="7.5" rx="1.6" />
      <rect x="8.25" y="3.5" width="7.5" height="7.5" rx="1.6" />
    </>
  );
}

/** Раскрытая книга: две страницы от корешка. */
function BookGlyph() {
  return (
    <>
      <path d="M12 7.5C10.1 5.9 7.8 5.2 4 5v12.5c3.8-.2 6.1.5 8 2.1" />
      <path d="M12 7.5c1.9-1.6 4.2-2.3 8-2.5v12.5c-3.8-.2-6.1.5-8 2.1" />
      <path d="M12 7.5v12.1" />
    </>
  );
}

/** Палитра художника — символ дополнительного образования. */
function PaletteGlyph() {
  return (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2.2-.9 2.2-2 0-1.4-1.1-1.9-1.1-3 0-1 .8-1.8 1.9-1.8H16a4.5 4.5 0 0 0 4.5-4.5c0-3.2-3.8-5.7-8.5-5.7Z" />
      <circle cx="8.2" cy="10.2" r="1" />
      <circle cx="11" cy="7.4" r="1" />
      <circle cx="15" cy="8.6" r="1" />
    </>
  );
}

/** Мяч: круг с двумя меридианами. */
function BallGlyph() {
  return (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5c3.2 2.2 5 5.1 5 8.5s-1.8 6.3-5 8.5" />
      <path d="M12 3.5c-3.2 2.2-5 5.1-5 8.5s1.8 6.3 5 8.5" />
    </>
  );
}
