import { Router } from "express";
import { createAuthRateLimiter } from "../middlewares/auth-rate-limit.js";
import { requireAuth } from "../middlewares/auth.js";
import { loginUser, logout, registerUser } from "../services/auth.service.js";

export const authRouter = Router();
const loginRateLimit = createAuthRateLimiter(10, 15 * 60 * 1000);
const registrationRateLimit = createAuthRateLimiter(5, 60 * 60 * 1000);

authRouter.post("/register", registrationRateLimit, (req, res, next) => {
  try {
    const session = registerUser(req.body);

    res.status(201).json({
      data: session,
      requestId: res.locals.requestId
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", loginRateLimit, (req, res, next) => {
  try {
    const session = loginUser(req.body);

    res.status(200).json({
      data: session,
      requestId: res.locals.requestId
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/logout", requireAuth, (_req, res) => {
  logout(res.locals.authToken!);

  res.status(200).json({
    data: { success: true },
    requestId: res.locals.requestId
  });
});

authRouter.get("/me", requireAuth, (_req, res) => {
  res.status(200).json({
    data: res.locals.authUser,
    requestId: res.locals.requestId
  });
});
