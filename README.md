# Async Notification Service

> Portfolio Project #3 — Demonstrates real-world async job processing with queues, workers, retry logic, and dead letter queue.

---

## Architecture

```
┌─────────────────┐         ┌──────────────────────┐         ┌──────────────────┐
│  HTTP Client    │──POST──▶│   API (Express :3000) │──job──▶ │  Redis + BullMQ  │
└─────────────────┘         └──────────────────────┘         └────────┬─────────┘
                                      │                                │
                               persists order                    consumes job
                                      │                                │
                                      ▼                                ▼
                             ┌─────────────────┐         ┌────────────────────────┐
                             │   SQLite (DB)   │◀────────│   Worker Process       │
                             └─────────────────┘  update │                        │
                                                  status │  ├── process order     │
                                                         │  ├── simulate failure  │
                                                         │  ├── retry w/ backoff  │
                                                         │  ├── send notification │
                                                         │  └── DLQ on exhaustion │
                                                         └────────────────────────┘
```

**Two independent Node.js processes** — API and Worker scale separately (real production pattern).

---

## Features

| Feature | Details |
|---------|---------|
| **Job Queue** | BullMQ + Redis, published by the API |
| **Separate Worker** | Independent process, configurable concurrency |
| **Auto Retry** | 3 attempts with exponential backoff (2s → 4s) |
| **Dead Letter Queue** | Failed jobs preserved in "failed" set for audit |
| **Structured Logs** | Winston JSON + `logs/errors.log` file |
| **Bull Board** | Web dashboard at `/admin/queues` |
| **Failure Simulation** | `SIMULATE_FAILURES=true` triggers 40% random failures |
| **Persistence** | Prisma + SQLite (swap to PostgreSQL by changing one line) |

---

## Tech Stack

- **Node.js + TypeScript**
- **BullMQ** — queue management
- **Redis** — message broker (via Docker)
- **Express** — REST API
- **Prisma + SQLite** — persistence
- **Winston** — structured logging
- **Bull Board** — queue dashboard
- **Zod** — payload validation

---

## Getting Started

### Prerequisites

- Node.js 18+
- Docker + Docker Compose

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

### 3. Start Redis

```bash
docker-compose up -d
```

### 4. Run database migration

```bash
npm run db:migrate
```

### 5. Start the API and Worker (separate terminals)

```bash
# Terminal 1 — API
npm run dev:api

# Terminal 2 — Worker
npm run dev:worker
```

---

## API Endpoints

### Create Order
```bash
POST /orders
Content-Type: application/json

{
  "customerId": "user-123",
  "customerEmail": "customer@example.com",
  "items": [
    {
      "productId": "prod-1",
      "name": "Mechanical Keyboard",
      "quantity": 1,
      "price": 450.00
    }
  ],
  "total": 450.00
}
```

Response `202 Accepted`:
```json
{
  "orderId": "uuid",
  "jobId": "1",
  "status": "pending",
  "message": "Order received and queued for processing"
}
```

---

### List Orders
```bash
GET /orders
```

---

### Get Order by ID
```bash
GET /orders/:id
```

---

### Get Job Status
```bash
GET /jobs/status/:jobId
```

Response:
```json
{
  "jobId": "1",
  "state": "completed",
  "orderId": "uuid",
  "attempts": 2,
  "maxAttempts": 3,
  "failedReason": null,
  "processedOn": 1234567890,
  "finishedOn": 1234567891
}
```

---

### Bull Board Dashboard
```
GET /admin/queues
```
Visual dashboard showing waiting, active, completed, and failed jobs.

---

### Health Check
```bash
GET /health
```

---

## Observing Retry and DLQ in Action

### Enable failure simulation

In your `.env`:
```bash
SIMULATE_FAILURES=true
FAILURE_RATE=0.4   # 40% chance of failure per attempt
```

### Watch it happen

1. Create an order via `POST /orders`
2. Watch the Worker terminal — you'll see:

```
ATTEMPT FAILED:
  event: JOB_ATTEMPT_FAILED
  attempt: 1
  nextRetryIn: 2s

ATTEMPT FAILED:
  event: JOB_ATTEMPT_FAILED
  attempt: 2
  nextRetryIn: 4s

DLQ (all attempts exhausted):
  event: JOB_MOVED_TO_DLQ
  attempts: 3
  failedReason: [SIMULATED] Random failure during order processing
```

3. Open Bull Board at `http://localhost:3000/admin/queues`
   - Failed jobs appear in the **Failed** tab with full payload and stack trace
4. Check `logs/errors.log` for persistent DLQ audit log

### Retry backoff schedule

| Attempt | Wait before retry |
|---------|-------------------|
| 1st failure | 2 seconds |
| 2nd failure | 4 seconds |
| 3rd failure | → Moved to DLQ |

---

## Project Structure

```
src/
├── api/
│   ├── controllers/      # Request handlers
│   ├── middlewares/      # Error handler, request logger
│   └── routes/           # Express route definitions
├── config/
│   ├── env.config.ts     # Typed env vars
│   ├── redis.config.ts   # IORedis connection (maxRetriesPerRequest: null)
│   └── queue.config.ts   # BullMQ Queue + QueueEvents
├── database/
│   └── prisma.client.ts  # Prisma singleton
├── jobs/
│   ├── definitions/      # Job payload interfaces
│   └── producers/        # Functions to enqueue jobs
├── services/
│   ├── order.service.ts  # Order CRUD
│   ├── notification.service.ts  # Email/log notification
│   └── dlq.service.ts    # Dead letter queue handler
├── utils/
│   ├── logger.ts         # Winston JSON logger
│   └── random-failure.ts # Controlled failure simulation
├── workers/
│   ├── processors/       # Job processing logic
│   └── worker.ts         # Worker process entry point
├── app.ts                # Express app + Bull Board
└── server.ts             # HTTP server entry point
```

---

## Why Two Separate Processes?

The API and Worker are **independent Node.js processes**. This mirrors real production architecture:

- The API is **stateless** — it just receives requests and enqueues jobs
- Workers can be **scaled horizontally** — add more worker instances without touching the API
- A Worker crash **does not affect** the API
- Jobs are **durable** — if the Worker is down, jobs wait in Redis and are processed when it comes back up

---

## Key Technical Decisions

| Decision | Why |
|----------|-----|
| `maxRetriesPerRequest: null` in IORedis | BullMQ uses blocking Redis commands (BLPOP) — this config is required |
| `removeOnFail: false` | Failed jobs stay in Redis for audit, visible in Bull Board with full payload |
| SQLite | No extra Docker container needed; swap to PostgreSQL by changing one line in `schema.prisma` |
| Exponential backoff | Avoids thundering herd on downstream failures |
| Zod validation | Strong input validation at API boundary — rejects malformed requests early |
