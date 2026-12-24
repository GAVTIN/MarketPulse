import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { SimulatedOrder } from "@marketpulse/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("simulated orders API", () => {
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

  it("requires authentication for order placement and order history", async () => {
    const historyResponse = await fetch(`${baseUrl}/api/v1/portfolio/orders`);
    const placeResponse = await fetch(`${baseUrl}/api/v1/portfolio/orders`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": `unauth-${randomUUID()}`
      },
      body: JSON.stringify({ instrumentId: "inst_reliance", side: "buy", quantity: 1 })
    });

    expect(historyResponse.status).toBe(401);
    expect(placeResponse.status).toBe(401);
  });

  it("executes buys and sells and replays idempotent requests without double charging", async () => {
    const token = await createUser();
    const key = `buy-${randomUUID()}`;
    const buyInput = { instrumentId: "inst_reliance", side: "buy", quantity: 2 };
    const buyResponse = await placeOrder(token, buyInput, key);

    expect(buyResponse.status).toBe(201);
    const firstBuy = await buyResponse.json() as { data: SimulatedOrder };
    expect(firstBuy.data.total).toBe(5730.8);
    expect(firstBuy.data.status).toBe("filled");
    expect(firstBuy.data).not.toHaveProperty("userId");

    const replayResponse = await placeOrder(token, buyInput, key);
    expect(replayResponse.status).toBe(200);
    const replay = await replayResponse.json() as { data: SimulatedOrder };
    expect(replay.data.id).toBe(firstBuy.data.id);

    const changedRequest = await placeOrder(
      token,
      { ...buyInput, quantity: 3 },
      key
    );
    expect(changedRequest.status).toBe(409);

    const sellResponse = await placeOrder(
      token,
      { instrumentId: "inst_reliance", side: "sell", quantity: 1 },
      `sell-${randomUUID()}`
    );
    expect(sellResponse.status).toBe(201);

    const portfolioResponse = await fetch(`${baseUrl}/api/v1/portfolio/me`, {
      headers: { authorization: `Bearer ${token}` }
    });
    const portfolio = (await portfolioResponse.json() as {
      data: { cashBalance: number; holdings: Array<{ quantity: number }> };
    }).data;
    expect(portfolio.cashBalance).toBe(247134.6);
    expect(portfolio.holdings[0].quantity).toBe(1);

    const historyResponse = await fetch(`${baseUrl}/api/v1/portfolio/orders`, {
      headers: { authorization: `Bearer ${token}` }
    });
    const history = (await historyResponse.json() as { data: SimulatedOrder[] }).data;
    expect(history).toHaveLength(2);
    expect(history[0].side).toBe("sell");
    expect(history[1].id).toBe(firstBuy.data.id);
  });

  it("rejects orders that violate balance, holdings, currency, and input rules", async () => {
    const token = await createUser();

    const missingKey = await placeOrder(
      token,
      { instrumentId: "inst_reliance", side: "buy", quantity: 1 },
      ""
    );
    expect(missingKey.status).toBe(400);

    const invalidQuantity = await placeOrder(
      token,
      { instrumentId: "inst_reliance", side: "buy", quantity: 1.5 },
      `invalid-${randomUUID()}`
    );
    expect(invalidQuantity.status).toBe(400);

    const insufficientFunds = await placeOrder(
      token,
      { instrumentId: "inst_reliance", side: "buy", quantity: 1000 },
      `funds-${randomUUID()}`
    );
    expect(insufficientFunds.status).toBe(409);

    const insufficientHoldings = await placeOrder(
      token,
      { instrumentId: "inst_reliance", side: "sell", quantity: 1 },
      `holdings-${randomUUID()}`
    );
    expect(insufficientHoldings.status).toBe(409);

    const unsupportedCurrency = await placeOrder(
      token,
      { instrumentId: "inst_btc", side: "buy", quantity: 1 },
      `currency-${randomUUID()}`
    );
    expect(unsupportedCurrency.status).toBe(422);

    const cashBalanceUpdate = await fetch(`${baseUrl}/api/v1/portfolio/me`, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({ cashBalance: 999999999 })
    });
    expect(cashBalanceUpdate.status).toBe(400);

    const portfolioResponse = await fetch(`${baseUrl}/api/v1/portfolio/me`, {
      headers: { authorization: `Bearer ${token}` }
    });
    const portfolio = (await portfolioResponse.json() as {
      data: { cashBalance: number; holdings: unknown[] };
    }).data;
    expect(portfolio.cashBalance).toBe(250000);
    expect(portfolio.holdings).toHaveLength(0);
  });

  it("keeps order histories isolated between users", async () => {
    const ownerToken = await createUser();
    const otherToken = await createUser();
    const response = await placeOrder(
      ownerToken,
      { instrumentId: "inst_tcs", side: "buy", quantity: 1 },
      `owner-${randomUUID()}`
    );
    expect(response.status).toBe(201);

    const historyResponse = await fetch(`${baseUrl}/api/v1/portfolio/orders`, {
      headers: { authorization: `Bearer ${otherToken}` }
    });
    expect((await historyResponse.json() as { data: SimulatedOrder[] }).data).toEqual([]);
  });

  async function createUser() {
    const identifier = randomUUID();
    const hex = identifier.replace(/-/g, "");
    const clientIp = `198.51.${(parseInt(hex.slice(0, 2), 16) % 254) + 1}.${(parseInt(hex.slice(2, 4), 16) % 254) + 1}`;
    const response = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": clientIp
      },
      body: JSON.stringify({
        name: "Order Test",
        email: `orders-${identifier}@example.com`,
        password: "MarketPulse@123"
      })
    });

    if (response.status !== 201) {
      throw new Error(`Could not create test account (${response.status})`);
    }

    return (await response.json() as { data: { token: string } }).data.token;
  }

  async function placeOrder(
    token: string,
    input: { instrumentId: string; side: string; quantity: number },
    idempotencyKey: string
  ) {
    const headers = new Headers({
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    });

    if (idempotencyKey) {
      headers.set("idempotency-key", idempotencyKey);
    }

    return fetch(`${baseUrl}/api/v1/portfolio/orders`, {
      method: "POST",
      headers,
      body: JSON.stringify(input)
    });
  }
});
