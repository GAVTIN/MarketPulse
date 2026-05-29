import { randomUUID } from "node:crypto";
import type { AuthSession, AuthUser } from "@marketpulse/shared";
import { HttpError } from "../errors/http-error.js";
import { hashPassword, portfolios, sessions, users, verifyPassword } from "../data/store.js";

export function registerUser(input: { name: string; email: string; password: string }): AuthSession {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (!name || !email || input.password.length < 8) {
    throw new HttpError(400, "INVALID_REGISTRATION", "Name, email, and an 8 character password are required");
  }

  if (users.some((user) => user.email === email)) {
    throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "A user with this email already exists");
  }

  const user = {
    id: `user_${randomUUID()}`,
    name,
    email,
    role: "user" as const,
    passwordHash: hashPassword(input.password)
  };

  users.push(user);
  portfolios.push({
    id: `portfolio_${user.id}`,
    userId: user.id,
    name: `${name}'s Portfolio`,
    cashBalance: 250000,
    riskProfile: "balanced",
    holdings: []
  });

  return createSession(toAuthUser(user));
}

export function loginUser(input: { email: string; password: string }): AuthSession {
  const email = input.email.trim().toLowerCase();
  const user = users.find((candidate) => candidate.email === email);

  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  return createSession(toAuthUser(user));
}

export function logout(token: string) {
  const index = sessions.findIndex((session) => session.token === token);

  if (index >= 0) {
    sessions.splice(index, 1);
  }
}

export function getUserByToken(token: string): AuthUser | undefined {
  const session = sessions.find((candidate) => candidate.token === token);

  if (!session) {
    return undefined;
  }

  const user = users.find((candidate) => candidate.id === session.userId);

  return user ? toAuthUser(user) : undefined;
}

function createSession(user: AuthUser): AuthSession {
  const token = `mp_${randomUUID()}_${randomUUID()}`;

  sessions.push({
    token,
    userId: user.id,
    createdAt: new Date().toISOString()
  });

  return { token, user };
}

function toAuthUser(user: { id: string; name: string; email: string; role: AuthUser["role"] }): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}
