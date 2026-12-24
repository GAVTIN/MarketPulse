# Authentication and Authorization

MarketPulse currently implements authentication and authorization with an in-memory development store. This keeps the learning surface focused on the security flow before introducing a database.

## Implemented Concepts

- Passwords are hashed with Node.js `scrypt`.
- Registration validates input and caps password length before hashing.
- Login returns a cryptographically random bearer token; only its SHA-256 hash is retained by the API.
- Sessions expire after seven days and logout revokes the server-side session.
- Login and registration requests are rate-limited per client IP.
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
GET  /api/v1/portfolio/orders
POST /api/v1/portfolio/orders

GET  /api/v1/admin/users
GET  /api/v1/admin/users/:userId
```

## Deployment Caveats

Users, portfolios, orders, sessions, and rate-limit counters are currently kept in process memory. They reset on restart and do not coordinate across multiple API instances. Persistent database storage and a shared rate-limit store are required before scaling beyond one instance.
