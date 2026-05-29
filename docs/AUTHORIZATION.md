# Authentication and Authorization

MarketPulse currently implements authentication and authorization with an in-memory development store. This keeps the learning surface focused on the security flow before introducing a database.

## Implemented Concepts

- Passwords are hashed with Node.js `scrypt`.
- Login returns a server-issued bearer session token.
- Logout revokes the server-side session.
- Protected routes require `Authorization: Bearer <token>`.
- Role-based authorization protects admin APIs.
- Normal users can access only their own portfolio.
- Admin users can list all users and inspect each user's portfolio detail.

## Demo Accounts

```txt
User:  trader@marketpulse.dev / Trader@123
Admin: admin@marketpulse.dev / Admin@123
```

## Protected API Routes

```txt
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET  /api/v1/auth/me

GET  /api/v1/portfolio/me
PUT  /api/v1/portfolio/me

GET  /api/v1/admin/users
GET  /api/v1/admin/users/:userId
```

## Production Upgrade Path

The in-memory store will later be replaced with persistent storage. The route, middleware, and service boundaries are intentionally separated so the security concepts remain stable while persistence evolves.
