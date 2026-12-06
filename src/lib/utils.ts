import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * cn — «class names»: склеивает классы и снимает конфликты Tailwind CSS.
 *
 * Зачем нужна:
 *  • clsx    — принимает строки, массивы и объекты-условия:
 *                cn("p-4", isActive && "bg-accent-coral", { "opacity-50": disabled })
 *  • twMerge — если в списке два класса про одно и то же CSS-свойство
 *              ("px-2" и "px-6"), оставит только последний, а не оба.
 *
 * Без twMerge получилось бы "px-2 px-6", и тогда всё решает порядок правил
 * в CSS-файле, а не порядок классов в коде — это главный источник «почему мой
 * класс не применяется».
 *
 * Правило из TASK.md: все склеенные/условные классы в компонентах — через cn().
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Формат даты публикации: «5 декабря 2026».
 *
 * Intl.DateTimeFormat создаётся один раз: конструктор дорогой, а дат на
 * страницах немного. Часовой пояс зафиксирован (Europe/Moscow) — бэкенд живёт
 * в нём (TIME_ZONE в настройках Django), а сервер сборки может стоять в любом:
 * без timeZone одна и та же новость на сборке и в рантайме получила бы разные
 * даты (и разные HTML-файлы).
 */
const PUBLICATION_DATE_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Moscow",
});

/**
 * ISO-дата с бэкенда → строка для интерфейса.
 * null/пусто/невалидная дата → null: компонент просто не рисует строку с датой.
 */
export function formatPublicationDate(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return PUBLICATION_DATE_FORMATTER.format(date);
}
