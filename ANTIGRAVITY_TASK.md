# Мастер-ТЗ для Antigravity: студийный апгрейд портфолио (5 сайтов + 3 независимых Mini Apps + 3 независимых Telegram-бота)

Выполняй задачу поэтапно в локальном репозитории `portfolio-sites` (`https://denys-studio.vercel.app`).
Чтобы не перегружать контекст и не сжигать лимиты, иди строго **по фазам (Фаза 1 → Фаза 2 → Фаза 3 → Фаза 4)** — открывай новый чат под каждую фазу и делай коммит после завершения этапа.

> **Важно по архитектуре:** 5 сайтов, 3 Telegram Mini Apps и 3 Telegram-бота — это **11 полностью независимых проектов с разными брендами и нишами**. Mini Apps и боты **не связаны** с 5 сайтами портфолио (`AURELIA`, `BLOOM`, `REFINE`, `KORA`, `OZERA`) и работают автономно. Главная страница `index.html` служит только витриной, где их удобно просматривать по вкладкам.

## Глобальные правила дизайна и анимаций (анти-нейрослоп)

* **Ориентиры качества и вдохновение:** вдохновляйся лучшими работами с **Awwwards.com** (Site of the Day / Developer Award), **Godly.website** и топовыми коммерческими дизайн-системами — смелая типографическая иерархия, продуманный ритм «воздуха», тактильные переходы, чистая журнальная сетка и внимание к деталям без тяжёлого лагающего WebGL. Для Mini Apps ориентируйся на уровень нативных приложений Apple/Telegram (Wallet, Fragment, премиальный e-commerce), для ботов — на лучшие продуктовые сценарии без лишних шагов и «воды».

* **Уровень исполнения:** аккуратный editorial / studio-дизайн уровня топовых дизайн-студий (чистая композиция, точная типографика, выверенные отступы, живые физичные микровзаимодействия).

* **Строго запрещено («нейрослоп»):**

  * тёмно-синие шаблоны `#090B10` с неоновым `#38BDF8` / `#10B981`;

  * светящиеся фоновые пятна (`ambient-bg`, blur-блобы);

  * перегруженные стеклянные карточки (`backdrop-filter` на каждом блоке) и кислотные градиенты;

  * дёрганые или дешёвые CSS-анимации (`bounce`, бесконечный `pulse`, вращающиеся рамки).

* **Стандарты анимаций (60fps):**

  * Анимировать только `transform` и `opacity`.

  * Кривые плавности: `cubic-bezier(0.22, 1, 0.36, 1)` для появлений, `cubic-bezier(0.16, 1, 0.3, 1)` для карточек и стопки.

  * Плавное появление секций через `IntersectionObserver` с мягким `stagger` (40–70ms), один раз.

  * Обязательная поддержка `@media (prefers-reduced-motion: reduce)`.

  * Нулевой горизонтальный скролл (`overflow-x: clip`) на `390px` и `1440px`.

## Фаза 1. Главная `index.html` + чистые ссылки `vercel.json` + фикс 10 превью

### 1.1. Обнови `vercel.json`

Настрой чистые маршруты для 5 сайтов и 3 независимых Mini Apps (старые пути `OPEN_*.html` сохраняются):

```
{
  "version": 2,
  "cleanUrls": false,
  "trailingSlash": false,
  "rewrites": [
    { "source": "/aurelia", "destination": "/AURELIA/OPEN_AURELIA.html" },
    { "source": "/bloom", "destination": "/BLOOM/OPEN_BLOOM.html" },
    { "source": "/refine", "destination": "/REFINE/OPEN_REFINE.html" },
    { "source": "/kora", "destination": "/KORA/OPEN_KORA.html" },
    { "source": "/ozera", "destination": "/OZERA/OPEN_OZERA.html" },
    { "source": "/miniapps/drop-store", "destination": "/MINIAPPS/drop-store/index.html" },
    { "source": "/miniapps/barber-booking", "destination": "/MINIAPPS/barber-booking/index.html" },
    { "source": "/miniapps/brew-order", "destination": "/MINIAPPS/brew-order/index.html" }
  ]
}

```

### 1.2. Пересними все 10 превью в `PREVIEWS/` строго на первом экране (`scroll = 0`)

**Проблема:** текущие 10 файлов в `PREVIEWS/` сняты прокрученными вниз (видны футеры и формы).
Создай `scripts/regenerate_previews.mjs`:

```
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const previewsDir = path.join(root, 'PREVIEWS');

const sites = [
  ['AURELIA', 'AURELIA/OPEN_AURELIA.html'],
  ['BLOOM', 'BLOOM/OPEN_BLOOM.html'],
  ['REFINE', 'REFINE/OPEN_REFINE.html'],
  ['KORA', 'KORA/OPEN_KORA.html'],
  ['OZERA', 'OZERA/OPEN_OZERA.html'],
];

const browser = await chromium.launch();
try {
  for (const [name, relPath] of sites) {
    const url = 'file://' + path.join(root, relPath);

    const dPage = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await dPage.goto(url, { waitUntil: 'networkidle' });
    await dPage.evaluate(() => window.scrollTo(0, 0));
    await dPage.waitForTimeout(700);
    await dPage.screenshot({ path: path.join(previewsDir, `${name}_desktop_1440.webp`), type: 'webp', quality: 88 });
    await dPage.close();

    const mPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
    await mPage.goto(url, { waitUntil: 'networkidle' });
    await mPage.evaluate(() => window.scrollTo(0, 0));
    await mPage.waitForTimeout(700);
    await mPage.screenshot({ path: path.join(previewsDir, `${name}_mobile_390.webp`), type: 'webp', quality: 88 });
    await mPage.close();

    console.log(`Captured ${name}`);
  }
} finally {
  await browser.close();
}

```

Запусти (`node_modules/` должен быть в `.gitignore`) и убедись, что на всех 10 файлах виден **Hero (первый экран)**.

### 1.3. Полный редизайн `index.html` (и синхронизация в `START_HERE.html`)

* **Палитра:** светлый студийный фон `#F7F6F2`, чистые белые карточки `#FFFFFF`, мягкая подложка `#EFECE4`, текст `#111111`, вторичный `#57534E`, тонкие разделители `1px solid rgba(17,17,17,0.11)`, сдержанный акцент `#C2410C` или `#1B4332`.

* **Типографика:** `Manrope` / `Onest` (с кириллицей) + `JetBrains Mono` для нумерации `01 / 05` и цен. Язык интерфейса — живой украинский.

* **Первый экран (Above the Fold) — сразу видно стопку карточек друг на друге:**

  * Слева (на мобилке сверху, компактно):

    * Бейдж-строка без заливки: `DENYS STUDIO · Київ / Україна`

    * `H1`: «Сайти, Telegram Mini Apps та боти для бізнесу»

    * Подзаголовок (1–2 строки): «Чистий дизайн без важких конструкторів, швидкий адаптив під телефон. Старт із живого прев’ю першого екрана.»

    * 2 кнопки: **«Написати в Telegram»** (`https://t.me/unorazer?text=...`) и **«Дивитись роботи ↓»** (`#works`).

  * Справа (на мобилке сразу под заголовком, **в пределах первого экрана**):

    * **Интерактивная стопка (Card Stack) из 5 карточек друг на друге:** REFINE (`/refine`), AURELIA (`/aurelia`), BLOOM (`/bloom`), OZERA (`/ozera`), KORA (`/kora`).

    * Нижние карточки слегка сдвинуты вниз, уменьшены по `scale` (0.96, 0.92, 0.88) и имеют деликатный угол (`±1.5deg`) + мягкую тень — сразу читается живая колода примеров.

    * **Механика стопки (чистый JS):** перелистывание по **свайпу пальцем (touch/pointer drag)** с реальным следованием за пальцем и физичным отлётом, по клику на кнопки `← / →`, по клику на следующую карточку и по стрелкам клавиатуры.

    * На активной карточке: крупный скрин (`PREVIEWS/<NAME>_desktop_1440.webp`), номер `01 / 05`, название + ниша и кнопка **«Відкрити сайт ↗»**.

* **Секция `#works` с 3 независимыми вкладками-фильтрами:**

  * **«Сайти (5)»** — 5 карточек (`REFINE`, `AURELIA`, `BLOOM`, `OZERA`, `KORA`) с переключением Desktop/Mobile, списком фич, кнопками «Відкрити наживо ↗» и «Замовити схожий» (`@unorazer`).

  * **«Telegram Mini Apps (3)»** — 3 отдельные карточки независимых Mini Apps (`DROP Store`, `BLADE Barbershop`, `BREW Coffee`) с кнопками **«Відкрити демо ↗»** (`/miniapps/...`) и **«Запустити в Telegram»** (ссылки задаются через единый объект `BOT_LINKS` в начале `<script>`).

  * **«Telegram-боти (3)»** — 3 отдельные карточки независимых ботов (`Quiz Lead Bot`, `Support & CRM Bot`, `Funnel & Booking Bot`) с описанием логики, превью диалога и кнопкой **«Протестувати в TG ↗»** (через тот же объект `BOT_LINKS`).

* **Секция `#pricing`:** 3 понятные карточки (Лендінг від 4 500 грн / Сайт із калькулятором або Telegram-бот від 7 500 грн / Каталог або Telegram Mini App від 9 500 грн) с переходом в `@unorazer`.

* **Секция `#process`:** 4 шага работы + лаконичный CTA и футер.

* **Абсолютные OpenGraph-теги в `<head>`:**

  ```
  <meta property="og:type" content="website">
  <meta property="og:locale" content="uk_UA">
  <meta property="og:url" content="https://denys-studio.vercel.app/">
  <meta property="og:title" content="DENYS STUDIO — Сайти, Telegram Mini Apps та боти для бізнесу">
  <meta property="og:description" content="5 живих сайтів, 3 Telegram Mini Apps та 3 боти в портфоліо. Розробка під ключ від 4 500 грн за 2–4 дні.">
  <meta property="og:image" content="https://denys-studio.vercel.app/PREVIEWS/REFINE_desktop_1440.webp">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="https://denys-studio.vercel.app/PREVIEWS/REFINE_desktop_1440.webp">
  
  ```

* Синхронизируй `index.html` → `START_HERE.html`.

## Фаза 2. Полиш анимаций, дизайна и OG-тегов на всех 5 сайтах

Аккуратно улучши каждый из 5 файлов (`AURELIA/OPEN_AURELIA.html`, `BLOOM/OPEN_BLOOM.html`, `REFINE/OPEN_REFINE.html`, `KORA/OPEN_KORA.html`, `OZERA/OPEN_OZERA.html`), **сохраняя уникальную палитру, структуру и всю логику каждого сайта**:

1. **Плавные студийные анимации (60fps):**

   * Добавить мягкое появление секций и карточек через `IntersectionObserver` (`opacity` + `translateY(18px)` → `0`, `cubic-bezier(0.22, 1, 0.36, 1)`).

   * Улучшить тактильные hover/active переходы на кнопках, табах, фильтрах и модалках.

   * Проверить мобильную верстку на `390px`: никакой обрезки под sticky-шапкой (`scroll-margin-top`), аккуратные отступы, нулевой горизонтальный скролл.

2. **Абсолютные OpenGraph + Twitter Card теги в `<head>` каждого из 5 сайтов:**

   * `AURELIA` → `og:url` `https://denys-studio.vercel.app/aurelia`, `og:image` `.../PREVIEWS/AURELIA_desktop_1440.webp`

   * `BLOOM` → `og:url` `https://denys-studio.vercel.app/bloom`, `og:image` `.../PREVIEWS/BLOOM_desktop_1440.webp`

   * `REFINE` → `og:url` `https://denys-studio.vercel.app/refine`, `og:image` `.../PREVIEWS/REFINE_desktop_1440.webp`

   * `KORA` → `og:url` `https://denys-studio.vercel.app/kora`, `og:image` `.../PREVIEWS/KORA_desktop_1440.webp`

   * `OZERA` → `og:url` `https://denys-studio.vercel.app/ozera`, `og:image` `.../PREVIEWS/OZERA_desktop_1440.webp`

3. После правок снова прогнать `node scripts/regenerate_previews.mjs`.

## Фаза 3. 3 независимых рабочих Telegram Mini Apps (`/MINIAPPS/`)

Создай 3 полностью автономных мобильных Mini App (не связанных с 5 сайтами, со своими брендами и визуальным стилем, без нейрослопа). Каждый работает как в обычном браузере (для быстрого просмотра), так и нативно внутри Telegram через `<script src="https://telegram.org/js/telegram-web-app.js"></script>`.

### Общие требования ко всем 3 Mini Apps

* Mobile-first дизайн уровня нативного iOS/Telegram приложения (`max-width: 480px` по центру на ПК, 100% ширины на телефоне).

* Интеграция `window.Telegram?.WebApp`: `tg.ready()`, `tg.expand()`, `tg.HapticFeedback`, `tg.MainButton`, `tg.BackButton`.

* Автоматический fallback-бар внизу экрана, если открыто в обычном браузере вне Telegram (чтобы клиент мог протестировать весь флоу и без TG).

* При подтверждении — отправка данных через `tg.sendData(JSON.stringify(payload))` + красивый экран подтверждения заказа с номером и анимацией.

### Состав 3 независимых Mini Apps

1. **`MINIAPPS/drop-store/index.html` (`/miniapps/drop-store`) — `DROP` (Магазин кроссовок / стритвира):**

   * Светлый минималистичный e-commerce в духе Nike SNKRS / END.

   * Фильтры по брендам/категориям, карточка товара с выбором размера EU `38–45`, живая корзина, промокод (`DROP10` на -10%), оформление доставки Новой Почтой через `MainButton`.

2. **`MINIAPPS/barber-booking/index.html` (`/miniapps/barber-booking`) — `BLADE` (Онлайн-запись в барбершоп):**

   * Строгий монохромно-графитовый стиль с тёплым акцентом (без неона).

   * Пошаговая запись за 20 секунд: выбор услуги с ценой и длительностью → выбор барбера с рейтингом → горизонтальный календарь + свободные слоты времени → подтверждение записи через `MainButton`.

3. **`MINIAPPS/brew-order/index.html` (`/miniapps/brew-order`) — `BREW` (Кофейня — предзаказ кофе к приходу):**

   * Тёплый кофейный editorial-стиль (крем, эспрессо, крафт).

   * Меню (Кава, Матча, Випічка), быстрая кастомизация напитка (объём S/M/L, обычное/овсяное/безлактозное молоко, сиропы), выбор времени «Заберу через 5 / 10 / 15 хв», мини-карта лояльности («4 з 6 кав до безкоштовної») и оплата/заказ через `MainButton`.

## Фаза 4. 3 независимых рабочих Telegram-бота (`/BOTS/` + `/api/bots/`)

Сделай 3 полностью автономных рабочих Telegram-бота на **Node.js** (чистый `fetch` к Telegram Bot API — без тяжёлых зависимостей). Каждый бот работает **самостоятельно** (не зависит от сайта) и поддерживает два режима:

1. **Бесплатный продакшн на Vercel Serverless Functions** (`/api/bots/quiz.js`, `/api/bots/support.js`, `/api/bots/funnel.js`) — 24/7 без оплаты сервера.

2. **Локальный запуск на ПК** (`BOTS/run-local.mjs` в polling-режиме) — чтобы легко тестировать и запускать хоть с ноута, хоть с любого хостинга.

### Состав 3 независимых ботов (живой украинский)

1. **Бот 1 — `quiz` (`api/bots/quiz.js`) — Бот-квиз и калькулятор заявок (идеален для продажи таргетологам и бизнесу):**

   * `/start` → «Розрахуйте вартість за 30 секунд» → 4 интерактивных вопроса с inline-кнопками (Ніша → Задача → Терміни → Чи є матеріали).

   * Автоматический расчёт ориентировочной вилки стоимости → запрос контакта (`request_contact` или ввод телефона/ника) → мгновенная отправка карточки «гарячого ліда» админу (`ADMIN_CHAT_ID`).

2. **Бот 2 — `support` (`api/bots/support.js`) — Бот-поддержка и приём заявок для сервисного бизнеса / магазина:**

   * `/start` → главное меню: «❓ Часті питання (FAQ)», «📦 Залишити заявку / звернення», «🕒 Графік і контакти».

   * Пошаговый сбор обращения (тема → описание → контакт) → присвоение номера тикета `#1042` клиенту + отправка админу (`ADMIN_CHAT_ID`) с inline-кнопкой «✅ Взяти в роботу».

3. **Бот 3 — `funnel` (`api/bots/funnel.js`) — Бот-воронка для экспертов / онлайн-школ (лид-магнит + запись на консультацию):**

   * `/start` → выдача мини-гайда / чек-листа прямо в чате → короткая квалификация (2 вопроса) → запись на бесплатную консультацию с выбором удобного дня и времени через inline-кнопки → подтверждение клиенту и уведомление админу (`ADMIN_CHAT_ID`).

### Общие файлы для запуска ботов

* `api/bots/_telegram.js` — компактный хелпер для Telegram Bot API (`sendMessage`, `editMessageText`, `answerCallbackQuery`, клавиатуры).

* `BOTS/run-local.mjs` — локальный polling-раннер для запуска любого из 3 ботов одной командой.

* `BOTS/set-webhooks.mjs` — скрипт в 1 команду для привязки всех 3 ботов к Vercel.

* `.env.example` с переменными:

  ```
  BOT_QUIZ_TOKEN=
  BOT_SUPPORT_TOKEN=
  BOT_FUNNEL_TOKEN=
  ADMIN_CHAT_ID=
  PUBLIC_BASE_URL=https://denys-studio.vercel.app
  
  ```

* **`BOTS_SETUP.md`** — короткая пошаговая инструкция для Дениса:

  1. Как за 2 минуты создать 3 бота в `@BotFather` (и при желании привязать к ним или к отдельным ботам 3 Mini Apps через `Menu Button`).

  2. Как узнать свой `ADMIN_CHAT_ID` через `@userinfobot`.

  3. Куда вставить токены в Vercel (Settings → Environment Variables) и какую команду запустить (`node BOTS/set-webhooks.mjs`), чтобы все 3 бота работали 24/7 бесплатно.

  4. Где в `index.html` (объект `BOT_LINKS`) вписать `@username` готовых ботов.

## Финальная проверка и деплой

1. Проверь в браузере (1440px и 390px) главную `index.html` (стопка карточек + 3 независимых вкладки), 5 сайтов и 3 Mini Apps.

2. Обнови `LIVE_SITES.md` со всеми маршрутами и структурой.

3. Убедись, что `.env` и `node_modules/` в `.gitignore`.

4. Закоммить и запушь в `main`:

   ```
   git status
   git add -A
   git commit -m "Studio redesign with hero card stack, animations polish, 3 standalone Mini Apps and 3 standalone Telegram bots"
   git push origin main
   
   ```