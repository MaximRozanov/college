import type { Block } from "@/src/lib/api/types";

/**
 * Полоса цифр под баннером (1872 / 4 / 2).
 *
 * Данные — блоки `kind="stat"` из list_block: `title` — само число,
 * `subtitle` — подпись. Порядок уже задан полем position на сервере, здесь
 * ничего не сортируем и не фильтруем.
 *
 * Разметка — <dl>: это пары «термин → значение», а не просто текст. Визуально
 * число стоит сверху, а подпись снизу, поэтому у обёртки `flex-col-reverse`:
 * в DOM сначала <dt> (так требует спецификация), а показывается он ниже <dd>.
 */
export function Stats({ items }: { items: Block[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <dl className="mt-8 grid max-w-3xl grid-cols-3 gap-4 border-t border-white/15 pt-6 sm:mt-10 sm:gap-6 sm:pt-8">
      {items.map((item) => (
        <div key={item.id} className="flex flex-col-reverse">
          <dt className="mt-2 text-xs leading-snug tracking-normal text-white/55 uppercase sm:tracking-[0.16em]">
            {item.subtitle ?? ""}
          </dt>
          <dd className="font-heading text-2xl leading-none font-bold text-white sm:text-4xl lg:text-5xl">
            {item.title}
          </dd>
        </div>
      ))}
    </dl>
  );
}
