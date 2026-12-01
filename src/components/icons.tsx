/**
 * Мелкие линейные иконки для текстовых ссылок и фактов.
 *
 * Почему inline-SVG, а не файлы в public: иконка должна наследовать цвет
 * текста (`stroke="currentColor"`), иначе рядом с синей ссылкой стояла бы
 * серая картинка. Плюс каждая иконка — это отдельный HTTP-запрос, если
 * положить её файлом.
 *
 * Все иконки декоративные: текст рядом уже объясняет смысл, поэтому у них
 * aria-hidden — скринридер не читает «стрелка вправо» лишний раз.
 */

interface IconProps {
  className?: string;
}

/** Стрелка «дальше / подробнее». */
export function ArrowRightIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/** Метка на карте — адрес учебной площадки. */
export function MapPinIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

/** Телефонная трубка — рядом с номером. */
export function PhoneIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z" />
    </svg>
  );
}
