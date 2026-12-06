# Сайт Некрасовского педагогического колледжа

Фронтенд учебного сайта колледжа: **Next.js 16.4 (App Router) + TypeScript + Tailwind CSS 4**.
Бэкенда в репозитории нет: по умолчанию сайт берёт данные из локальных JSON-фикстур
(`src/lib/api/fixtures/`). Если задать `API_BASE_URL`, тот же код ходит в настоящий API.

Проверено на Node.js 22+/26, npm 11: dev-сервер поднимается за ~0,2 с,
`npm run build` собирает 30 статических страниц без единой ошибки.

---

## 1. Быстрый старт (Linux / macOS)

Скопируй команды целиком — этого достаточно, чтобы сайт открылся:

```bash
git clone https://github.com/MaximRozanov/college.git
cd college
npm ci
npm run dev
```

Затем открой в браузере **http://localhost:3000**.

> `npm ci` ставит зависимости ровно по `package-lock.json` (первый раз качает ~230 МБ).
> Если папку `college` уже перенесли на компьютер без Git — пропусти `git clone`,
> зайди в папку проекта и выполни `npm ci && npm run dev`.

### Быстрый старт на Windows (PowerShell)

Команды те же, установщики — с официальных сайтов (Node.js LTS и Git for Windows,
галочку «Add to PATH» оставить включённой):

```powershell
git clone https://github.com/MaximRozanov/college.git
cd college
npm ci
npm run dev
```

Открыть http://localhost:3000. При первом запуске Windows спросит про доступ
в сети для Node.js — выбрать «Разрешить для частных сетей» (это нужно, чтобы
открывать сайт с телефона, см. раздел 5).

---

## 2. Что установить на новом компьютере

| Программа | Версия | Зачем | Где взять |
|---|---|---|---|
| Node.js | **20.9+**, лучше LTS 22 | сам Next.js (`"engines": {"node": ">=20.9.0"}`) | https://nodejs.org |
| npm | идёт вместе с Node | установка пакетов и скрипты | — |
| Git | любая свежая | скачать проект | https://git-scm.com |

Проверка после установки (должны вывестись версии):

```bash
node -v    # v20.x / v22.x / v24.x — любая >= 20.9
npm -v
git --version
```

Интернет нужен только на шаге `npm ci` (скачивание пакетов). После установки
зависимостей сайт работает офлайн — данные лежат в JSON внутри проекта.

**Git не обязателен.** Без него: открой https://github.com/MaximRozanov/college →
кнопка **Code → Download ZIP**, распакуй, зайди в папку (обычно `college-main`),
выполни `npm ci` и `npm run dev`.

---

## 3. Пошаговая установка (с проверками)

### Шаг 1. Скачать проект

```bash
git clone https://github.com/MaximRozanov/college.git
cd college
```

Репозиторий публичный — логин/пароль не нужны.

### Шаг 2. Установить зависимости

```bash
npm ci
```

Признак успеха: в конце `added N packages` и `found 0 vulnerabilities`,
появилась папка `node_modules`.

Если `npm ci` ругается на несовпадение `package-lock.json` (такое бывает,
если lock-файл правили вручную), используй `npm install` — он обновит lock.

### Шаг 3. Запустить dev-сервер

```bash
npm run dev
```

Ожидаемый вывод:

```
▲ Next.js 16.4.6 (Turbopack)
- Local:    http://localhost:3000
- Network:  http://192.168.x.x:3000
✓ Ready in 163ms
- Cache Components enabled
- Partial Prefetching enabled
[api] API_BASE_URL не задан — данные берутся из фикстур src/lib/api/fixtures/
```

Строка `[api] API_BASE_URL не задан...` — это **норма**, а не ошибка:
значит, контент берётся из фикстур. Подробнее — раздел 4.

### Шаг 4. Открыть сайт

Браузер → **http://localhost:3000**. Остановить сервер — `Ctrl+C` в терминале,
где он запущен.

### Шаг 5. Проверить, что всё живое (необязательно)

```bash
curl -I http://localhost:3000/                 # HTTP/1.1 200 OK
curl -I http://localhost:3000/category/novosti # HTTP/1.1 200 OK
```

Или просто потыкать меню: главная, «О колледже», «Абитуриентам», «Специальности»,
«Новости» — все разделы открываются без бэкенда.

---

## 4. Откуда берутся данные (фикстуры или API)

Логика в одном файле — `src/lib/api/endpoints.ts`:

| Что задано | Режим | Что происходит |
|---|---|---|
| `API_BASE_URL` пусто (по умолчанию) | фикстуры | JSON из `src/lib/api/fixtures/`, сеть не используется |
| `API_BASE_URL=http://host/api` | API | реальные запросы `list_header`, `list_block`, `category/<slug>` |

Переменная читается из `.env.local` (файл в `.gitignore`, поэтому в git его нет
и на новом компьютере его нужно создать вручную):

```bash
# файл college/.env.local
API_BASE_URL=http://localhost:8000/api
```

Правила:

- после создания/правки `.env.local` **перезапусти** `npm run dev` — Next.js
  читает переменные окружения только при старте;
- адрес без хвостового слэша (`.../api`, а не `.../api/`);
- для клиентских компонентов поддерживается второе имя
  `NEXT_PUBLIC_API_BASE_URL`, для серверного слоя достаточно `API_BASE_URL`;
- если API недоступен, страницы упадут с `ApiError` — для вёрстки удобнее
  режим фикстур (то есть просто не создавать `.env.local`).

---

## 5. Открыть сайт с телефона / другого ПК в сети

Dev-сервер слушает все интерфейсы, адрес для локальной сети печатается в логе:

```
- Network:  http://192.168.31.174:3000
```

Открой этот адрес на телефоне (оба устройства — в одной Wi-Fi сети).
Если не открывается — разреши входящие на порт 3000:

```bash
# Linux (ufw)
sudo ufw allow 3000/tcp
```

Windows — в запросе брандмауэра разрешить Node.js для частных сетей
(или правило для порта 3000 в «Брандмауэр Защитника Windows»).

Сменить порт, если 3000 занят:

```bash
npm run dev -- -p 3001      # http://localhost:3001
```

---

## 6. Прод-сборка (production)

```bash
npm run build   # сборка, проверка типов, генерация статических страниц
npm start       # запуск собранного приложения на 3000
```

Проверено: сборка проходит и **без** `API_BASE_URL` (берёт фикстуры),
итог — 30 заранее отрендеренных страниц (`/`, `/category/[slug]` + 26 разделов).
Если перед сборкой задать настоящий API, данные подтянутся из него
(`API_BASE_URL=... npm run build`).

Другой порт: `npm start -- -p 4000` (или `PORT=4000 npm start`).

На сервере процесс нужно держать живым (systemd/pm2/docker) — `npm start`
сам не демонизируется.

---

## 7. Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер с hot-reload, http://localhost:3000 |
| `npm run build` | прод-сборка + проверка TypeScript |
| `npm start` | запуск прод-сборки (нужен выполненный `build`) |
| `npm run lint` | ESLint (eslint-config-next) |
| `npx tsc --noEmit` | отдельная проверка типов, без сборки |

---

## 8. Структура проекта

```
college/
├── app/                      # маршруты Next.js App Router
│   ├── layout.tsx            # общий каркас: шрифты, Header, Footer
│   ├── page.tsx              # главная страница
│   ├── category/[slug]/      # динамическая страница раздела
│   ├── not-found.tsx         # 404
│   └── globals.css
├── src/
│   ├── components/           # Header, Footer, MobileMenu, home/*, category/*
│   ├── lib/api/              # слой API
│   │   ├── client.ts         # fetch с таймаутом и ошибками ApiError
│   │   ├── endpoints.ts      # базовый адрес и пути эндпоинтов
│   │   ├── source.ts         # API или фикстуры — переключатель режима
│   │   ├── mappers.ts        # zod-валидация и нормализация ответов
│   │   └── fixtures/         # JSON-данные сайта для локальной разработки
│   ├── lib/site.ts           # название сайта, контакты и т.п.
│   └── lib/utils.ts          # cn() для склейки Tailwind-классов
├── public/                   # логотипы, шрифты (brand/, fonts/)
├── docs/brandbook/           # брендбук (PDF, .ai) — исходники фирменного стиля
├── next.config.ts            # Turbopack, Cache Components, Partial Prefetching
├── tailwind.config.ts        # цвета/шрифты брендбука
└── package.json
```

---

## 9. Типовые проблемы

### `Error: listen EADDRINUSE: address already in use :::3000`

Порт 3000 занят — обычно это ранее запущенный dev-сервер, который не остановили
(`Ctrl+C`) или который висит в фоне/другой вкладке терминала.

```bash
# Linux / macOS: кто держит порт
ss -ltnp | grep :3000
lsof -i :3000

# убить по PID из вывода
kill <PID>

# или сразу все процессы Next
pkill -f "next dev"

# либо освободить порт одной командой
fuser -k 3000/tcp
```

```powershell
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

Альтернатива — не убивать, а запуститься на другом порту:
`npm run dev -- -p 3001`.

### `npm ci` падает с `EBADENGINE` / ошибкой версии Node

Node слишком старый. Нужен **20.9+**: обнови Node.js (на Windows/macOS —
установщик с nodejs.org, на Linux — nvm: `nvm install 22 && nvm use 22`).

### `npm ci` падает с `ERESOLVE` или «lock file does not satisfy»

```bash
rm -rf node_modules package-lock.json   # Windows: rmdir /s /q node_modules
npm install
```

Либо просто `npm install` без удаления — если конфликтов версий нет.

### Странные ошибки после обновления кода / «Module not found»

Почисти кеш сборки и переустанови зависимости:

```bash
rm -rf node_modules .next
npm ci
npm run dev
```

### Порт открывается, но страница пустая / ошибка `ApiError`

Значит, в `.env.local` указан недоступный API. Либо запусти бэкенд по этому
адресу, либо убери/закомментируй `API_BASE_URL` — сайт вернётся к фикстурам.

### Предупреждение `MODULE_TYPELESS_PACKAGE_JSON` про `tailwind.config.ts`

Безвредно (Next пересобирает конфиг как ES-модуль с небольшой потерей скорости).
Убирается добавлением `"type": "module"` в `package.json`, но это меняет
трактовку всех `*.js`/`*.mjs` в проекте — без необходимости не трогай.

---

## 10. Обновление проекта

```bash
git pull
npm ci          # если менялись package.json / package-lock.json
npm run dev     # или перезапустить уже запущенный
```

Если проект копировали архивом (без Git) — скачай свежий ZIP и повтори
`npm ci`.

---

## 11. Что не нужно переносить между компьютерами

| Папка/файл | Почему |
|---|---|
| `node_modules/` | платформозависимые бинарники — пересоздаётся через `npm ci` |
| `.next/` | кеш и результат сборки — создаётся сам |
| `.env.local` | в git его нет; на новом месте создаётся вручную (раздел 4) |

---

## 12. Чек-лист развёртывания на новом компьютере

- [ ] Node.js 20.9+ установлен (`node -v`)
- [ ] Git установлен (`git --version`) — либо проект скачан ZIP-архивом
- [ ] `git clone https://github.com/MaximRozanov/college.git && cd college`
- [ ] `npm ci` завершился без ошибок
- [ ] `npm run dev` напечатал `Ready` и `Local: http://localhost:3000`
- [ ] http://localhost:3000 открывается, меню и разделы работают
- [ ] (по желанию) `npm run build` проходит — прод-сборка готова

---

## 13. Полезные ссылки

- Документация Next.js: https://nextjs.org/docs
- Tailwind CSS: https://tailwindcss.com/docs
- Репозиторий проекта: https://github.com/MaximRozanov/college
- Пошаговая история разработки и детали решений — `WORKLOG.txt` в корне проекта
- Брендбук (цвета, шрифты, логотипы) — `docs/brandbook/`

