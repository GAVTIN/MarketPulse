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
  input: Partial<Pick<Portfolio, "name" | "cashBalance" | "riskProfile">>
) {
  const portfolio = getPortfolioForUser(userId);

  if (input.name !== undefined) {
    const name = input.name.trim();

    if (!name) {
      throw new HttpError(400, "INVALID_PORTFOLIO_NAME", "Portfolio name cannot be empty");
    }

    portfolio.name = name;
  }

  if (input.cashBalance !== undefined) {
    if (!Number.isFinite(input.cashBalance) || input.cashBalance < 0) {
      throw new HttpError(400, "INVALID_CASH_BALANCE", "Cash balance must be a positive number");
    }

    portfolio.cashBalance = input.cashBalance;
  }

  if (input.riskProfile !== undefined) {
    if (!["conservative", "balanced", "aggressive"].includes(input.riskProfile)) {
      throw new HttpError(400, "INVALID_RISK_PROFILE", "Risk profile is invalid");
    }

    portfolio.riskProfile = input.riskProfile;
  }

  return portfolio;
}

export function calculatePortfolioValue(portfolio: Portfolio) {
  return portfolio.holdings.reduce((total, holding) => {
    return total + holding.quantity * holding.lastPrice;
  }, portfolio.cashBalance);
}
