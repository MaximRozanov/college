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
