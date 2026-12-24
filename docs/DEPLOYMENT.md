# Deployment

MarketPulse is configured for a single-service Render deployment.

## Recommended Free Host

Use Render's free web service for the public demo. The API serves the built React app in production, so the deployed app has one public URL:

```txt
https://marketpulse-trading-platform.onrender.com
```

The exact URL may vary if Render asks you to choose a different service name.
Because the API serves the frontend from the same origin, no `VITE_API_BASE_URL`
setting is needed for this deployment. Set that variable only when hosting the
frontend and API on separate origins.

## Deploy Steps

1. Push this repository to GitHub.
2. Open the Render dashboard.
3. Create a new Blueprint from the GitHub repository.
4. Render will detect `render.yaml`.
5. Use the free instance type.
6. Deploy.

Render will run:

```txt
npm ci --include=dev && npm run build
```

Then start the app with:

```txt
npm run start -w @marketpulse/api
```

## Free-Tier Notes

Render free web services spin down after inactivity and spin back up when a new request arrives. First load after idle can be slow. The current app also uses an in-memory development store, so users and sessions reset whenever the service restarts or redeploys. User registration and sessions are therefore not durable across restarts; persistent database storage is a required next step for production use.

## Demo Accounts

```txt
User:  trader@marketpulse.dev / Trader@123
Admin: admin@marketpulse.dev / Admin@123
```
