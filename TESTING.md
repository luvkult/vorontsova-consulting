# Testing — Воронцова Консалтинг

Двухуровневая стратегия: Vitest для чистых функций библиотеки, Playwright для критичных пользовательских путей. Покрывает ПК 5.5 и 9.5 ВКР по ГОСТ 19.x.

## Запуск

```bash
# Unit (быстрые, без БД и без браузера)
npm run test            # все unit-тесты
npm run test:watch      # watch-режим
npm run test:cov        # с покрытием — отчёт в ./coverage/

# E2E (требуют запущенный dev-сервер на :3000 либо стартуют свой)
npm run test:e2e        # headless
npm run test:e2e:ui     # Playwright UI
```

## Структура

```
tests/
├── unit/                       # Vitest — чистые функции, без I/O
│   ├── auth-tokens.test.ts     # generateToken/hashToken/generateSixDigitCode
│   ├── drip.test.ts            # drip-content unlock arithmetic
│   ├── rate-limit.test.ts      # sliding-window rate limiter
│   ├── slot-format.test.ts     # Asia/Vladivostok formatters + isSlotLive/isSlotInPast
│   ├── webhook-ip.test.ts      # ЮKassa CIDR allowlist + dev escape hatch
│   └── yookassa.test.ts        # mock fallback + idempotence-key + amount string
└── e2e/                        # Playwright — реальный браузер против dev-сервера
    ├── auth.spec.ts            # /sign-in /sign-up consent + redirect + admin login
    ├── marketing.spec.ts       # /, /courses, /contacts, /about, /club, /legal/*
    └── seo.spec.ts             # sitemap, robots, JSON-LD, /api/health
```

## Что покрыто (70+ тестов)

### Unit (51)
- **drip-content** — пять кейсов unlock-логики: `unlockBaseAt = null` → бесконечно, `dripDays=0` → мгновенно, точная граница на дату разблокировки, отсчёт оставшихся дней.
- **ЮKassa webhook IP** — 6 кейсов CIDR-проверки + dev escape-hatch `YOOKASSA_ALLOW_ANY_IP=true`. IPv4-mapped IPv6 нормализация. Малформированные адреса не падают.
- **slot-format** — формат русских дат/времени в TZ Asia/Vladivostok, граничные кейсы `isSlotLive` (-15 мин ↔ +duration) и `isSlotInPast`.
- **auth-tokens** — длина и формат 64-hex токенов, детерминизм `hashToken`, отсутствие коллизий, 6-digit код с ведущими нулями (200 итераций), уникальность последовательных токенов.
- **rate-limit** — пропускает до лимита, блокирует limit+1, окно скользит по времени, разные ключи изолированы.
- **yookassa client** — mock-fallback при пустых credentials, real-path с замоканным fetch, уникальный Idempotence-Key на каждый POST, корректный формат `amount.value` (2 десятичных знака), throw на 5xx.
- **subscription** — `CLUB_PLAN` контракт (id, periodDays, amountRub), `nextPeriodEnd` = start + N дней, не мутирует входной Date.
- **markdown-html** — рендер заголовков H1-H3, bullet/ordered lists, bold/italic/code, ссылок, blockquote, hr; XSS-escape сырых `<script>` тегов.

### E2E (19)
- **marketing** — главная (h1 brand-statement), `/courses` (3 опубликованные программы), переход на детальную страницу курса, `/contacts` с consent ФЗ-152, smoke `/about /club /legal/{privacy,terms}`.
- **auth** — `/account` без сессии → 307 → `/sign-in?callbackUrl=…` (proxy.ts gate), `/sign-in` имеет email+password input'ы, `/sign-up` имеет ФЗ-152 consent unchecked-by-default, admin-логин полным циклом до `/admin`.
- **seo** — sitemap.xml содержит курсы + лид-магниты, robots.txt запрещает админ/api/account, главная отдаёт Organization+WebSite JSON-LD, детальная страница курса — Course+BreadcrumbList JSON-LD, `/api/health` отвечает `{ok:true}`.
- **role-guards** — `/admin /curator/* /account` редиректят неавторизованного на `/sign-in`, admin-flow логин → доступ к `/admin/courses` с CRUD-страницей.

## Что осознанно НЕ покрыто

- **ЮKassa real payment + webhook round-trip** — требует sandbox-связку и ngrok. На проде уже тестировался вручную через `5555 5555 5555 4444`.
- **Mux signed JWT** — без реального MUX_TOKEN_ID воспроизводить нечего, библиотека делегирует подпись Node `crypto`.
- **Resend** — отправка идёт через `onboarding@resend.dev`, проверяется приходом письма на sentisie0000@gmail.com.
- **Visual regression** — Playwright `screenshot` доступен, но baseline-скрины раздуют репо. Запустим в Phase L при финальном аудите.

## Mapping на ПК ВКР (для защиты)

| ПК | Что демонстрирует |
|---|---|
| ПК 5.5 — тестирование ИС | Двухуровневая пирамида (51 тест), 6 unit-suite + 3 e2e-suite, mocking стратегия для внешних API (ЮKassa, fetch). |
| ПК 9.5 — методики тестирования | Unit покрывает граничные кейсы (boundary, нулевые/максимальные значения), e2e — пользовательские сценарии до сквозных переходов. Coverage отчёт в `./coverage/`. |

## CI-готовность

`.env` тесты НЕ читают (используется `vi.useFakeTimers` и моки `process.env`). Для CI достаточно:

```yaml
- run: npm ci --legacy-peer-deps
- run: npm run typecheck
- run: npm run test
- run: npx playwright install --with-deps chromium
- run: npm run db:up && npm run db:seed   # только для e2e
- run: npm run test:e2e
```
