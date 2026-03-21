#!/usr/bin/env sh
# zbctl только в образе deploy-process. Сначала деплой BPMN, затем старт экземпляра
# (иначе NOT_FOUND: process definition ... payment_process ... none found).
set -e
cd "$(dirname "$0")/.."
FRAUD="${1:-allow}"
CMD="until nc -z zeebe 26500; do sleep 1; done; \
  echo 'Deploying /process.bpmn...'; \
  zbctl deploy /process.bpmn --host zeebe --port 26500 --insecure; \
  echo 'Creating instance payment_process...'; \
  zbctl create instance payment_process --host zeebe --port 26500 --insecure \
    --variables '{\"paymentId\":\"p-1\",\"amount\":1000,\"fraudDecision\":\"${FRAUD}\"}'"
docker compose run --rm --no-deps deploy-process "$CMD"
