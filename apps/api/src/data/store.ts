import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import type { AuthUser, Holding, Portfolio, SimulatedOrder, UserRole } from "@marketpulse/shared";

export type StoredUser = AuthUser & {
  passwordHash: string;
};

export type SessionRecord = {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
};

export type StoredOrder = SimulatedOrder & {
  userId: string;
  idempotencyKey: string;
  requestFingerprint: string;
};

export const users: StoredUser[] = [];
export const portfolios: Portfolio[] = [];
export const sessions: SessionRecord[] = [];
export const orders: StoredOrder[] = [];

const seedHoldings: Holding[] = [
  {
    instrumentId: "inst_reliance",
    symbol: "RELIANCE",
    quantity: 12,
    averageBuyPrice: 2710,
    lastPrice: 2865.4
  },
  {
    instrumentId: "inst_tcs",
    symbol: "TCS",
    quantity: 8,
    averageBuyPrice: 3810,
    lastPrice: 3924.1
  }
];

seedUser({
  id: "user_admin",
  name: "Asha Admin",
  email: "admin@marketpulse.dev",
  password: "Admin@123",
  role: "admin",
  portfolioName: "Admin Operations Portfolio",
  cashBalance: 500000,
  riskProfile: "balanced",
  holdings: seedHoldings
});

seedUser({
  id: "user_trader",
  name: "Tarun Trader",
  email: "trader@marketpulse.dev",
  password: "Trader@123",
  role: "user",
  portfolioName: "Tarun Growth Portfolio",
  cashBalance: 210000,
  riskProfile: "aggressive",
  holdings: seedHoldings
});

function seedUser(input: {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  portfolioName: string;
  cashBalance: number;
  riskProfile: Portfolio["riskProfile"];
  holdings: Holding[];
}) {
  users.push({
    id: input.id,
    name: input.name,
    email: input.email,
    role: input.role,
    passwordHash: hashPassword(input.password)
  });

  portfolios.push({
    id: `portfolio_${input.id}`,
    userId: input.id,
    name: input.portfolioName,
    cashBalance: input.cashBalance,
    riskProfile: input.riskProfile,
    holdings: input.holdings.map((holding) => ({ ...holding }))
  });
}

export function hashPassword(password: string) {
  const salt = randomUUID();
  const hash = scryptSync(password, salt, 64).toString("hex");

  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, passwordHash: string) {
  const [salt, storedHash] = passwordHash.split(":");

  if (!salt || !storedHash) {
    return false;
  }

  const candidateHash = scryptSync(password, salt, 64);
  const storedHashBuffer = Buffer.from(storedHash, "hex");

  if (candidateHash.length !== storedHashBuffer.length) {
    return false;
  }

  return timingSafeEqual(candidateHash, storedHashBuffer);
}
