/**
 * Фикстуры — данные, снятые с живого сайта колледжа (https://www.nekrasovspb.ru/),
 * разложенные по форме ответов API: list_header, list_block, category/<slug>.
 *
 * Зачем они нужны:
 *  • публичного API с эндпоинтами из TASK.md не существует (сайт на Joomla,
 *    `/api/*` отдаёт HTML-404), а верстать шаги 3–5 на пустых массивах бессмысленно;
 *  • проект собирается и запускается без настроек — достаточно `npm run dev`;
 *  • когда появится настоящий API, достаточно задать API_BASE_URL в .env.local —
 *    фикстуры просто перестанут использоваться (см. source.ts).
 *
 * Важно: фикстуры НЕ обходят валидацию. Они идут тем же путём, что и ответ
 * сервера (zod-схемы → нормализация → сортировка), поэтому расхождение
 * фикстур с реальным API вылезет сразу.
 *
 * Специально оставлены «жизненные» шероховатости, чтобы код проверялся:
 *  • position местами строками ("30"), местами вперемешку;
 *  • url с параметром category_id, который должен вырезаться;
 *  • пустой subtitle ("") вместо null;
 *  • пункт меню без id (подставится slug);
 *  • list_header в «конверте» { data: [...] }, list_block — голым массивом.
 */

import abilimpiks from "./categories/abilimpiks.json";
import abiturientam from "./categories/abiturientam.json";
import doskaPocheta from "./categories/doska-pocheta.json";
import istoriya from "./categories/istoriya.json";
import kartaSajta from "./categories/karta-sajta.json";
import konsultatsionnyjTsentr from "./categories/konsultatsionnyj-tsentr.json";
import kontakty from "./categories/kontakty.json";
import muzei from "./categories/muzei.json";
import novosti from "./categories/novosti.json";
import oKolledzhe from "./categories/o-kolledzhe.json";
import obratnayaSvyaz from "./categories/obratnaya-svyaz.json";
import prepodavateli from "./categories/prepodavateli.json";
import priem2026 from "./categories/priem-2026.json";
import resursnyjTsentr from "./categories/resursnyj-tsentr.json";
import smiOKolledzhe from "./categories/smi-o-kolledzhe.json";
import spetsialnosti from "./categories/spetsialnosti.json";
import studencheskijOtdel from "./categories/studencheskij-otdel.json";
import studencheskijSovet from "./categories/studencheskij-sovet.json";
import studentam from "./categories/studentam.json";
import tselevoeObuchenie from "./categories/tselevoe-obuchenie.json";
import tsentrSoprovozhdeniya from "./categories/tsentr-soprovozhdeniya.json";
import tsentry from "./categories/tsentry.json";
import vakansii from "./categories/vakansii.json";
import voprosyIOtvety from "./categories/voprosy-i-otvety.json";
import vospitatelnayaRabota from "./categories/vospitatelnaya-rabota.json";
import listBlock from "./list_block.json";
import listHeader from "./list_header.json";

/**
 * Категории по slug. Добавили файл — добавьте строку сюда: динамический
 * импорт по строке (`import(\`./categories/${slug}.json\`)`) в сборку Next
 * не попадает предсказуемо, а явный объект виден целиком.
 */
const CATEGORY_FIXTURES: Readonly<Record<string, unknown>> = {
  "o-kolledzhe": oKolledzhe,
  abiturientam,
  istoriya,
  studentam,
  spetsialnosti,
  tsentry,
  novosti,
  muzei,
  kontakty,

  /*
   * Подпункты меню (шаг 5: страницы категорий).
   *
   * Без них клик по подпункту шапки приводил бы на 404: маршрут
   * /category/<slug> есть, а данных для него нет. Ключ — тот же slug, что и в
   * list_header, поэтому проверка «есть ли страница» не расходится с меню.
   *
   * Содержимое взято из структуры сайта-донора (названия разделов настоящие),
   * а тексты внутри — краткие нейтральные описания, а не выдуманные факты.
   * Когда появится настоящий API, эти файлы перестанут использоваться.
   */
  prepodavateli,
  "smi-o-kolledzhe": smiOKolledzhe,
  vakansii,
  "priem-2026": priem2026,
  "tselevoe-obuchenie": tselevoeObuchenie,
  "voprosy-i-otvety": voprosyIOtvety,
  "vospitatelnaya-rabota": vospitatelnayaRabota,
  "studencheskij-otdel": studencheskijOtdel,
  "studencheskij-sovet": studencheskijSovet,
  "doska-pocheta": doskaPocheta,
  "konsultatsionnyj-tsentr": konsultatsionnyjTsentr,
  "tsentr-soprovozhdeniya": tsentrSoprovozhdeniya,
  "resursnyj-tsentr": resursnyjTsentr,
  abilimpiks,
  "obratnaya-svyaz": obratnayaSvyaz,
  "karta-sajta": kartaSajta,
};

/** Ответ `list_header` (в «конверте» с полем data). */
export const headerFixture: unknown = listHeader;

/** Ответ `list_block` (голый массив). */
export const blocksFixture: unknown = listBlock;

/** Какие категории есть в фикстурах — удобно для тестов и для отладки. */
export const fixtureCategorySlugs: readonly string[] = Object.keys(CATEGORY_FIXTURES);

/**
 * Ответ `category/<slug>` или `null`, если такой фикстуры нет.
 * Slug ожидается уже нормализованным (это делает source.ts).
 */
export function getCategoryFixture(slug: string): unknown | null {
  if (!Object.prototype.hasOwnProperty.call(CATEGORY_FIXTURES, slug)) {
    return null;
  }

  return CATEGORY_FIXTURES[slug] ?? null;
}
