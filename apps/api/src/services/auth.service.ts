import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { AuthSession, AuthUser } from "@marketpulse/shared";
import { HttpError } from "../errors/http-error.js";
import { hashPassword, portfolios, sessions, users, verifyPassword } from "../data/store.js";

const sessionTtlMs = 7 * 24 * 60 * 60 * 1000;
const dummyPasswordHash = hashPassword("marketpulse-invalid-password");

export function registerUser(input: unknown): AuthSession {
  const { name, email, password } = parseRegistrationInput(input);

  if (users.some((user) => user.email === email)) {
    throw new HttpError(409, "EMAIL_ALREADY_EXISTS", "A user with this email already exists");
  }

  const user = {
    id: `user_${randomUUID()}`,
    name,
    email,
    role: "user" as const,
    passwordHash: hashPassword(password)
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

export function loginUser(input: unknown): AuthSession {
  const { email, password } = parseLoginInput(input);
  const user = users.find((candidate) => candidate.email === email);
  const passwordMatches = verifyPassword(password, user?.passwordHash ?? dummyPasswordHash);

  if (!user || !passwordMatches) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  return createSession(toAuthUser(user));
}

export function logout(token: string) {
  const tokenHash = hashSessionToken(token);
  const index = sessions.findIndex((session) => session.tokenHash === tokenHash);

  if (index >= 0) {
    sessions.splice(index, 1);
  }
}

export function getUserByToken(token: string): AuthUser | undefined {
  const tokenHash = hashSessionToken(token);
  const sessionIndex = sessions.findIndex((candidate) => candidate.tokenHash === tokenHash);

  if (sessionIndex < 0) {
    return undefined;
  }

  const session = sessions[sessionIndex];

  if (Date.parse(session.expiresAt) <= Date.now()) {
    sessions.splice(sessionIndex, 1);
    return undefined;
  }

  const user = users.find((candidate) => candidate.id === session.userId);

  return user ? toAuthUser(user) : undefined;
}

function createSession(user: AuthUser): AuthSession {
  const token = randomBytes(32).toString("base64url");
  const createdAt = new Date();

  for (let index = sessions.length - 1; index >= 0; index -= 1) {
    if (Date.parse(sessions[index].expiresAt) <= createdAt.getTime()) {
      sessions.splice(index, 1);
    }
  }

  sessions.push({
    tokenHash: hashSessionToken(token),
    userId: user.id,
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(createdAt.getTime() + sessionTtlMs).toISOString()
  });

  return { token, user };
}

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function parseRegistrationInput(input: unknown) {
  if (!isRecord(input)) {
    throw new HttpError(400, "INVALID_REGISTRATION", "Registration details are invalid");
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (
    name.length === 0 ||
    name.length > 80 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    password.length > 128
  ) {
    throw new HttpError(
      400,
      "INVALID_REGISTRATION",
      "Provide a name (up to 80 characters), valid email, and password between 8 and 128 characters"
    );
  }

  return { name, email, password };
}

function parseLoginInput(input: unknown) {
  if (!isRecord(input)) {
    throw new HttpError(400, "INVALID_LOGIN_REQUEST", "Email and password are required");
  }

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (email.length === 0 || email.length > 254 || password.length === 0 || password.length > 128) {
    throw new HttpError(400, "INVALID_LOGIN_REQUEST", "Email and password are required");
  }

  return { email, password };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toAuthUser(user: { id: string; name: string; email: string; role: AuthUser["role"] }): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}
