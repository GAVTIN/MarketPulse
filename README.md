# MarketPulse

MarketPulse is a production-style fullstack trading simulation platform built to demonstrate scalable backend architecture, realtime systems, secure API design, data-intensive workflows, testing, CI/CD, and modern React product engineering.

## Deployed On ==> https://marketpulse-trading-platform.onrender.com

## Product Vision

MarketPulse simulates the core workflows of a modern trading platform:

- authenticated users
- realtime market price updates
- watchlists
- order placement
- portfolio holdings
- profit and loss tracking
- transaction history
- admin and operational views

The goal is to build this like an industry-grade product system, with deliberate attention to API contracts, domain modeling, security, testability, performance, observability, and deployment readiness.

## Repository Structure

```txt
apps/
  api/        Node.js backend service
  web/        React frontend application
packages/
  shared/     Shared TypeScript domain types
docs/         Product, architecture, and engineering notes
```

## Current Status

This repository is being built incrementally from first principles. Each feature will be implemented with production-style reasoning and documented tradeoffs.

## Demo Access

```txt
User:  trader@marketpulse.dev / Trader@123
Admin: admin@marketpulse.dev / Admin@123
```

See [Authentication and Authorization](docs/AUTHORIZATION.md) for the protected route and role-based access model.

## Deployment

The app is prepared for a free Render deployment using [render.yaml](render.yaml). See [Deployment](docs/DEPLOYMENT.md) for the steps and free-tier caveats.
