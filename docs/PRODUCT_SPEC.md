# MarketPulse Product Spec

## Problem

Trading platforms are data-intensive products that combine secure user flows, realtime information, transactional operations, and clear product UX. MarketPulse uses a simulated market to demonstrate those fullstack engineering concerns without connecting to real brokerage infrastructure.

## Target Users

- Retail investor who wants to track watchlists and simulated holdings
- Admin/operator who wants visibility into users, instruments, and orders
- Engineering reviewer who wants to inspect architecture, code quality, and product tradeoffs

## Core Functional Requirements

- Users can sign up, sign in, and manage a secure session.
- Users can view a market dashboard with instruments and changing prices.
- Users can create and manage watchlists.
- Users can place simulated buy and sell orders.
- The system validates orders before execution.
- Users can view holdings, cash balance, realized P&L, and unrealized P&L.
- Users can view order and transaction history.
- Market prices update in realtime over WebSocket.
- Admin users can inspect platform activity.

## Non-Functional Requirements

- APIs should have stable, versioned contracts.
- Security-sensitive flows should be explicit and tested.
- Domain logic should be separated from transport concerns.
- Backend operations should be observable through structured logs.
- The app should support automated unit and integration tests.
- The system should be containerization-ready.
- Data access patterns should be designed with performance in mind.

## Initial Domain Areas

- Identity and access
- Instruments
- Market data
- Watchlists
- Orders
- Portfolio
- Transactions
- Realtime notifications
- Admin operations

## Current Demo Constraints

- Trades are simulated and fill immediately at the instrument snapshot price; this app does not connect to a broker or execute real financial transactions.
- The paper-trading balance is INR, so USD-denominated instruments are view-only.
- Accounts, portfolios, sessions, and trade history are held in process memory and reset when the service restarts or redeploys.
