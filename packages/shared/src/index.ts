export type InstrumentType = "equity" | "crypto" | "index";

export type Instrument = {
  id: string;
  symbol: string;
  name: string;
  type: InstrumentType;
  currency: "INR" | "USD";
  lastPrice: number;
  changePercent: number;
};

export type ApiResponse<T> = {
  data: T;
  requestId: string;
};

export type UserRole = "user" | "admin";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type AuthSession = {
  token: string;
  user: AuthUser;
};

export type Holding = {
  instrumentId: string;
  symbol: string;
  quantity: number;
  averageBuyPrice: number;
  lastPrice: number;
};

export type Portfolio = {
  id: string;
  userId: string;
  name: string;
  cashBalance: number;
  riskProfile: "conservative" | "balanced" | "aggressive";
  holdings: Holding[];
};

export type SimulatedOrder = {
  id: string;
  instrumentId: string;
  symbol: string;
  side: "buy" | "sell";
  quantity: number;
  price: number;
  total: number;
  currency: "INR";
  status: "filled";
  realizedPnl: number | null;
  createdAt: string;
};

export type UserSummary = AuthUser & {
  portfolioValue: number;
  cashBalance: number;
  holdingsCount: number;
};

export type UserDetail = {
  user: AuthUser;
  portfolio: Portfolio;
};
