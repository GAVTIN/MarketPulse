import type { NextFunction, Request, Response } from "express";
import type { AuthUser, UserRole } from "@marketpulse/shared";
import { HttpError } from "../errors/http-error.js";
import { getUserByToken } from "../services/auth.service.js";

declare global {
  namespace Express {
    interface Locals {
      authUser?: AuthUser;
      authToken?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = getBearerToken(req);

  if (!token) {
    return next(new HttpError(401, "AUTH_REQUIRED", "Authentication is required"));
  }

  const user = getUserByToken(token);

  if (!user) {
    return next(new HttpError(401, "INVALID_SESSION", "Session is invalid or expired"));
  }

  res.locals.authUser = user;
  res.locals.authToken = token;

  next();
}

export function requireRole(role: UserRole) {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (res.locals.authUser?.role !== role) {
      return next(new HttpError(403, "FORBIDDEN", "You are not allowed to access this resource"));
    }

    next();
  };
}

function getBearerToken(req: Request) {
  const authorization = req.header("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return undefined;
  }

  return authorization.slice("Bearer ".length);
}
