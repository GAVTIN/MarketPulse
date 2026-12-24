import { createHash, randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sessions } from "../src/data/store.js";
import { createApp } from "../src/app.js";

describe("authentication API", () => {
  let baseUrl: string;
  let server: Server;

  beforeAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server = createApp().listen(0, () => resolve());
      server.once("error", reject);
    });
    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("The test API server did not bind to a TCP port");
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });

  it("logs in a seeded user and authorizes the session", async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "trader@marketpulse.dev", password: "Trader@123" })
    });

    expect(response.status).toBe(200);
    const loginPayload = await response.json() as {
      data: { token: string; user: { email: string } };
    };
    expect(loginPayload.data.user.email).toBe("trader@marketpulse.dev");
    expect(sessions.some((session) => session.tokenHash === loginPayload.data.token)).toBe(false);

    const meResponse = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { authorization: `Bearer ${loginPayload.data.token}` }
    });

    expect(meResponse.status).toBe(200);
    const mePayload = await meResponse.json() as {
      data: { email: string };
    };
    expect(mePayload.data.email).toBe("trader@marketpulse.dev");

    const tokenHash = createHash("sha256").update(loginPayload.data.token).digest("hex");
    const storedSession = sessions.find((session) => session.tokenHash === tokenHash);

    if (!storedSession) {
      throw new Error("The login session was not retained");
    }

    storedSession.expiresAt = new Date(Date.now() - 1).toISOString();
    const expiredSessionResponse = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { authorization: `Bearer ${loginPayload.data.token}` }
    });

    expect(expiredSessionResponse.status).toBe(401);
    expect(sessions.some((session) => session.tokenHash === tokenHash)).toBe(false);
  });

  it("registers a user who can subsequently log in", async () => {
    const email = `test-${randomUUID()}@example.com`;
    const password = "MarketPulse@123";
    const registerResponse = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Test Trader", email, password })
    });

    expect(registerResponse.status).toBe(201);

    const loginResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    expect(loginResponse.status).toBe(200);
    const loginPayload = await loginResponse.json() as {
      data: { user: { email: string } };
    };
    expect(loginPayload.data.user.email).toBe(email);
  });

  it("rejects malformed registration data and invalid JSON with client errors", async () => {
    const invalidRegistration = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Trader", email: "not-an-email", password: "short" })
    });
    expect(invalidRegistration.status).toBe(400);

    const invalidJson = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{invalid json"
    });
    expect(invalidJson.status).toBe(400);
    const payload = await invalidJson.json() as { error: { code: string } };
    expect(payload.error.code).toBe("INVALID_JSON");
  });

  it("rate-limits repeated login attempts and supplies a retry interval", async () => {
    let response: Response | undefined;

    for (let attempt = 0; attempt < 11; attempt += 1) {
      response = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.27"
        },
        body: JSON.stringify({ email: "unknown@example.com", password: "wrong-password" })
      });

      if (attempt < 10) {
        expect(response.status).toBe(401);
      }
    }

    expect(response?.status).toBe(429);
    expect(response?.headers.get("retry-after")).toBeTruthy();
  });
});
