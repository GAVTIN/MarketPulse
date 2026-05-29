import type { UserDetail, UserSummary } from "@marketpulse/shared";
import { HttpError } from "../errors/http-error.js";
import { portfolios, users } from "../data/store.js";
import { calculatePortfolioValue, getPortfolioForUser } from "./portfolio.service.js";

export function listUsersForAdmin(): UserSummary[] {
  return users.map((user) => {
    const portfolio = getPortfolioForUser(user.id);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      portfolioValue: calculatePortfolioValue(portfolio),
      cashBalance: portfolio.cashBalance,
      holdingsCount: portfolio.holdings.length
    };
  });
}

export function getUserDetailForAdmin(userId: string): UserDetail {
  const user = users.find((candidate) => candidate.id === userId);

  if (!user) {
    throw new HttpError(404, "USER_NOT_FOUND", "User not found");
  }

  const portfolio = portfolios.find((candidate) => candidate.userId === user.id);

  if (!portfolio) {
    throw new HttpError(404, "PORTFOLIO_NOT_FOUND", "Portfolio not found");
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    },
    portfolio
  };
}
