# Telegram-боти на Vercel

| Бот | Змінна з токеном | Вебхук | Mini App за командою `/app` |
| --- | --- | --- | --- |
| Quiz Lead Bot | `BOT_QUIZ_TOKEN` | `/api/bots/quiz` | DROP Store |
| Support & CRM Bot | `BOT_SUPPORT_TOKEN` | `/api/bots/support` | BLADE Barbershop |
| Funnel & Booking Bot | `BOT_FUNNEL_TOKEN` | `/api/bots/funnel` | BREW Coffee |

1. Створіть трьох ботів через офіційний `@BotFather`. Збережіть їхні токени в захищеному місці. Відкрийте кожен чат і надішліть `/start`, щоб бот міг надсилати вам сповіщення.
2. Додайте змінні до **Project Settings → Environment Variables** на Vercel для середовища **Production**. Потрібні три токени, `ADMIN_CHAT_ID` і `PUBLIC_BASE_URL` з HTTPS-адресою опублікованого сайту. Створіть секрет командою `openssl rand -hex 32` і додайте його як `TELEGRAM_WEBHOOK_SECRET`. Запустіть новий деплой після збереження змінних.
3. Скопіюйте `.env.example` у локальний `.env` і додайте ті самі значення. Виконайте `node BOTS/set-webhooks.mjs`. Скрипт налаштує вебхуки з перевіркою секрету. Файл `.env` ігнорується Git.
4. Заповніть `BOT_LINKS` в обох файлах `index.html` і `START_HERE.html`. Для ботів використайте їхні публічні адреси `https://t.me/<username>`, а для Mini Apps додайте `?start=miniapp` до адреси відповідного бота. Оновіть підписи кнопок на «Відкрити в Telegram».
5. Перевірте `/start` та `/app` у кожному боті. У Telegram відкривайте Mini App кнопкою з повідомлення бота, щоб тестове підтвердження повернулося в чат. Застосунки також відкриваються в браузері за адресами з `LIVE_SITES.md`.

Для локального polling використовуйте окремий тестовий токен і команду `node BOTS/run-local.mjs quiz` (або `support` / `funnel`). Polling від’єднує вебхук відповідного тестового бота.
