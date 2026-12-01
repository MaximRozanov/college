/**
 * Низкоуровневая обёртка над fetch: один вход для всех запросов к API.
 *
 * Что даёт:
 *  • единый таймаут (API, который «висит», не держит страницу вечно);
 *  • понятная ошибка `ApiError` вместо «просто fetch failed»;
 *  • проверку статуса ответа: 4xx/5xx превращаются в исключение,
 *    а не в попытку распарсить HTML-страницу ошибки как JSON;
 *  • один заголовок Accept: application/json для всех запросов.
 *
 * Файл ничего не знает про list_header/list_block — конкретные запросы
 * живут в `categories.ts`, а проверка и сортировка данных — в `mappers.ts`.
 */

/**
 * Ошибка запроса к API.
 *
 * Наследуемся от Error, чтобы работали `instanceof` и стандартные логи.
 * Дополнительно храним:
 *  • status — HTTP-код (0, если до сервера не достучались вообще);
 *  • url    — по какому адресу ходили (видно в логах);
 *  • body   — текст ответа сервера (часто там лежит причина ошибки).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly url: string;
  readonly body: string | null;

  constructor(
    message: string,
    options: { url: string; status?: number; body?: string | null; cause?: unknown },
  ) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.status = options.status ?? 0;
    this.url = options.url;
    this.body = options.body ?? null;
  }
}

/** Сколько ждём ответ по умолчанию — 10 секунд. */
const DEFAULT_TIMEOUT_MS = 10_000;

export interface ApiFetchOptions {
  /** Внешний сигнал отмены — например, если Next.js прервал рендер. */
  signal?: AbortSignal;
  /** Свой таймаут в миллисекундах (по умолчанию DEFAULT_TIMEOUT_MS). */
  timeoutMs?: number;
}

/**
 * Запрашивает URL и возвращает распарсенный JSON как `unknown`.
 *
 * Специально не типизируем результат конкретным интерфейсом: пока JSON
 * не проверен zod-схемой (это делают функции из `mappers.ts`), доверять
 * его форме нельзя — TypeScript-типы не защищают от «сервер прислал другое».
 */
export async function apiFetch(url: string, options: ApiFetchOptions = {}): Promise<unknown> {
  const { signal, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  // AbortSignal.timeout — встроенный таймер отмены (Node 20+ и все современные
  // браузеры). AbortSignal.any объединяет его с внешним сигналом: запрос
  // прервётся по любому из двух событий.
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  let response: Response;

  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: requestSignal,
    });
  } catch (cause) {
    // Сюда попадаем, если сервер недоступен, DNS не отвечает или сработал таймаут.
    throw new ApiError(`Не удалось подключиться к API: ${url}`, { url, cause });
  }

  if (!response.ok) {
    // Тело читаем как текст: на ошибках сервер часто отдаёт HTML или пустоту,
    // и response.json() упал бы с невнятной ошибкой парсинга.
    const body = await response.text().catch(() => null);

    throw new ApiError(`API ответил ${response.status} ${response.statusText}: ${url}`, {
      status: response.status,
      url,
      body,
    });
  }

  try {
    return (await response.json()) as unknown;
  } catch (cause) {
    throw new ApiError(`API вернул не-JSON ответ: ${url}`, {
      status: response.status,
      url,
      cause,
    });
  }
}
