import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { getPortfolioForUser, updatePortfolioForUser } from "../services/portfolio.service.js";

export const portfolioRouter = Router();

portfolioRouter.get("/me", requireAuth, (_req, res, next) => {
  try {
    res.status(200).json({
      data: getPortfolioForUser(res.locals.authUser!.id),
      requestId: res.locals.requestId
    });
  } catch (error) {
    next(error);
  }
});

portfolioRouter.put("/me", requireAuth, (req, res, next) => {
  try {
    res.status(200).json({
      data: updatePortfolioForUser(res.locals.authUser!.id, req.body),
      requestId: res.locals.requestId
    });
  } catch (error) {
    next(error);
  }
});
