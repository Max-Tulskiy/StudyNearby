[English](traceability.md) · Русский

# Трассировка: бриф требований → изменения OpenSpec

Источник: [requirements-brief.ru.md](requirements-brief.ru.md). Каждая строка связывает требование с изменением и возможностью (capability), которые его описывают. Изменения с пометкой «Harvester» лежат в отдельном проекте, который готовит базу (`../Harvester/openspec/changes/`).

| § брифа | Требование | Изменение | Возможность |
|---|---|---|---|
| запрос пользователя | Определять местоположение по браузеру или другим способом | `add-location-detection` | `location` |
| запрос пользователя | Ручной ввод города, если определить не удалось (точность — город) | `add-location-detection` | `location` |
| запрос пользователя | Данные пользователей не хранятся; только базовое логирование действий | `add-location-detection`, `add-student-onboarding`, `add-analytics-logging` | `location`, `student-profile`, `analytics-logging` |
| запрос пользователя | Удобный современный интерфейс для школьников | `bootstrap-platform` | `web-experience` |
| §1 | Мастер, который спрашивает предметы и баллы ЕГЭ до рекомендаций | `add-student-onboarding` | `student-profile` |
| §1 | Сданные и планируемые экзамены | `add-student-onboarding` | `student-profile` |
| §1 | Средний балл аттестата, индивидуальные достижения, приоритеты, переезд | `add-student-onboarding` | `student-profile` |
| §1 | Тест склонностей (типы Климова) и сферы интересов | `add-student-onboarding` | `aptitude-test` |
| §1 | Исключённые чувствительные данные | `add-student-onboarding` | `student-profile` |
| §2 | Геолокация браузера → ближайший город, координаты отбрасываются | `add-location-detection` | `location` |
| §2 | Запасной вариант — офлайн-GeoIP, адрес только в памяти | `add-location-detection` | `location` |
| §2 | Уровни близости 0–3 и расстояние | `add-reference-geography` | `geography` |
| §2 | Сортировка по уровню, затем по расстоянию | `add-reference-geography`, `add-institution-catalog` | `geography`, `institution-catalog` |
| §3 | Проходные баллы за несколько лет по каждой программе | Harvester `add-admissions-ingestion` | `admission-statistics` |
| §3 | Балл школьника и проверка минимальных баллов по предметам | `add-admission-chance` | `admission-chance` |
| §3 | Прогноз, вероятность, категории, дисклеймер | `add-admission-chance` | `admission-chance` |
| §3 | Мало лет истории → без процента | `add-admission-chance` | `admission-chance` |
| §3 | График истории с отметкой «ты здесь» | `add-admission-chance` | `admission-chance` |
| §3 | Бэктест модели | `add-admission-chance` | `admission-chance` |
| §3 | Допуск по группам экзаменов, сортировка по шансу, близости, интересу | `add-program-recommendation` | `program-recommendation` |
| §4 | База учебных заведений всей России из официальных реестров (T1) | Harvester `add-registry-import` | `registry-import` |
| §4 | Источник, дата и статус у каждого факта | Harvester `add-registry-import` | `data-provenance` |
| §4 | Обход сайтов учебных заведений, извлечение, проверка (T4) | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §4 | Сверка с мониторингом ВШЭ (T2) | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §4 | Агрегаторы (T3) только с разрешения | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §4 | Ежеквартальный график обновления и фиксация в сентябре | Harvester `add-data-refresh` | `data-refresh` |
| §4 | Оповещения о сбоях и устаревших данных | Harvester `add-data-refresh` | `data-refresh` |
| §5 | Анонимный журнал событий, запрещённые поля, хранение 90 дней | `add-analytics-logging` | `analytics-logging` |
| §5 | Страница конфиденциальности | `add-analytics-logging` | `analytics-logging` |
| §6 | Сначала телефон, PWA, тёмная тема, нижняя навигация | `bootstrap-platform` | `web-experience` |
| §6 | Бюджеты LCP и доступности | `bootstrap-platform` | `web-experience` |
| §6 | Каталог, фильтры, поиск, карточки | `add-institution-catalog` | `institution-catalog` |
| §6 | Сравнение до трёх объектов | `add-comparison-and-map` | `comparison` |
| §6 | Карта с кластерами | `add-comparison-and-map` | `map` |
| §6 | Статьи «Как не ошибиться» | `add-institution-catalog` | `guidance-content` |
| §7 | Очередь проверки, аудит, админка с 2FA | Harvester `add-review-console` | `review-console` |
| запрос пользователя | DevSecOps в GitHub Actions: статический анализ (SAST) | `add-devsecops-pipeline` | `devsecops-pipeline` |
| запрос пользователя | Анализ состава (SCA) зависимостей и образов, лицензии, SBOM | `add-devsecops-pipeline` | `devsecops-pipeline` |
| запрос пользователя | Динамический анализ (DAST) работающего приложения | `add-devsecops-pipeline` | `devsecops-pipeline` |
| запрос пользователя (подразумевается) | Поиск секретов, политика блокировки, исключения, защита конвейера, защищённая main | `add-devsecops-pipeline` | `devsecops-pipeline` |
| запрос пользователя (подразумевается) | Свойства безопасности, которые проверяют сканеры (заголовки, cookies, ошибки, лимиты, CORS) | `add-devsecops-pipeline` | `web-security-baseline` |
| запрос пользователя (подразумевается) | Краулер нельзя использовать для обращения к внутренним адресам | Harvester `add-admissions-ingestion` | `admissions-ingestion` |
| §7 | Стек, контейнеры, CI | `bootstrap-platform` (design/tasks) | — (не поведение) |

## Отличия от утверждённого плана

- `location` разделена: справочные данные и близость вынесены в новую возможность `geography` (изменение 2); определение и ручной выбор остались в `location` (изменение 4). Причина: два изменения не могут чисто ввести назначение одной возможности.
- `data-ingestion` разделена на `registry-import` (реестр T1, изменение 3) и `admissions-ingestion` (T4/T2, изменение 6), плюс `data-provenance` и `admission-statistics`. Причина: разные жизненные циклы и проверяемые границы.
- Поправка прогноза на бюджетные места есть в дизайне модели с коэффициентом 0, пока бэктест её не обоснует (в плане она была частью прогноза).
- В `add-location-detection` добавлен документ дизайна (офлайн-GeoIP и обращение с приватными данными).
