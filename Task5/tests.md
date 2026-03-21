## Набор интеграционных и end-to-end тестов

Таблица — пример того, что стоит проверять для платёжной Saga (happy path + corner cases).

| Название | Тип | Компоненты | Предусловия |
|---|---|---|---|
| `Payment_Allow_HappyPath` | E2E | Camunda(Zeebe)+worker+Elasticsearch+Tasklist/Operate | Процесс задеплоен, worker запущен |
| `Payment_Deny_ReleasesFunds` | E2E | Camunda(Zeebe)+worker | Старт процесса с `fraudDecision=deny` |
| `Payment_ManualReview_Approve` | E2E | Camunda(Zeebe)+Tasklist+worker | Старт процесса с `fraudDecision=manual`, затем завершить user task с `manualDecision=allow` |
| `Payment_ManualReview_Deny` | E2E | Camunda(Zeebe)+Tasklist+worker | Старт процесса с `fraudDecision=manual`, затем завершить user task с `manualDecision=deny` |
| `Payment_ManualReview_Cutoff_Allow` | E2E | Camunda(Zeebe)+worker | Старт процесса с `fraudDecision=manual` и **не** завершать user task до срабатывания таймера (cut-off) |
| `Idempotency_ReserveFunds_Retry` | Интеграционный | worker + Zeebe | Смоделировать ретрай job (ошибка в обработчике/повторное выполнение) и убедиться, что `reserve_funds` идемпотентен |
| `Idempotency_CaptureFunds_Retry` | Интеграционный | worker + Zeebe | Повторное выполнение `capture_funds` не должно приводить к двойному списанию (в прототипе — проверка по `paymentId`) |
| `Timeouts_FraudCheck_ResponseTooSlow` | Интеграционный | Payment worker + Fraud stub | Fraud step отвечает с задержкой; система не зависает (ретраи/таймаут) |
| `Observability_ProcessStuckDetection` | Интеграционный | Operate/экспорт в Elasticsearch | Процесс завис (например, ожидание manual review) — должен быть виден в Operate и обнаруживаемым джобой/метрикой |
| `Compensation_OnDeny_AfterReserve` | Интеграционный | worker | При `deny` после `reserve_funds` выполняется `release_funds` + уведомления |

