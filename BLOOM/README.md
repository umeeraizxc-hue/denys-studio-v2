# BLOOM — цветочное ателье
- **Автономная версия**: откройте `OPEN_BLOOM.html` двойным кликом в браузере (все стили, скомпилированный JS-бандл, SVG-иконка и 14 дедуплицированных `WebP`-фотографий вшиты внутрь единого файла ~1.5 МБ).
- **Исходники**: папка `source/` (React + TypeScript + Vite, `public/images/*.webp`, `tools/build_standalone.py`).
- **Пересборка**: внутри `BLOOM/source/` выполните `npm ci && npm run build && python3 tools/build_standalone.py`.
