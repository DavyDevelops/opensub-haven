📦 SubTrack — Self-Hosted Subscription & API Monetization Platform

A production-grade backend system for managing subscriptions, entitlements, API keys, webhooks, and billing logic across mobile and web applications.

Inspired by systems like RevenueCat, Stripe, Kong Inc., and Svix.

🚀 Overview

SubTrack is a backend-first developer platform that provides:

Subscription management (iOS / Android / Web)
API gateway with usage tracking & rate limiting
Webhook delivery system with retries
Entitlements-based access control
Multi-tenant SaaS architecture
🎯 Core Problem

Modern developers struggle with:

Apple / Google subscription complexity
Managing entitlements across devices
Building reliable webhook systems
API monetization & rate limiting
Multi-tenant SaaS backend complexity

SubTrack solves this by providing a unified backend system.

🧱 System Architecture
Clients (Mobile / Web / CLI)
        ↓
Express API Gateway
        ↓
Service Layer (Domain Logic)
        ↓
PostgreSQL (Prisma ORM)
        ↓
Redis (Caching + Queues)
        ↓
BullMQ Workers
        ↓
External APIs:
  - Apple StoreKit
  - Google Play Billing
🏗️ Architecture Principles
API-first design
Event-driven backend
Multi-tenant isolation
Idempotent operations
Async processing via queues
Stateless API layer
🧠 Core Modules
1. Subscription Engine

Handles lifecycle of subscriptions:

State Machine
PENDING → ACTIVE → RENEWED → CANCELLED → EXPIRED
                     ↓
                GRACE_PERIOD
Responsibilities
Receipt validation (Apple / Google)
Subscription lifecycle updates
Entitlement assignment
Expiry tracking
2. API Gateway (Monetization Layer)

Acts as a control plane for APIs.

Features
API key authentication
Rate limiting per plan
Usage tracking
Request logging
Developer analytics
Example Rate Limits
free:
  requests_per_day: 1000

pro:
  requests_per_day: 100000

enterprise:
  unlimited: true
3. Webhook System

Reliable event delivery engine with retries.

Features
Event storage
Delivery tracking
Retry engine (exponential backoff)
Dead letter queue (DLQ)
Signature verification
4. Multi-Tenant System

Each app is isolated:

Separate API keys
Separate data boundaries
Separate webhook endpoints
Separate subscription data
🧾 Data Model (Prisma Schema)
App
model App {
  id        String @id @default(cuid())
  name      String
  apiKey    String @unique
  createdAt DateTime @default(now())
}
User
model User {
  id         String @id @default(cuid())
  externalId String?
  email      String?
  createdAt  DateTime @default(now())
}
Product (Subscription Plan)
model Product {
  id         String @id @default(cuid())
  appId      String
  name       String
  identifier String
  platform   String
}
Subscription
model Subscription {
  id            String @id @default(cuid())
  userId        String
  appId         String
  productId     String

  status        String
  platform      String

  originalTxId  String?
  purchaseToken String?

  startedAt     DateTime
  expiresAt     DateTime?

  createdAt     DateTime @default(now())
}
Event
model Event {
  id        String @id @default(cuid())
  appId     String
  type      String
  payload   Json
  createdAt DateTime @default(now())
}
Webhook Delivery Attempt
model WebhookDeliveryAttempt {
  id           String @id @default(cuid())
  eventId      String
  url          String
  status       String
  responseCode Int?
  latencyMs    Int?
  createdAt    DateTime @default(now())
}
Dead Letter Queue
model WebhookDLQ {
  id        String @id @default(cuid())
  eventId   String
  reason    String
  payload   Json
  createdAt DateTime @default(now())
}
🔁 Webhook Retry Strategy
Retry Schedule
Attempt 1 → immediate
Attempt 2 → 30s
Attempt 3 → 2m
Attempt 4 → 10m
Attempt 5 → 1h
Attempt 6 → 6h
Attempt 7 → 24h → DLQ
Failure Handling Flow
Attempt delivery
Log response
If failure:
increment attempt count
schedule retry via BullMQ
If max retries exceeded:
move to DLQ
Idempotency

Every webhook includes:

X-Subtrack-Event-ID: evt_123
Signature Verification
HMAC_SHA256(payload, webhook_secret)
🔐 API Key Security Model
Header
x-api-key: sk_live_xxx
Middleware Flow
Extract API key
Validate against DB
Attach App context
Proceed to route
Middleware Example
req.app = {
  id: "app_123",
  apiKey: "sk_live_xxx"
}
🧪 API Request Validation (Zod Layer)
Design Principles
Schema per route
Strong typing
Shared validation middleware
Consistent error format
Validation Middleware
const validate = (schema) => (req, res, next) => {
  const parsed = schema.parse({
    body: req.body,
    params: req.params,
    query: req.query
  });

  req.body = parsed.body;
  next();
};
Example Schema
z.object({
  body: z.object({
    userId: z.string(),
    appId: z.string(),
    receipt: z.string()
  })
})
⚙️ API Design
Apps
POST /v1/apps
GET /v1/apps/:id
Products
POST /v1/products
Subscriptions
GET /v1/subscriptions/:userId
POST /v1/apple/verify
POST /v1/google/verify
Webhooks
POST /v1/webhooks
POST /v1/webhooks/events/:id/replay
API Gateway
GET /v1/keys
POST /v1/keys
DELETE /v1/keys
GET /v1/usage
🔄 Subscription State Machine
PENDING
  ↓
ACTIVE
  ↓
RENEWED
  ↓
CANCELLED
  ↓
EXPIRED
  ↓
GRACE_PERIOD
🧠 Core Backend Systems
1. Event System

Every subscription change emits an event.

2. Worker System
webhook delivery
retries
subscription expiry checks
3. Queue System

BullMQ:

deliver_webhook
retry_webhook
expire_subscription
🧱 Folder Structure (Monorepo Ready)
apps/
  api/
  worker/

packages/
  sdk/
  cli/
  shared/

src/
  api/
  services/
  workers/
  integrations/
    apple/
    google/
  middleware/
  validations/
  utils/
🐳 CI/CD PIPELINE
Test
run: npm test
Build
run: npm run build
Docker
run: docker build -t subtrack .
Deploy
Push to main → auto deploy
Run migrations
Restart workers
🧩 Tech Stack
Express.js
TypeScript
Prisma
PostgreSQL
Redis
BullMQ
Zod
Docker
GitHub Actions
📊 What This Project Demonstrates

If you build this properly, you show:

Backend Engineering
Event-driven architecture
Queue systems
Webhook reliability
API design
System Design
Multi-tenancy
State machines
Distributed systems thinking
Production Skills
CI/CD
Dockerization
Observability patterns