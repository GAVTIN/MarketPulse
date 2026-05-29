import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  LineChart,
  LogOut,
  Search,
  ShieldCheck,
  Users,
  WalletCards
} from "lucide-react";
import type { AuthSession, AuthUser, Instrument, Portfolio, UserDetail, UserSummary } from "@marketpulse/shared";
import {
  fetchAdminUserDetail,
  fetchAdminUsers,
  fetchInstruments,
  fetchMe,
  fetchMyPortfolio,
  login,
  logout,
  register,
  updateMyPortfolio
} from "./api/marketpulse-api";

type ActiveView = "market" | "portfolio" | "risk" | "admin";
type DataStatus = "idle" | "loading" | "success" | "error";

const tokenStorageKey = "marketpulse_token";

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>("market");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authStatus, setAuthStatus] = useState<DataStatus>("idle");
  const [authError, setAuthError] = useState("");
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [marketStatus, setMarketStatus] = useState<DataStatus>("loading");

  useEffect(() => {
    let shouldIgnore = false;

    async function restoreSession() {
      const token = localStorage.getItem(tokenStorageKey);

      if (!token) {
        return;
      }

      try {
        const user = await fetchMe(token);

        if (!shouldIgnore) {
          setSession({ token, user });
        }
      } catch {
        localStorage.removeItem(tokenStorageKey);
      }
    }

    void restoreSession();

    return () => {
      shouldIgnore = true;
    };
  }, []);

  useEffect(() => {
    let shouldIgnore = false;

    async function loadInstruments() {
      try {
        setMarketStatus("loading");
        const data = await fetchInstruments();

        if (!shouldIgnore) {
          setInstruments(data);
          setMarketStatus("success");
        }
      } catch {
        if (!shouldIgnore) {
          setMarketStatus("error");
        }
      }
    }

    void loadInstruments();

    return () => {
      shouldIgnore = true;
    };
  }, []);

  const filteredInstruments = useMemo(() => {
    const normalizedSearchTerm = searchTerm.trim().toLowerCase();

    if (!normalizedSearchTerm) {
      return instruments;
    }

    return instruments.filter((instrument) => {
      return (
        instrument.symbol.toLowerCase().includes(normalizedSearchTerm) ||
        instrument.name.toLowerCase().includes(normalizedSearchTerm)
      );
    });
  }, [instruments, searchTerm]);

  async function handleAuthenticated(nextSession: AuthSession) {
    localStorage.setItem(tokenStorageKey, nextSession.token);
    setSession(nextSession);
    setAuthError("");
    setActiveView("portfolio");
  }

  async function handleLogout() {
    if (session) {
      try {
        await logout(session.token);
      } catch {
        // Local logout should still clear the browser session if the server session is already gone.
      }
    }

    localStorage.removeItem(tokenStorageKey);
    setSession(null);
    setActiveView("market");
  }

  const activeViewIsProtected = activeView === "portfolio" || activeView === "risk" || activeView === "admin";
  const activeViewIsForbidden = activeView === "admin" && session?.user.role !== "admin";

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <LineChart size={24} />
          <span>MarketPulse</span>
        </div>

        <nav className="nav-list" aria-label="Primary navigation">
          <NavButton
            active={activeView === "market"}
            icon={<Activity size={18} />}
            label="Market"
            onClick={() => setActiveView("market")}
          />
          <NavButton
            active={activeView === "portfolio"}
            icon={<WalletCards size={18} />}
            label="Portfolio"
            onClick={() => setActiveView("portfolio")}
          />
          <NavButton
            active={activeView === "risk"}
            icon={<ShieldCheck size={18} />}
            label="Risk"
            onClick={() => setActiveView("risk")}
          />
          {session?.user.role === "admin" ? (
            <NavButton
              active={activeView === "admin"}
              icon={<Users size={18} />}
              label="Admin"
              onClick={() => setActiveView("admin")}
            />
          ) : null}
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Trading Simulation</p>
            <h1>{getViewTitle(activeView)}</h1>
          </div>

          <div className="topbar-actions">
            {activeView === "market" ? (
              <label className="search">
                <Search size={18} />
                <input
                  placeholder="Search symbol"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </label>
            ) : null}
            <button className="icon-button" aria-label="Notifications">
              <Bell size={18} />
            </button>
            {session ? (
              <button className="user-button" type="button" onClick={handleLogout}>
                <span>{session.user.name}</span>
                <LogOut size={16} />
              </button>
            ) : null}
          </div>
        </header>

        {!session && activeViewIsProtected ? (
          <AuthView
            authError={authError}
            authStatus={authStatus}
            onLogin={async (input) => {
              setAuthStatus("loading");
              try {
                await handleAuthenticated(await login(input));
                setAuthStatus("success");
              } catch (error) {
                setAuthError(error instanceof Error ? error.message : "Login failed");
                setAuthStatus("error");
              }
            }}
            onRegister={async (input) => {
              setAuthStatus("loading");
              try {
                await handleAuthenticated(await register(input));
                setAuthStatus("success");
              } catch (error) {
                setAuthError(error instanceof Error ? error.message : "Registration failed");
                setAuthStatus("error");
              }
            }}
          />
        ) : null}

        {session && activeViewIsForbidden ? (
          <ProtectedMessage
            title="Admin access required"
            detail="Your account is authenticated, but this section requires the admin role."
          />
        ) : null}

        {activeView === "market" ? (
          <MarketView instruments={filteredInstruments} status={marketStatus} />
        ) : null}

        {session && activeView === "portfolio" ? <PortfolioView token={session.token} /> : null}

        {session && activeView === "risk" ? <RiskView user={session.user} /> : null}

        {session?.user.role === "admin" && activeView === "admin" ? (
          <AdminView token={session.token} />
        ) : null}
      </section>
    </main>
  );
}

function AuthView({
  authError,
  authStatus,
  onLogin,
  onRegister
}: {
  authError: string;
  authStatus: DataStatus;
  onLogin: (input: { email: string; password: string }) => Promise<void>;
  onRegister: (input: { name: string; email: string; password: string }) => Promise<void>;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("Priya Investor");
  const [email, setEmail] = useState("trader@marketpulse.dev");
  const [password, setPassword] = useState("Trader@123");

  return (
    <section className="auth-layout">
      <div className="auth-copy">
        <h2>Protected Trading Workspace</h2>
        <p>
          Portfolio, risk, and admin APIs require a bearer session. Admin routes also require the
          admin role on the server.
        </p>
        <div className="demo-credentials">
          <span>User: trader@marketpulse.dev / Trader@123</span>
          <span>Admin: admin@marketpulse.dev / Admin@123</span>
        </div>
      </div>

      <form
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (mode === "login") {
            void onLogin({ email, password });
          } else {
            void onRegister({ name, email, password });
          }
        }}
      >
        <div className="segmented-control">
          <button className={mode === "login" ? "selected" : ""} type="button" onClick={() => setMode("login")}>
            Login
          </button>
          <button
            className={mode === "register" ? "selected" : ""}
            type="button"
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>

        {mode === "register" ? (
          <label>
            Name
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
        ) : null}

        <label>
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>

        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>

        {authError ? <p className="form-error">{authError}</p> : null}

        <button className="primary-button" type="submit" disabled={authStatus === "loading"}>
          {authStatus === "loading" ? "Please wait" : mode === "login" ? "Login" : "Create Account"}
        </button>
      </form>
    </section>
  );
}

function PortfolioView({ token }: { token: string }) {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [status, setStatus] = useState<DataStatus>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let shouldIgnore = false;

    async function loadPortfolio() {
      try {
        setStatus("loading");
        const data = await fetchMyPortfolio(token);

        if (!shouldIgnore) {
          setPortfolio(data);
          setStatus("success");
        }
      } catch (error) {
        if (!shouldIgnore) {
          setMessage(error instanceof Error ? error.message : "Could not load portfolio");
          setStatus("error");
        }
      }
    }

    void loadPortfolio();

    return () => {
      shouldIgnore = true;
    };
  }, [token]);

  if (status === "loading") {
    return <ProtectedMessage title="Loading portfolio" detail="Fetching your protected portfolio." />;
  }

  if (!portfolio) {
    return <ProtectedMessage title="Portfolio unavailable" detail={message} />;
  }

  const investedValue = portfolio.holdings.reduce((total, holding) => {
    return total + holding.quantity * holding.averageBuyPrice;
  }, 0);
  const currentHoldingsValue = portfolio.holdings.reduce((total, holding) => {
    return total + holding.quantity * holding.lastPrice;
  }, 0);
  const pnl = currentHoldingsValue - investedValue;

  async function savePortfolio() {
    if (!portfolio) {
      return;
    }

    try {
      const updated = await updateMyPortfolio(token, {
        name: portfolio.name,
        cashBalance: portfolio.cashBalance,
        riskProfile: portfolio.riskProfile
      });
      setPortfolio(updated);
      setMessage("Portfolio saved");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save portfolio");
    }
  }

  return (
    <>
      <section className="metrics-grid" aria-label="Portfolio summary">
        <Metric label="Current Value" value={formatCurrency(portfolio.cashBalance + currentHoldingsValue)} delta="Protected" />
        <Metric label="Invested Value" value={formatCurrency(investedValue)} delta={`${portfolio.holdings.length} positions`} />
        <Metric label="Unrealized P&L" value={formatCurrency(pnl)} delta={pnl >= 0 ? "Positive" : "Negative"} />
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>{portfolio.name}</h2>
            <p>Only the logged-in owner can read or update this portfolio.</p>
          </div>
        </div>

        <div className="portfolio-editor">
          <label>
            Portfolio Name
            <input
              value={portfolio.name}
              onChange={(event) => setPortfolio({ ...portfolio, name: event.target.value })}
            />
          </label>
          <label>
            Cash Balance
            <input
              type="number"
              value={portfolio.cashBalance}
              onChange={(event) => setPortfolio({ ...portfolio, cashBalance: Number(event.target.value) })}
            />
          </label>
          <label>
            Risk Profile
            <select
              value={portfolio.riskProfile}
              onChange={(event) =>
                setPortfolio({
                  ...portfolio,
                  riskProfile: event.target.value as Portfolio["riskProfile"]
                })
              }
            >
              <option value="conservative">Conservative</option>
              <option value="balanced">Balanced</option>
              <option value="aggressive">Aggressive</option>
            </select>
          </label>
          <button className="primary-button" type="button" onClick={savePortfolio}>
            Save Portfolio
          </button>
          {message ? <span className="form-note">{message}</span> : null}
        </div>

        <HoldingsTable portfolio={portfolio} />
      </section>
    </>
  );
}

function RiskView({ user }: { user: AuthUser }) {
  return (
    <>
      <section className="metrics-grid" aria-label="Risk summary">
        <Metric label="Authenticated As" value={user.role.toUpperCase()} delta={user.email} />
        <Metric label="Exposure" value="84%" delta="Moderate" />
        <Metric label="Blocked Orders" value="0" delta="Today" />
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Risk Rules</h2>
            <p>This protected screen models checks that will run before order execution.</p>
          </div>
        </div>

        <div className="summary-grid">
          <SummaryItem label="Max Position Size" value="35%" detail="Prevents concentration risk" />
          <SummaryItem label="Cash Check" value="Enabled" detail="Buy orders require available funds" />
          <SummaryItem label="Sell Check" value="Enabled" detail="Sell orders require existing holdings" />
        </div>
      </section>
    </>
  );
}

function AdminView({ token }: { token: string }) {
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [status, setStatus] = useState<DataStatus>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let shouldIgnore = false;

    async function loadUsers() {
      try {
        setStatus("loading");
        const data = await fetchAdminUsers(token);

        if (!shouldIgnore) {
          setUsers(data);
          setSelectedUserId(data[0]?.id ?? "");
          setStatus("success");
        }
      } catch (error) {
        if (!shouldIgnore) {
          setMessage(error instanceof Error ? error.message : "Could not load users");
          setStatus("error");
        }
      }
    }

    void loadUsers();

    return () => {
      shouldIgnore = true;
    };
  }, [token]);

  useEffect(() => {
    if (!selectedUserId) {
      setSelectedUser(null);
      return;
    }

    let shouldIgnore = false;

    async function loadUserDetail() {
      try {
        const data = await fetchAdminUserDetail(token, selectedUserId);

        if (!shouldIgnore) {
          setSelectedUser(data);
        }
      } catch (error) {
        if (!shouldIgnore) {
          setMessage(error instanceof Error ? error.message : "Could not load user detail");
        }
      }
    }

    void loadUserDetail();

    return () => {
      shouldIgnore = true;
    };
  }, [selectedUserId, token]);

  if (status === "loading") {
    return <ProtectedMessage title="Loading admin console" detail="Fetching all users through an admin-only API." />;
  }

  if (status === "error") {
    return <ProtectedMessage title="Admin console unavailable" detail={message} />;
  }

  return (
    <section className="admin-grid">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>All Users</h2>
            <p>Visible only to authenticated admins.</p>
          </div>
        </div>
        <div className="admin-user-list">
          {users.map((user) => (
            <button
              className={selectedUserId === user.id ? "admin-user selected" : "admin-user"}
              key={user.id}
              type="button"
              onClick={() => setSelectedUserId(user.id)}
            >
              <strong>{user.name}</strong>
              <span>{user.email}</span>
              <small>
                {user.role} · {formatCurrency(user.portfolioValue)}
              </small>
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>User Detail</h2>
            <p>Portfolio detail for the selected user.</p>
          </div>
        </div>
        {selectedUser ? (
          <>
            <div className="summary-grid">
              <SummaryItem label="Name" value={selectedUser.user.name} detail={selectedUser.user.email} />
              <SummaryItem label="Role" value={selectedUser.user.role} detail="Authorization source" />
              <SummaryItem
                label="Cash"
                value={formatCurrency(selectedUser.portfolio.cashBalance)}
                detail={selectedUser.portfolio.riskProfile}
              />
            </div>
            <HoldingsTable portfolio={selectedUser.portfolio} />
          </>
        ) : (
          <PanelState title="No user selected" detail="Select a user to inspect details." />
        )}
      </div>
    </section>
  );
}

function NavButton({
  active,
  icon,
  label,
  onClick
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button className={active ? "nav-item active" : "nav-item"} type="button" onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}

function MarketView({ instruments, status }: { instruments: Instrument[]; status: DataStatus }) {
  return (
    <>
      <section className="metrics-grid" aria-label="Portfolio summary">
        <Metric label="Portfolio Value" value="INR 12,48,220" delta="+2.4%" />
        <Metric label="Available Cash" value="INR 2,10,000" delta="Ready" />
        <Metric label="Open Orders" value="8" delta="3 pending" />
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Live Instruments</h2>
            <p>Loaded from the MarketPulse API. Realtime WebSocket updates will come next.</p>
          </div>
        </div>

        <InstrumentTable instruments={instruments} status={status} />
      </section>
    </>
  );
}

function Metric({ label, value, delta }: { label: string; value: string; delta: string }) {
  return (
    <article className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{delta}</small>
    </article>
  );
}

function SummaryItem({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="summary-item">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function HoldingsTable({ portfolio }: { portfolio: Portfolio }) {
  if (portfolio.holdings.length === 0) {
    return <PanelState title="No holdings yet" detail="Order placement will add positions in a later module." />;
  }

  return (
    <div className="instrument-table">
      <div className="table-row table-head holdings-row">
        <span>Symbol</span>
        <span>Quantity</span>
        <span>Average Price</span>
        <span>Last Price</span>
        <span>Value</span>
      </div>
      {portfolio.holdings.map((holding) => (
        <div className="table-row holdings-row" key={holding.instrumentId}>
          <strong>{holding.symbol}</strong>
          <span>{holding.quantity}</span>
          <span>{formatCurrency(holding.averageBuyPrice)}</span>
          <span>{formatCurrency(holding.lastPrice)}</span>
          <span>{formatCurrency(holding.quantity * holding.lastPrice)}</span>
        </div>
      ))}
    </div>
  );
}

function InstrumentTable({
  instruments,
  status
}: {
  instruments: Instrument[];
  status: DataStatus;
}) {
  if (status === "loading") {
    return <PanelState title="Loading market data" detail="Fetching instruments from the API." />;
  }

  if (status === "error") {
    return (
      <PanelState
        title="Market data unavailable"
        detail="Check that the API is running on http://localhost:4000."
      />
    );
  }

  if (instruments.length === 0) {
    return <PanelState title="No instruments found" detail="Try a different symbol or name." />;
  }

  return (
    <div className="instrument-table">
      <div className="table-row table-head">
        <span>Symbol</span>
        <span>Name</span>
        <span>Type</span>
        <span>Last Price</span>
        <span>Change</span>
      </div>

      {instruments.map((instrument) => (
        <div className="table-row" key={instrument.id}>
          <strong>{instrument.symbol}</strong>
          <span>{instrument.name}</span>
          <span>{instrument.type}</span>
          <span>{formatPrice(instrument)}</span>
          <span className={instrument.changePercent >= 0 ? "positive" : "negative"}>
            {instrument.changePercent >= 0 ? "+" : ""}
            {instrument.changePercent.toFixed(2)}%
          </span>
        </div>
      ))}
    </div>
  );
}

function ProtectedMessage({ title, detail }: { title: string; detail: string }) {
  return (
    <section className="panel">
      <PanelState title={title} detail={detail} />
    </section>
  );
}

function PanelState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="panel-state">
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}

function formatPrice(instrument: Instrument) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: instrument.currency,
    maximumFractionDigits: 2
  }).format(instrument.lastPrice);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function getViewTitle(activeView: ActiveView) {
  const titles: Record<ActiveView, string> = {
    market: "Market Overview",
    portfolio: "Portfolio",
    risk: "Risk Controls",
    admin: "Admin Console"
  };

  return titles[activeView];
}
