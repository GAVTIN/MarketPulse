import type { Portfolio } from "@marketpulse/shared";
import { HttpError } from "../errors/http-error.js";
import { portfolios } from "../data/store.js";

export function getPortfolioForUser(userId: string) {
  const portfolio = portfolios.find((candidate) => candidate.userId === userId);

  if (!portfolio) {
    throw new HttpError(404, "PORTFOLIO_NOT_FOUND", "Portfolio not found");
  }

  return portfolio;
}

export function updatePortfolioForUser(
  userId: string,
  input: unknown
) {
  const portfolio = getPortfolioForUser(userId);

  if (!isRecord(input)) {
    throw new HttpError(400, "INVALID_PORTFOLIO_UPDATE", "Portfolio update details are invalid");
  }

  if ("cashBalance" in input) {
    throw new HttpError(400, "CASH_BALANCE_READ_ONLY", "Cash balance can only change through simulated trades");
  }

  if (input.name !== undefined) {
    if (typeof input.name !== "string") {
      throw new HttpError(400, "INVALID_PORTFOLIO_NAME", "Portfolio name must be text");
    }

    const name = input.name.trim();

    if (!name || name.length > 80) {
      throw new HttpError(400, "INVALID_PORTFOLIO_NAME", "Portfolio name must contain 1 to 80 characters");
    }

    portfolio.name = name;
  }

  if (input.riskProfile !== undefined) {
    if (!isRiskProfile(input.riskProfile)) {
      throw new HttpError(400, "INVALID_RISK_PROFILE", "Risk profile is invalid");
    }

    portfolio.riskProfile = input.riskProfile;
  }

  return portfolio;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRiskProfile(value: unknown): value is Portfolio["riskProfile"] {
  return value === "conservative" || value === "balanced" || value === "aggressive";
}

export function calculatePortfolioValue(portfolio: Portfolio) {
  return portfolio.holdings.reduce((total, holding) => {
    return total + holding.quantity * holding.lastPrice;
  }, portfolio.cashBalance);
}
