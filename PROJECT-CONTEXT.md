---
Назва: Контекст проєкту Alik-vs-Alex
Канон: selection_criteria/v10 та product_criteria/v10
Дата оновлення: 2026-11-23
---

# Alik vs Alex — Project Context

## 0. AI Executive Summary & Navigation Index (Швидкий довідник для агентів)

> [!NOTE]
> Цей розділ є головним вказівником для автономних AI-агентів (LLM). Використовуйте його як Single Source of Truth для миттєвої навігації без потреби парсити весь детальний інженерний контекст.

| Параметр / Інваріант      | Значення                                                             | Локація у коді / Примітка                                       |
| :------------------------ | :------------------------------------------------------------------- | :-------------------------------------------------------------- |
| **Стек**                  | SvelteKit 3 + Svelte 5 (Runes) + TypeScript (`strict: true`) + TW v4 | [package.json](package.json), [vite.config.ts](vite.config.ts)  |
| **Хостинг та домен**      | `https://alik532ua.github.io/Alik-vs-Alex/`                          | GitHub Pages (`adapter-static`), fallback `404.html`            |
| **Префікс сховища**       | `alikvsalex_` (dev: `alikvsalex-dev_`)                               | Суворий фасад у `src/lib/services/storage.ts`                   |
| **Маршрутизація та i18n** | 2 мови (`uk` типова, `en`), сувора заборона `ru`                     | `src/lib/i18n/game.ts`, `src/lib/i18n/content.ts`               |
| **Захист CSP**            | `mode: 'hash'`, повна політика у `vite.config.ts`                    | `vite.config.ts`, `src/csp-hash.test.ts`                        |
| **Безпека XSS & Storage** | Заборона сирого `{@html}` та неізольованого `localStorage`           | `src/security.test.ts`                                          |
| **Error Boundary**        | `<svelte:boundary>` + `hooks.client.ts`                              | Захист від застарілих чанків деплою (`reloadOnce`)              |
| **Тестування та гейти**   | 19 Vitest сьютів (78+ тестів) + Playwright E2E + Axe a11y            | `npm test`, `npm run test:e2e`, `check:build`, `audit:ci`       |
| **CI/CD Автоматизація**   | Deploy + Lighthouse CI + Bundle Budgets                              | `.github/workflows/deploy.yml`, `lighthouse.yml`, `budgets.yml` |

### Швидкий покажчик ключових рішень:

- **Архітектура рушія**: Детермінований Headless Engine (`TDGameEngine`) та скінченний автомат `GameStateMachine` (`src/lib/game/stateMachine.ts`), повністю відокремлені від рендерера Canvas 2D (ADR 0001).
- **Аудіо**: Процедурний синтез через Web Audio API (`GameAudioManager`) із шиною подій та безпечним фолбеком (`src/lib/services/audioFallback.ts`), що унеможливлює падіння при заблокованому автоплеї (ADR 0002).
- **Масштабованість**: Реєстр кастомних сценаріїв `ScenarioRegistry` (`src/lib/game/scenarioRegistry.ts`) з динамічною шкалою складності та валідацією схем для модифікацій.
- **Доступність (a11y)**: Повна клавіатурна сітка (WASD/стрілки), ARIA live region для скрінрідерів, автоматичні тести WCAG 2.2 AA.
- **Контроль бандлу**: Автоматичний перевіряльник бюджету `scripts/check-bundle.mjs` у воркфлоу `budgets.yml` (ліміт: 160 KB gzip JS).

---

## 1. Загальні відомості

- **Назва**: Alik vs Alex (Space Colony Tower Defense)
- **Опис**: Тактична науково-фантастична 2D-стратегія Tower Defense: захист майстерні колонії від хвиль інопланетних загарбників за допомогою переобладнаного промислового устаткування, бойових інженерів та роботизованих ліній.
- **Стек**: SvelteKit 3 (`@sveltejs/kit`), Svelte 5 (Runes), TypeScript (`strict: true`, `checkJs: true`), Tailwind CSS v4 (`@tailwindcss/vite`), HTML5 Canvas 2D, `@sveltejs/adapter-static`.
- **Хостинг**: GitHub Pages (`https://alik532ua.github.io/Alik-vs-Alex/`).
- **Гілка деплою**: `master` (або `main`).

---

## 2. Конфігурація адресації та базового шляху (SEO-v10 § 1.2)

- **SITE_ORIGIN**: `https://alik532ua.github.io`
- **SITE_BASE**: `/Alik-vs-Alex` (у production-збірці; порожній рядок у локальній розробці)
- **paths.relative**: `false` (гарантує коректні абсолютні шляхи при SSR/prerender)
- **paths.origin**: `https://alik532ua.github.io`
- **Fallback**: `404.html` (налаштовано у `vite.config.ts` для GitHub Pages)

---

## 3. Реєстр префіксів сховища (STORAGE-NAMESPACE-v10 § 1)

Сайт розміщено на спільному домені `alik532ua.github.io`, тому всі ключі веб-сховища мають суворий унікальний префікс:

- **Префікси сховища**: `alikvsalex_` (production), `alikvsalex-dev_` (dev), `alikvsalex-<env>_` (інші середовища; `VITE_ENV`)

| Поле                      | Значення          |
| ------------------------- | ----------------- |
| **PROJECT_PREFIX**        | `alikvsalex_`     |
| **STORAGE_PREFIX (prod)** | `alikvsalex_`     |
| **STORAGE_PREFIX (dev)**  | `alikvsalex-dev_` |

### Реєстр ключів сховища

| Ключ (без префікса) | Повний ключ у production     | Призначення                            | Допустимі дані           |
| ------------------- | ---------------------------- | -------------------------------------- | ------------------------ |
| `save_state`        | `alikvsalex_save_state`      | Прогрес, рекорди та налаштування гри   | Перевірений GameSaveData |
| `settings_locale`   | `alikvsalex_settings_locale` | Мова інтерфейсу                        | `uk` або `en`            |
| `loadout`           | `alikvsalex_loadout`         | Вибір веж, героїв і пресета            | Перевірений JSON         |
| `stale_reload`      | `alikvsalex_stale_reload`    | Захист від циклічного перезавантаження | URL поточної сторінки    |

- Прямий доступ до `localStorage` поза фасадом `$lib/services/storage.ts` заборонено (контролюється `src/security.test.ts`).
- Метод `storage.clear()` очищує виключно власні ключі за префіксом (STORAGE-NAMESPACE § 3).

---

## 4. Ігрові системи, баланс та архітектура модулів

1. **Скінченний автомат життєвого циклу (`src/lib/game/stateMachine.ts`)**:
   - `GameStateMachine`: строгий автомат станів (`IDLE` -> `PREPARING` -> `WAVE_ACTIVE` -> `WAVE_COMPLETED` / `VICTORY` / `DEFEAT`, з підтримкою `PAUSED`).
   - Захист від заборонених переходів (неможливо почати хвилю з паузи або перейти у перемогу за наявності живих ворогів).
   - Підписка на події життєвого циклу без прямого зв'язування з компонентами.

2. **Ігровий рушій (`src/lib/game/engine.ts`)**:
   - `TDGameEngine`: чистий клас симуляції тактичної гри з незалежним часовим кроком `update(dt)`.
   - Система маршрутизації ворогів (Waypoints, розрахунок кута та поворот спрайтів).
   - Менеджер снарядів, мін та анімацій лазерів.
   - Механіки бафів, сповільнення, оглушення, зняття броні (armor shred).
   - Шкода героям: наземні вороги бʼють героя поруч (`damage`), плювальник стріляє в героя, якщо поблизу немає роботів чи екзокостюмів. Без здоровʼя герой вибуває на `respawnTime` і повертається з повним.
   - Захист від падіння FPS: `dt` обмежений порогом 0.1s для запобігання квантовим прольотам через колізії.

3. **Реєстр сценаріїв та масштабованість (`src/lib/game/scenarioRegistry.ts`)**:
   - `ScenarioRegistry`: централізований репозиторій кампаній, випробувань та кастомних мап.
   - Динамічний генератор складності `calculateDifficultyMultiplier(wave)` та автоматичне масштабування юнітів.
   - Валідатор структури рівнів, що блокує некоректні модифікації.

4. **Аудіо-шина та фолбек (`src/lib/services/audioFallback.ts` & `src/lib/game/audio.ts`)**:
   - `AudioEventBus`: повна ізоляція подій звуку від бізнес-логіки бою.
   - Автоматичний розблоковувач AudioContext при першій взаємодії користувача (`click`, `keydown`, `touchstart`).
   - Безпечний перехват помилок у разі блокування браузером без переривання гри.

5. **Конфігурації балансу (`src/lib/game/configs.ts`)**:
   - **8 типів веж** (кожна має 4 рівні апгрейду):
     - `drill`, `pile_driver`, `mining_laser`, `fastener`, `exosuit`, `robot_line`, `crane`, `mine_layer`.
   - **10 типів ворогів**:
     - `runner`, `broodmother`, `armored_beetle`, `glider`, `spitter`, `jumper`, `spore_carrier`, `pack_hound`, `heavy_rhino`, `shield_bearer`.
   - **5 спеціалізованих героїв**:
     - `fastener_hero`, `flamer_hero`, `exosuit_hero`, `chemist_hero`, `laser_hero`.

6. **Багатомовність та мовна політика (`src/lib/i18n/game.ts` / LANGUAGE-POLICY-v10)**:
   - Підтримуються виключно 2 мови: **Українська (`uk`)** (основна за замовчуванням) та **Англійська (`en`)**.
   - **Сувора заборона російської мови**: використання російської мови (`ru`, `ru-RU`) суворо заборонено в усьому репозиторії.

---

## 5. Безпека та CSP (SECURITY-v10 & CSP-v10)

- **Режим CSP**: `mode: 'hash'` у `vite.config.ts`.
- **Інлайн-скрипти**: Всі інлайн-скрипти автоматично хешуються функцією `getInlineScriptHashes()` із нормальною CRLF->LF конвертацією для гарантованої крос-платформної ідентичності.
- **Директиви CSP**:
  - `default-src: 'self'`
  - `script-src: 'self' + sha256 hashes`
  - `style-src: 'self' 'unsafe-inline' https://fonts.googleapis.com`
  - `font-src: 'self' https://fonts.gstatic.com data:`
  - `img-src: 'self' data: blob:`
  - `connect-src: 'self'`
  - `frame-ancestors: 'none'`
  - `base-uri: 'self'`
  - `form-action: 'none'`
- **Тестування безпеки**:
  - `src/csp-hash.test.ts`: верифікація цілісності інлайн-скриптів.
  - `src/security.test.ts`: автоматична заборона сирого `{@html}` та захист ізоляції Web Storage.

---

## 6. Надійність та Error Boundaries (ERROR-HANDLING-v10 § 2.2)

- **Клієнтський обробник (`src/hooks.client.ts`)**:
  - Перехоплює та логує неперехоплені помилки в буфер логів.
  - Відновлює сторінку при застарілих чанках нової збірки (`chunkMissing` + `reloadOnce`).
- **Межа помилок Svelte 5 (`<svelte:boundary>`)**:
  - Інтерфейс у `src/routes/+layout.svelte` захищено компонентом `ErrorFallback.svelte`.
- **Матриця обробки відмов (Failure Matrix)**:
  - _Заблокований Web Audio Context_: аудіо-шина `AudioEventBus` глушить подію і повертає `false` замість падіння гри.
  - _Переповнення LocalStorage_: фасад `storage.ts` перехоплює `QuotaExceededError`, скидає найстаріші логи та зберігає критичний стан гри.
  - _Пошкоджений кастомний сценарій_: `ScenarioRegistry.validateScenario()` відхиляє мапу до старту матчу з виведенням зрозумілої помилки.

---

## 7. Модель версіонування (VERSIONING-v10 § 1 & § 2)

- **Модель бампа**: «бамп на коміт» `scripts/bump-version.mjs` (піднімає patch-версію `+0.0.1` на чистому Node ESM без дочірніх процесів `npm`).
- **Синхронізація**: синхронізує `package.json`, `package-lock.json`, `static/app-version.json` та `src/lib/config/version.ts`.
- **Хуки**: `.husky/pre-commit` автоматично викликає тести, перевірку типів та бамп перед створенням коміту.

---

## 8. Політика перевірок, тестування та гейтів якості (CODE-QUALITY-v10)

| Команда                | Гейт canon.json    | Опис перевірки                                                                            |
| :--------------------- | :----------------- | :---------------------------------------------------------------------------------------- |
| `npm run check`        | GATE-SVELTE-CHECK  | Сувора перевірка типів TypeScript та синтаксису Svelte 5 Runes через `svelte-check`       |
| `npm run lint`         | GATE-ESLINT        | Повний лінтинг форматування (Prettier) та коду (ESLint Flat Config)                       |
| `npm run format`       | —                  | Автоматичне виправлення форматування коду                                                 |
| `npm test`             | GATE-TEST-RUNNERS  | Запуск повного комплексу юніт тестів Vitest (19 файлів, 78+ тестів)                       |
| `npm run test:e2e`     | GATE-A11Y-AXE      | Playwright E2E автоматизовані браузерні тести та WCAG 2.2 AA аудит (`tests/a11y.spec.ts`) |
| `npm run check:build`  | GATE-BUILD-OUTPUT  | Автоматичний гейт якості зібраного сайту (`build/index.html`, `build/sitemap.xml`)        |
| `npm run check:bundle` | GATE-BUNDLE-BUDGET | Контроль ваги згенерованого JS бандлу (<160 KB gzip) та CSS (<50 KB gzip)                 |
| `npm run audit:ci`     | GATE-AUDIT         | Строгий автоматичний аудит безпеки npm-пакетів                                            |
| `lhci autorun`         | GATE-LIGHTHOUSE    | Lighthouse CI аудит продуктивності, доступності (minScore: 0.9), SEO та кращих практик    |

### CI/CD Пайплайни GitHub Actions:

1. `.github/workflows/deploy.yml` — збірка, верифікація та деплой на GitHub Pages.
2. `.github/workflows/lighthouse.yml` — повноцінний автономний аудит Lighthouse після публікації.
3. `.github/workflows/budgets.yml` — контроль ваги бандлу при кожному PR та пуші в `main`.

---

## 9. Доступність (a11y) та керування

- **Зменшення руху (`prefers-reduced-motion`)**: При активації системного режиму інтенсивні візуальні струси екрана та спалахи вибухів автоматично деактивуються.
- **Доступність для скрінрідерів (`src/lib/game/a11y.ts`)**:
  - `GameAccessibilityManager`: ARIA live region (`aria-live="polite"`) оголошує запуск хвиль, баланс ресурсів та розміщення веж.
  - Повноцінна клавіатурна сітка навігації стрілками та WASD для позиціонування без миші.
- **Гарячі клавіші (Hotkeys)**:
  - `Space` — Пауза / Продовження гри.
  - `1`, `2` — Перемикання швидкості гри (1x / 2x).
  - `Arrow keys` / `WASD` — Навігація курсором сітки.
  - `Enter` — Зведення обраної вежі на поточній клітинці.
  - `Esc` — Скасування виділеного слоту або режиму будівництва.

---

## 10. Опціональні критерії інженерного та продуктового пакетів

| Критерій              | Застосовано | Причина / Локація                                           |
| :-------------------- | :---------: | :---------------------------------------------------------- |
| **I18N**              |     Так     | Двомовність UA/EN, `src/lib/i18n/game.ts`                   |
| **DEPENDENCIES**      |     Так     | Dependabot, lockfile, `scripts/check-audit.mjs`             |
| **VERSIONING**        |     Так     | `__APP_VERSION__`, `scripts/bump-version.mjs`               |
| **ACCESSIBILITY**     |     Так     | `GameAccessibilityManager`, ARIA live, WCAG 2.2 AA          |
| **STORAGE-NAMESPACE** |     Так     | Префікс `alikvsalex_`, `src/lib/services/storage.ts`        |
| **ERROR-HANDLING**    |     Так     | `<svelte:boundary>`, stale-build захист у `hooks.client.ts` |
| **PURE-SIMULATION**   |     Так     | Ізольований детермінований рушій `src/lib/game/engine.ts`   |
| **LIGHTHOUSE**        |     Так     | `lighthouserc.cjs` з порогами 0.9 для a11y, SEO, best-prac  |
| **BUNDLE-BUDGET**     |     Так     | `scripts/check-bundle.mjs`, поріг 160 KB gzip               |

---

## 11. Прийняті рішення (Decisions)

| Питання               | Обрано                                        | Причина                                                                    | Дата       |
| :-------------------- | :-------------------------------------------- | :------------------------------------------------------------------------- | :--------- |
| **Архітектура рушія** | Детермінований Headless Engine + StateMachine | Можливість стрес-тестування 1000+ ітерацій у Vitest за мілісекунди без DOM | 2026-11-02 |
| **Генерація аудіо**   | Процедурний Web Audio API синтез + EventBus   | Заощадження 10+ МБ мережевого трафіку на аудіофайлах (ADR 0002)            | 2026-11-02 |
| **Мовна політика**    | Українська (основна) + Англійська             | Сувора заборона російської мови в коді, текстах та тестах                  | 2026-11-02 |
| **Ізоляція сховища**  | Префікс `alikvsalex_`                         | Ізоляція на спільному домені `github.io`                                   | 2026-11-02 |
| **Режим CSP**         | `mode: 'hash'` у `vite.config.ts`             | Суворий захист без dynamic nonce на статичному хостингу                    | 2026-11-21 |
| **Контроль бандлу**   | Окремий воркфлоу `budgets.yml`                | Помилка перевищення розміру не блокує деплой контенту                      | 2026-11-23 |

---

## 12. Свідомі відхилення від канону

1. **Процедурний веб-синтез замість звукових банків (ADR 0002)**:
   - _Причина_: Звуки пострілів, лазерів, вибухів та сирен генеруються через Web Audio API в реальному часі, що заощаджує 10+ МБ мережевого трафіку при першому завантаженні гри.
2. **Чистий детермінований крок часу `update(dt)` (ADR 0001)**:
   - _Причина_: Ігрова симуляція математично відокремлена від Canvas 2D, що дозволяє виконувати стрес-тести 1000+ ітерацій у Vitest за мілісекунди без запуску браузерного вікна.
