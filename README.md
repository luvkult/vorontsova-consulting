# Воронцова Консалтинг — школа бизнес-наставничества

LMS-платформа для женщин-предпринимателей: публичные курсы, кабинет ученицы, домашние задания с проверкой куратором, клуб по подписке, бронирование 1-на-1 встреч и админка.

**Стек**: Next.js 16 · React 19 · Prisma 7 · PostgreSQL 17 · Auth.js v5 · Mux Player (signed playback) · Whereby Embedded · ЮKassa (one-time + recurring) · Resend · Yandex Metrica · GSAP + Lenis.

**Прод**: <https://consulting.renvix.net>

## Локальный запуск

```bash
docker compose up -d                          # Postgres 17 на :5435
npm ci
npx prisma generate
npm run db:migrate                            # prisma migrate dev
npm run db:seed                               # admin/curator/student + 3 курса
cp .env.example .env                          # заполнить AUTH_SECRET, остальное по необходимости
npm run dev                                   # http://localhost:3000
```

Тестовые аккаунты создаются `prisma/seed.ts` при `db:seed`.

## Production (Docker)

```bash
cp .env.production.example .env
nano .env                                     # POSTGRES_PASSWORD, AUTH_SECRET, CRON_SECRET, YOOKASSA_*, MUX_*, WHEREBY_API_KEY, RESEND_API_KEY

# Сборка + запуск (Postgres + app + nightly pg_dump)
docker compose -f docker-compose.prod.yml up -d --build

# Schema sync + seed (один раз на чистой БД)
docker compose -f docker-compose.prod.yml --profile tools run --rm migrate
```

App слушает `127.0.0.1:3001` (порт намеренно отличается от 3000, чтобы не конфликтовать с другими стеками на хосте). Поверх ставится nginx с HTTPS.

### nginx

```nginx
server {
    server_name consulting.renvix.net;
    listen 443 ssl http2;
    ssl_certificate /etc/letsencrypt/live/consulting.renvix.net/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/consulting.renvix.net/privkey.pem;

    client_max_body_size 16M;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_read_timeout 1d;
    }
}
```

Готовый конфиг лежит в `deploy/nginx.consulting.conf`.

### Cron

Три фоновые задачи с Bearer-аутентификацией по `CRON_SECRET`:

```cron
# /etc/cron.d/vika-cron
0 4 * * * curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" -X POST https://consulting.renvix.net/api/cron/subscription-charge >> /var/log/vika-cron.log 2>&1
0 * * * * curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" -X POST https://consulting.renvix.net/api/cron/notify-upcoming     >> /var/log/vika-cron.log 2>&1
30 4 * * * curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" -X POST https://consulting.renvix.net/api/cron/email-sequences    >> /var/log/vika-cron.log 2>&1
0 3 * * * curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" -X POST https://consulting.renvix.net/api/cron/cleanup             >> /var/log/vika-cron.log 2>&1
```

Шаблон — `deploy/vika-cron`.

### Webhook URLs

| Сервис | URL |
|---|---|
| ЮKassa | `https://consulting.renvix.net/api/yookassa/webhook` |

ЮKassa-webhook проверяет IP по CIDR-allowlist + идемпотентен через таблицу `WebhookEvent`.

## Структура

- `src/app/` — Next.js App Router (RSC по умолчанию, `"use client"` где нужно)
- `src/components/` — UI и фичи, сгруппированы по доменам
- `src/lib/` — серверная бизнес-логика (Prisma, ЮKassa, Mux, Whereby, email, sequences, …)
- `src/lib/actions/` — Server Actions
- `prisma/schema.prisma` — модель БД
- `prisma/seed.ts` — seed (админ, куратор, студент, 3 курса с уроками, welcome-цепочка)
- `tests/` — unit (Vitest) + e2e (Playwright)
- `deploy/` — nginx-конфиг, cron-шаблон, бэкап-папка

## Что внутри (high-level)

- **Маркетинг**: главная (видео-hero + GSAP-секции), `/courses`, `/courses/[slug]`, `/about`, `/club`, `/contacts` (Yandex Maps), `/lead/[slug]` лид-магниты.
- **Auth**: 2-step sign-up с 6-digit email-кодом, sign-in с lockout 5/15min, forgot/reset, raздельные ФЗ-152 чекбоксы, ConsentLog + AuditEvent.
- **Покупка курса**: ЮKassa one-time + 54-ФЗ ФФД 1.2 receipt + IP-allowlist webhook + idempotency. Mock-fallback без credentials.
- **LMS**: Mux Player с подписанными playback URLs (1h JWT), drip-unlock через `unlockBaseAt + dripUnlockDays`, домашки с pipeline curator-review, печатный сертификат.
- **Membership**: ЮKassa recurring (`save_payment_method`) + cron автосписания + ФЗ-376 (отдельный RECURRING consent + one-click cancel). Закрытый форум `/club`.
- **Бронирование 1-на-1**: BookingSlot + atomic claim + Whereby REST + cron-напоминания 24h/1h, TZ Asia/Vladivostok.
- **Админка** `/admin/*`: dashboard, users, courses CRUD (TipTap rich-editor, drag-reorder lessons), orders с refund + manual mark-paid, leads, форум-модерация, email-sequences с linear-cron-dispatch.
- **SEO**: динамические `sitemap.xml`/`robots.txt`, OG-image generator, JSON-LD (Organization/WebSite/Course/BreadcrumbList), Yandex Metrica с consent-gating.

## Команды

```bash
npm run dev          # dev-сервер (Turbopack)
npm run build        # прод-сборка (standalone)
npm start            # запуск собранного
npm run lint         # eslint
npm run test         # vitest run (unit)
npm run test:cov     # с coverage
npm run test:e2e     # playwright (e2e)
npm run db:up        # postgres docker
npm run db:migrate   # prisma migrate dev
npm run db:seed      # prisma db seed
npm run db:studio    # prisma studio
```

## Тестирование

См. [`TESTING.md`](./TESTING.md) — стратегия покрытия, как запускать и расширять.

## Лицензия

Проприетарный код. © ИП Воронцова М. С., 2026. Все права защищены.
