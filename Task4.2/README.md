## Task4.2 — минимальный прототип Camunda 8 (Zeebe)

Что внутри:
- `docker-compose.yml` — поднимает Zeebe + Operate + Tasklist + Elasticsearch + worker-сервис + деплой BPMN
- `process.bpmn` — BPMN из Task4.1 (исполнимый, с job types)
- `deploy-process/` — образ для деплоя процесса через `zbctl`
- `worker/` — простой Node.js Zeebe worker, который обрабатывает ключевые шаги процесса

### Запуск

1) Из директории `Task4.2`:

**Вариант A (рекомендуется при проблемах с Docker Hub / DNS в WSL):** только Camunda + деплой BPMN, воркер на хосте:

```bash
docker compose up --build
```

В другом терминале (Node.js 18+):

```bash
cd worker
npm install
ZEEBE_ADDRESS=127.0.0.1:26500 npm start
```

На Windows PowerShell: `$env:ZEEBE_ADDRESS='127.0.0.1:26500'; npm start`

**Вариант B:** всё в Docker, включая воркер (потянет образ `node` при сборке):

```bash
docker compose --profile node-worker up --build
```

Если сборка падает на `auth.docker.io` / DNS timeout — см. [TROUBLESHOOTING.md](./TROUBLESHOOTING.md).

2) Интерфейсы:
- Tasklist: `http://localhost:8082` (логин/пароль `demo/demo`)
- Operate: `http://localhost:8081` (логин/пароль `demo/demo`)

### Как запустить экземпляр процесса

В контейнере **`zeebe` нет `zbctl`** (это только брокер). `zbctl` ставится в образ **`deploy-process`**.

**Вариант 1 — скрипт** (из каталога `Task4.2`):

```bash
chmod +x scripts/create-instance.sh
./scripts/create-instance.sh allow
# или: ./scripts/create-instance.sh deny | manual
```

**Вариант 2 — одна команда** (из каталога `Task4.2`): сначала деплой, потом старт (без деплоя Zeebe вернёт `NOT_FOUND` для `payment_process`):

```bash
docker compose run --rm --no-deps deploy-process \
  'until nc -z zeebe 26500; do sleep 1; done; zbctl deploy /process.bpmn --host zeebe --port 26500 --insecure && zbctl create instance payment_process --host zeebe --port 26500 --insecure --variables "{\"paymentId\":\"p-1\",\"amount\":1000,\"fraudDecision\":\"allow\"}"'
```

Не используйте `docker exec -it zeebe zbctl ...` — получите `executable file not found`.

Если видите `NOT_FOUND` для `payment_process`: контейнер `deploy-process` при `docker compose up` мог завершиться с ошибкой деплоя — смотрите его логи или запустите скрипт `./scripts/create-instance.sh` (он каждый раз делает `deploy` перед `create instance`).

Варианты `fraudDecision`:
- `allow` — прямой успех
- `deny` — отклонение (release funds + уведомления)
- `manual` — появится user task в Tasklist; при завершении укажите переменную `manualDecision` (`allow` или `deny`)

### Что заскриншотить для сдачи
- Скриншоты из **Tasklist UI**, где видно, что процесс отработал (по одному для allow/deny/manual достаточно).
- Скриншот логов worker-сервиса (docker logs), где видно выполнение обработчиков.

