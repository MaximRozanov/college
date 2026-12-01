import Link from "next/link";

import { ArrowRightIcon } from "@/src/components/icons";
import { cn } from "@/src/lib/utils";

interface SectionHeadingProps {
  /** Мелкая надпись над заголовком: «О колледже», «Абитуриентам»… */
  eyebrow?: string;
  title: string;
  description?: string | null;
  /** Ссылка справа: «Все новости», «Подробнее о колледже» */
  action?: { href: string; label: string } | null;
  className?: string;
}

/**
 * Заголовок секции — один вид на всю главную.
 *
 * Зачем шаблон, а не разметка в каждой секции: у донора все секции устроены
 * одинаково (мелкая надпись → крупный заголовок → описание, справа ссылка), и
 * если повторять это руками, то на четвёртой секции обязательно разъедется
 * размер отступа или цвет подписи.
 *
 * Заголовок — <h2>: на странице должен быть ровно один <h1> (он в hero), а
 * дальше иерархия заголовков не должна прыгать.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between sm:gap-10",
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-xs font-semibold tracking-[0.24em] text-brand-blue uppercase">
            {eyebrow}
          </p>
        )}

        <h2 className="mt-3 text-3xl leading-tight font-bold text-brand-dark text-balance sm:text-4xl">
          {title}
        </h2>

        {description && (
          <p className="mt-4 text-base leading-relaxed text-brand-black/65">{description}</p>
        )}
      </div>

      {action && (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-brand-dark/15 px-5 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:border-brand-dark hover:bg-brand-dark hover:text-white"
        >
          {action.label}
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
