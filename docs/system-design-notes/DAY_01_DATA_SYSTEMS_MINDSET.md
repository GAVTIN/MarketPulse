# Day 1: Data Systems Mindset

## Learning Goal

By the end of Day 1, you should be able to explain why modern backend systems are not just APIs plus databases. They are usually composed data systems made from databases, caches, queues, indexes, streams, and batch jobs, all working together to provide product behavior.

## 1. What Makes an Application Data-Intensive?

An application is data-intensive when the main challenge is not raw CPU computation, but handling data well.

Typical challenges:

- The amount of data is large.
- The data changes quickly.
- The data has many relationships.
- Users expect low-latency reads.
- Writes must be correct even under concurrency.
- Different parts of the product need different views of the same data.
- The system must keep working when machines, networks, or humans make mistakes.

Examples:

- Trading platform: orders, portfolios, price feeds, transactions, audit logs.
- Social network: profiles, posts, feeds, notifications, search.
- Food delivery app: restaurants, menus, orders, delivery tracking, payments.
- Analytics product: event ingestion, aggregation, reporting, dashboards.

In a compute-intensive system, you mostly ask: "How do I compute this faster?"

In a data-intensive system, you ask:

- Where should this data live?
- How should it be indexed?
- How fresh does it need to be?
- What happens if two writes happen at the same time?
- Can users tolerate stale reads?
- What happens if a queue, cache, or database is down?
- How do we rebuild derived data if something goes wrong?

## 2. The Building Blocks of Data Systems

Modern applications use several specialized tools. Each solves one kind of data problem.

### Database

Purpose:
- Store durable source-of-truth data.

Used for:
- Users
- Portfolios
- Orders
- Transactions
- Holdings

MarketPulse example:
- PostgreSQL stores users, portfolios, orders, trades, and balances.

Key question:
- What data must never be lost?

### Cache

Purpose:
- Store frequently accessed or expensive-to-compute data for faster reads.

Used for:
- Popular instruments
- Session lookups
- Portfolio summary snapshots
- Frequently requested market data

MarketPulse example:
- Redis caches latest instrument prices and user session metadata.

Key question:
- What can be temporarily stale but must be fast?

### Search Index

Purpose:
- Support efficient search and filtering.

Used for:
- Searching instruments by name or symbol
- Filtering orders
- Searching users in admin console

MarketPulse example:
- A search index helps users quickly find "RELIANCE", "TCS", or "Bitcoin".

Key question:
- What queries are too expensive or awkward for the primary database?

### Message Queue

Purpose:
- Decouple work that does not need to happen immediately in the request-response path.

Used for:
- Sending notifications
- Processing order events
- Updating derived portfolio views
- Recording audit events

MarketPulse example:
- After an order is placed, an event is pushed to a queue for validation, execution simulation, notification, and audit.

Key question:
- What work can happen asynchronously?

### Stream Processing

Purpose:
- Process continuous event flows.

Used for:
- Realtime prices
- Realtime portfolio updates
- Order lifecycle events
- Risk monitoring

MarketPulse example:
- Price updates stream through the system and update dashboards over WebSocket.

Key question:
- What data is continuously changing and must be reacted to?

### Batch Processing

Purpose:
- Process large accumulated datasets periodically.

Used for:
- Daily portfolio statements
- P&L reports
- Compliance reports
- Historical analytics

MarketPulse example:
- A nightly batch job computes daily portfolio summaries for every user.

Key question:
- What can be computed later in bulk?

## 3. Why These Are One Data System

It is tempting to think:

```txt
API = application
Database = storage
Cache = performance
Queue = background jobs
```

But in real systems, they are not independent. They form one composed data system.

Example flow in MarketPulse:

1. User places a buy order through the web app.
2. API validates authentication and request payload.
3. Database transaction reserves cash and creates an order.
4. Queue receives an `OrderCreated` event.
5. Worker simulates execution.
6. Database updates holdings and transaction history.
7. Cache updates portfolio summary.
8. WebSocket gateway pushes the update to the browser.
9. Batch job later includes the trade in daily statements.

If any piece behaves incorrectly, the user experiences a product failure.

That is why system design is not "choose a database and draw boxes." It is deciding how data moves, where truth lives, what can fail, and what guarantees the product needs.

## 4. Reliability

Reliability means the system continues to work correctly even when things go wrong.

Important distinction:

- Fault: one component misbehaves.
- Failure: the overall system stops giving the user the expected service.

Good system design prevents faults from becoming failures.

Examples:

- Database replica goes down, but primary still accepts writes.
- Notification service is down, but order placement still succeeds.
- Cache is unavailable, but API falls back to database.
- User refreshes during order placement, but duplicate order is prevented.

MarketPulse reliability questions:

- If price feed fails, can users still view portfolio?
- If notification service fails, should order execution fail?
- If the database is slow, should we reject new orders or queue them?
- If the user clicks Buy twice, do we create one order or two?

Reliability is not only uptime. It also includes correctness, security, and graceful degradation.

## 5. Scalability

Scalability means the system has reasonable ways to handle growth.

Growth can happen in different dimensions:

- More users
- More requests per second
- More stored data
- More market price events
- More orders
- More admin analytics queries
- More regions or geographies

A scalable design starts by describing load clearly.

Bad:

```txt
The app should scale.
```

Better:

```txt
The system should support 50,000 daily active users, 2,000 portfolio reads per second during market open, and 10,000 price updates per second.
```

MarketPulse load parameters:

- Active users per day
- Concurrent users during market open
- Instruments tracked
- Price updates per second
- Orders placed per second
- Portfolio reads per second
- Admin dashboard queries per minute

Scalability is not always adding more servers. It may involve:

- Better indexes
- Caching
- Partitioning
- Async processing
- Read replicas
- Backpressure
- Rate limiting
- Data model changes

## 6. Maintainability

Maintainability means engineers can keep the system running and evolving over time.

It has three practical parts:

### Operability

Can humans understand and operate the system?

Examples:
- Logs are meaningful.
- Metrics show request latency and error rates.
- Alerts point to real problems.
- Admin tools expose system state.

### Simplicity

Is the system understandable?

Examples:
- Business logic is not scattered everywhere.
- Auth logic is centralized.
- Data ownership is clear.
- APIs are predictable.

### Evolvability

Can the system change without breaking everything?

Examples:
- You can add crypto instruments without rewriting portfolios.
- You can replace in-memory auth with PostgreSQL-backed auth.
- You can add WebSocket updates without changing order APIs.

MarketPulse maintainability questions:

- Where should order validation live?
- Where should portfolio calculations live?
- How do we test auth and authorization rules?
- Can we add admin views without leaking user data?

## 7. Core Mental Model

System design is a triangle:

```txt
Product behavior
      |
      v
Data movement + data storage
      |
      v
Failure modes + tradeoffs
```

For every feature, ask:

1. What data is created?
2. Where is the source of truth?
3. Who reads it?
4. Who updates it?
5. How fresh must it be?
6. What can fail?
7. What happens during failure?
8. How will we observe it?
9. How will we evolve it later?

## 8. MarketPulse High-Level Architecture

First version:

```txt
Browser / React App
        |
        | HTTPS REST
        v
Node.js API Service
        |
        | reads/writes
        v
Primary Database

Node.js API Service
        |
        | publish events
        v
Message Queue
        |
        v
Workers
        |
        v
Database / Cache / Notifications

Market Data Simulator
        |
        | price events
        v
Stream / Queue
        |
        v
WebSocket Gateway
        |
        v
Browser / React App

Batch Jobs
        |
        v
Daily Reports / Analytics Tables
```

Cleaner component view:

```txt
React Web App
  - dashboard
  - portfolio
  - admin console
  - realtime updates

API Service
  - authentication
  - authorization
  - portfolio APIs
  - order APIs
  - admin APIs

Database
  - users
  - portfolios
  - holdings
  - orders
  - trades

Cache
  - sessions
  - hot market data
  - portfolio summaries

Queue / Stream
  - order events
  - price events
  - notification events

Workers
  - order execution simulation
  - portfolio recalculation
  - notifications

WebSocket Gateway
  - live prices
  - order status updates
  - portfolio value updates

Batch Jobs
  - daily statements
  - historical analytics
  - reconciliation
```

## 9. Day 1 Exercise

Draw MarketPulse's first high-level architecture.

Your diagram must include:

- Web app
- API service
- Database
- Cache
- Message queue or stream
- Worker
- WebSocket gateway
- Batch job
- Admin console

Then answer:

1. What is the source of truth for users?
2. What is the source of truth for orders?
3. What data can be cached?
4. What work should be async?
5. What should update in realtime?
6. What can be computed by batch jobs?
7. What failures can happen?
8. What should the user see when each failure happens?

## 10. Interview-Style Explanation

Use this as your spoken summary:

> A data-intensive application is a system where the main challenge is managing data volume, data complexity, data correctness, and data change over time. Such systems are usually composed from databases, caches, queues, indexes, streams, and batch jobs. These components together form one larger data system because product behavior depends on how data moves between them. Good system design is about making tradeoffs around reliability, scalability, and maintainability while handling failures gracefully and keeping the system evolvable.

## 11. Recall Questions

1. What is the difference between compute-intensive and data-intensive applications?
2. Why is a cache not just a performance detail, but part of the data system?
3. What is the difference between a fault and a failure?
4. Why should scalability be described with concrete load numbers?
5. What does maintainability mean beyond clean code?
6. In MarketPulse, which data should be durable?
7. Which MarketPulse workflows can be asynchronous?
8. Which MarketPulse workflows require realtime updates?
9. What can go wrong if cache invalidation is incorrect?
10. Why is system design mostly about tradeoffs?

## 12. Day 1 Checklist

- [ ] I can explain data-intensive applications.
- [ ] I can name the main building blocks of a data system.
- [ ] I can explain reliability, scalability, and maintainability.
- [ ] I can draw the first MarketPulse architecture.
- [ ] I can describe at least five failure scenarios.
- [ ] I can explain why system design is about tradeoffs.
