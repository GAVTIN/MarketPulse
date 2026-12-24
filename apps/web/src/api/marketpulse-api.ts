import type {
  ApiResponse,
  AuthSession,
  AuthUser,
  Instrument,
  Portfolio,
  SimulatedOrder,
  UserDetail,
  UserSummary
} from "@marketpulse/shared";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

type ApiErrorPayload = {
  error?: {
    code: string;
    message: string;
  };
};

export async function fetchInstruments() {
  return request<Instrument[]>("/api/v1/instruments");
}

export async function register(input: { name: string; email: string; password: string }) {
  return request<AuthSession>("/api/v1/auth/register", {
    method: "POST",
    body: input
  });
}

export async function login(input: { email: string; password: string }) {
  return request<AuthSession>("/api/v1/auth/login", {
    method: "POST",
    body: input
  });
}

export async function logout(token: string) {
  return request<{ success: boolean }>("/api/v1/auth/logout", {
    method: "POST",
    token
  });
}

export async function fetchMe(token: string) {
  return request<AuthUser>("/api/v1/auth/me", { token });
}

export async function fetchMyPortfolio(token: string) {
  return request<Portfolio>("/api/v1/portfolio/me", { token });
}

export async function updateMyPortfolio(
  token: string,
  input: Pick<Portfolio, "name" | "riskProfile">
) {
  return request<Portfolio>("/api/v1/portfolio/me", {
    method: "PUT",
    token,
    body: input
  });
}

export async function fetchMyOrders(token: string) {
  return request<SimulatedOrder[]>("/api/v1/portfolio/orders", { token });
}

export async function placeSimulatedOrder(
  token: string,
  input: { instrumentId: string; side: "buy" | "sell"; quantity: number },
  idempotencyKey: string
) {
  return request<SimulatedOrder>("/api/v1/portfolio/orders", {
    method: "POST",
    token,
    body: input,
    headers: { "idempotency-key": idempotencyKey }
  });
}

export async function fetchAdminUsers(token: string) {
  return request<UserSummary[]>("/api/v1/admin/users", { token });
}

export async function fetchAdminUserDetail(token: string, userId: string) {
  return request<UserDetail>(`/api/v1/admin/users/${userId}`, { token });
}

async function request<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT";
    token?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
) {
  const headers = new Headers();
  headers.set("content-type", "application/json");

  if (options.token) {
    headers.set("authorization", `Bearer ${options.token}`);
  }

  for (const [name, value] of Object.entries(options.headers ?? {})) {
    headers.set(name, value);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });

  const payload = (await response.json()) as ApiResponse<T> & ApiErrorPayload;

  if (!response.ok) {
    throw new Error(payload.error?.message ?? `Request failed with ${response.status}`);
  }

  return payload.data;
}
