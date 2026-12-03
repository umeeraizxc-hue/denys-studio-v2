# Структура запуска и деплоя (5 сайтов)

- Главная витрина портфолио: `index.html` (копия `START_HERE.html`) → `https://denys-studio.vercel.app/`
- Чистые короткие ссылки (настроены через `vercel.json`):
  - `/aurelia` → `AURELIA/OPEN_AURELIA.html`
  - `/bloom` → `BLOOM/OPEN_BLOOM.html`
  - `/refine` → `REFINE/OPEN_REFINE.html`
  - `/kora` → `KORA/OPEN_KORA.html`
  - `/ozera` → `OZERA/OPEN_OZERA.html`
- Папка `PREVIEWS/` содержит рендеры первого экрана каждого сайта (десктоп `1440x900` и мобильный `390x844`).
- Для пересъёмки всех 10 превью строго с первого экрана (`scroll = 0`) на ПК запусти:
  ```bash
  npx playwright install chromium && node scripts/regenerate_previews.mjs
  ```
