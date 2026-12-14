# Два сайта на одном сервере

Создайте два файла окружения из шаблонов. Укажите реальные HTTPS-домены в `FORM_OWNER_ORIGIN`, разные значения `COMPOSE_PROJECT_NAME` и разные локальные порты `SITE_PORT`. Примеры используют порты 8081 и 8082. API каждого сайта доступно на его домене под `/api/`. Nginx обращается к backend в сети своего Compose-проекта. SQLite и служебные выгрузки находятся в отдельных томах `third-form-a_site-data` и `third-form-b_site-data`. Публичный reverse proxy обслуживает HTTPS для обоих доменов. Пример для Caddy на хосте приведён в `Caddyfile.example`.

```sh
cp deploy/site-a.env.example deploy/site-a.env
cp deploy/site-b.env.example deploy/site-b.env
```

## Собрать образы

При одинаковой версии исходников оба сайта могут использовать одну пару образов. Для сборки прямо на сервере выполните в корне проекта.

```sh
docker compose --env-file deploy/site-a.env -f compose.yaml -f compose.build.yaml build
docker compose --env-file deploy/site-a.env up -d
docker compose --env-file deploy/site-b.env up -d
```

Если версии исходников различаются, назначьте каждому сайту свои теги `FRONTEND_IMAGE` и `BACKEND_IMAGE` и соберите каждую пару из нужной версии проекта.

## Загрузить готовые образы

Соберите под архитектуру сервера. Пример использует Linux x86-64. Для ARM замените `linux/amd64` на `linux/arm64`.

```sh
docker build --platform linux/amd64 -f Dockerfile.frontend -t third-form/frontend:local .
docker build --platform linux/amd64 -f Dockerfile.backend -t third-form/backend:local .
docker save -o third-form-images.tar third-form/frontend:local third-form/backend:local
```

Перенесите архив, `compose.yaml` и оба настроенных файла окружения на сервер. Загрузите образы и поднимите проекты.

```sh
docker load -i third-form-images.tar
docker compose --env-file deploy/site-a.env up -d
docker compose --env-file deploy/site-b.env up -d
```

## GitHub Actions и GHCR

[Workflow](../.github/workflows/docker-images.yml) запускается при пуше в любую ветку. Он публикует образы для Linux AMD64 и ARM64 в GitHub Container Registry с тегом `sha-<полный SHA коммита>`. Пара `latest` обновляется после успешной сборки обоих образов из основной ветки. Для публикации workflow использует встроенный `GITHUB_TOKEN`.

После завершения задания откройте Actions → Build and publish Docker images. В сводке задания есть две строки для файла окружения сайта.

```dotenv
FRONTEND_IMAGE=ghcr.io/owner/repository-frontend:sha-<полный SHA>
BACKEND_IMAGE=ghcr.io/owner/repository-backend:sha-<полный SHA>
```

Используйте одинаковый тег коммита у фронтенда и бэкенда. Для закрытых пакетов выполните на сервере `docker login ghcr.io` под аккаунтом с доступом на чтение пакетов, используя токен с `read:packages`. Публичные пакеты доступны для скачивания без входа. Затем обновите нужные проекты.

```sh
docker compose --env-file deploy/site-a.env pull
docker compose --env-file deploy/site-a.env up -d
docker compose --env-file deploy/site-b.env pull
docker compose --env-file deploy/site-b.env up -d
```

На двух сайтах можно задать одинаковые образы или разные теги сборок. Базы и файлы бирок остаются в томах соответствующих Compose-проектов.

## Обслуживание

Команды выполняются для выбранного сайта через его файл окружения. Например, выпуск одной бирки для первого сайта.

```sh
docker compose --env-file deploy/site-a.env exec backend npm run owner:issue -- hranilishche 1
```

Восстановление существующей базы делайте из согласованной копии SQLite. Для переноса используйте штатный механизм backup SQLite либо остановите процесс перед копированием. Файл внутри тома должен принадлежать пользователю Node с UID 1000. Для каждого сайта используйте свою копию базы. Обычная перекатка контейнеров через `up -d` сохраняет тома. Команда `down -v` удаляет том конкретного проекта.

Для локальной проверки без HTTPS используйте `FORM_OWNERS_MODE=preview` и адрес вида `http://127.0.0.1:8081` в `FORM_OWNER_ORIGIN`. В режиме `live` укажите точный публичный HTTPS-адрес витрины. Два сайта при этом используют собственные настройки активации и сессии своего домена.
