import { randomUUID } from "node:crypto";
import type { SimulatedOrder } from "@marketpulse/shared";
import { HttpError } from "../errors/http-error.js";
import { listInstruments } from "./instruments.service.js";
import { getPortfolioForUser } from "./portfolio.service.js";
import { orders, type StoredOrder } from "../data/store.js";

type OrderInput = {
  instrumentId: string;
  side: "buy" | "sell";
  quantity: number;
};

const maximumOrderQuantity = 10_000;

export function placeOrderForUser(userId: string, input: unknown, idempotencyKey: string | undefined) {
  const validatedIdempotencyKey = validateIdempotencyKey(idempotencyKey);
  const parsedInput = parseOrderInput(input);
  const requestFingerprint = JSON.stringify(parsedInput);
  const previousOrder = orders.find(
    (order) => order.userId === userId && order.idempotencyKey === validatedIdempotencyKey
  );

  if (previousOrder) {
    if (previousOrder.requestFingerprint !== requestFingerprint) {
      throw new HttpError(409, "IDEMPOTENCY_KEY_REUSED", "This idempotency key was already used for a different order");
    }

    return { order: toPublicOrder(previousOrder), replayed: true };
  }

  const instrument = listInstruments().find((candidate) => candidate.id === parsedInput.instrumentId);

  if (!instrument) {
    throw new HttpError(404, "INSTRUMENT_NOT_FOUND", "Instrument not found");
  }

  if (instrument.currency !== "INR") {
    throw new HttpError(422, "UNSUPPORTED_ORDER_CURRENCY", "Only INR instruments can be traded in this simulation");
  }

  const portfolio = getPortfolioForUser(userId);
  const total = roundMoney(instrument.lastPrice * parsedInput.quantity);
  let realizedPnl: number | null = null;

  if (parsedInput.side === "buy") {
    if (portfolio.cashBalance < total) {
      throw new HttpError(409, "INSUFFICIENT_FUNDS", "Available cash is insufficient for this order");
    }

    const holding = portfolio.holdings.find((candidate) => candidate.instrumentId === instrument.id);

    if (holding) {
      const newQuantity = holding.quantity + parsedInput.quantity;
      holding.averageBuyPrice = roundMoney(
        (holding.averageBuyPrice * holding.quantity + total) / newQuantity
      );
      holding.quantity = newQuantity;
      holding.lastPrice = instrument.lastPrice;
    } else {
      portfolio.holdings.push({
        instrumentId: instrument.id,
        symbol: instrument.symbol,
        quantity: parsedInput.quantity,
        averageBuyPrice: instrument.lastPrice,
        lastPrice: instrument.lastPrice
      });
    }

    portfolio.cashBalance = roundMoney(portfolio.cashBalance - total);
  } else {
    const holdingIndex = portfolio.holdings.findIndex(
      (candidate) => candidate.instrumentId === instrument.id
    );
    const holding = portfolio.holdings[holdingIndex];

    if (!holding || holding.quantity < parsedInput.quantity) {
      throw new HttpError(409, "INSUFFICIENT_HOLDINGS", "There are not enough shares to sell");
    }

    realizedPnl = roundMoney((instrument.lastPrice - holding.averageBuyPrice) * parsedInput.quantity);
    portfolio.cashBalance = roundMoney(portfolio.cashBalance + total);
    holding.quantity -= parsedInput.quantity;

    if (holding.quantity === 0) {
      portfolio.holdings.splice(holdingIndex, 1);
    } else {
      holding.lastPrice = instrument.lastPrice;
    }
  }

  const order: StoredOrder = {
    id: `order_${randomUUID()}`,
    userId,
    idempotencyKey: validatedIdempotencyKey,
    requestFingerprint,
    instrumentId: instrument.id,
    symbol: instrument.symbol,
    side: parsedInput.side,
    quantity: parsedInput.quantity,
    price: instrument.lastPrice,
    total,
    currency: "INR",
    status: "filled",
    realizedPnl,
    createdAt: new Date().toISOString()
  };

  orders.push(order);

  return { order: toPublicOrder(order), replayed: false };
}

export function listOrdersForUser(userId: string, limit = 50): SimulatedOrder[] {
  return orders
    .filter((order) => order.userId === userId)
    .slice(-limit)
    .reverse()
    .map(toPublicOrder);
}

function validateIdempotencyKey(idempotencyKey: string | undefined): string {
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new HttpError(400, "INVALID_IDEMPOTENCY_KEY", "A valid Idempotency-Key header is required");
  }

  return idempotencyKey;
}

function parseOrderInput(input: unknown): OrderInput {
  if (!isRecord(input)) {
    throw new HttpError(400, "INVALID_ORDER", "Order details are invalid");
  }

  const { instrumentId, side, quantity } = input;

  if (
    typeof instrumentId !== "string" ||
    instrumentId.length === 0 ||
    (side !== "buy" && side !== "sell") ||
    typeof quantity !== "number" ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > maximumOrderQuantity
  ) {
    throw new HttpError(
      400,
      "INVALID_ORDER",
      `Provide an instrument, buy or sell side, and a whole-number quantity from 1 to ${maximumOrderQuantity}`
    );
  }

  return { instrumentId, side, quantity };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toPublicOrder(order: StoredOrder): SimulatedOrder {
  const {
    id,
    instrumentId,
    symbol,
    side,
    quantity,
    price,
    total,
    currency,
    status,
    realizedPnl,
    createdAt
  } = order;

  return { id, instrumentId, symbol, side, quantity, price, total, currency, status, realizedPnl, createdAt };
}
