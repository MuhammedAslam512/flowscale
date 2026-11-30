# ⚡ FlowScale — Enterprise Workflow Automation & Event Observability Engine

[![CI/CD Pipeline](https://github.com/your-username/flowscale/actions/workflows/flowscale-ci.yml/badge.svg)](https://github.com/your-username/flowscale)
![Node.js](https://img.shields.io/badge/Node.js-v18+-green?style=flat-square&logo=node.js)
![React](https://img.shields.io/badge/React-v18-blue?style=flat-square&logo=react)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-336791?style=flat-square&logo=postgresql)
![Redis](https://img.shields.io/badge/Redis-BullMQ-DC382D?style=flat-square&logo=redis)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC?style=flat-square&logo=tailwind-css)

FlowScale is a high-throughput, event-driven workflow automation engine designed to ingest external webhooks, execute resilient asynchronous task pipelines with exponential retry backoff, and stream real-time execution telemetry to a React dashboard via Server-Sent Events (SSE).

---

## 🏗️ Architecture Overview

```text
  [ External Webhooks ]  (Stripe, GitHub, Shopify)
            │
            ▼
┌───────────────────────────────┐
│     api-server (Port 5001)    │ ───► Responds 202 Accepte(<20ms)
│ Express + Rate Limiter + JWT  │
└───────────────┬───────────────┘
                │
           Enqueue Job
                ▼
┌───────────────────────────────┐
│     Redis (BullMQ Queue)      │
└───────────────┬───────────────┘
                │
            Pull Task
                ▼
┌───────────────────────────────┐      Execute Webhooks
│   worker-engine (Background)  ├────────────────────────► [ Downstream APIs ]
│ Exponential Backoff Retries   │
└───────────────┬───────────────┘
                │
         Write Logs & Metrics
                ▼
┌───────────────────────────────┐   Stream Telemetry (SSE)
│   Neon PostgreSQL Database    ├────────────────────────►[ React Dashboard ]
│  Workflows, Logs, API Keys    │
└───────────────────────────────┘