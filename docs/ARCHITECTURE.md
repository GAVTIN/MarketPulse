# MarketPulse Architecture

## Initial Architecture

MarketPulse starts as a modular fullstack monorepo:

```txt
React Web App
    |
    | HTTP REST + WebSocket
    v
Node.js API Service
    |
    | Domain services
    v
Database and cache layers
```

## Backend Principles

- Keep route handlers thin.
- Put business rules in service modules.
- Use DTOs and validation at system boundaries.
- Return consistent JSON responses.
- Treat authentication, authorization, logging, rate limiting, and error handling as platform concerns.
- Design database writes around transactional correctness.

## Frontend Principles

- Build product workflows, not demo pages.
- Keep server state separate from local UI state.
- Prefer typed API boundaries.
- Make loading, empty, error, and success states first-class.
- Keep layout dense enough for an operational trading dashboard.

## Planned Technical Milestones

1. REST API foundation
2. Domain model and database schema
3. Authentication and authorization
4. Watchlists and instruments
5. Simulated market data engine
6. Order placement and risk checks
7. Portfolio and P&L computation
8. WebSocket price updates
9. Testing and CI
10. Security hardening
11. Performance profiling and caching
12. Dockerized deployment
