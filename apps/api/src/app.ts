import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler } from "./middlewares/error-handler.js";
import { requestContext } from "./middlewares/request-context.js";
import { adminRouter } from "./routes/admin.route.js";
import { authRouter } from "./routes/auth.route.js";
import { healthRouter } from "./routes/health.route.js";
import { instrumentsRouter } from "./routes/instruments.route.js";
import { portfolioRouter } from "./routes/portfolio.route.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const webDistPath = join(currentDir, "../../web/dist");

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(requestContext);

  app.use("/health", healthRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/instruments", instrumentsRouter);
  app.use("/api/v1/portfolio", portfolioRouter);
  app.use("/api/v1/admin", adminRouter);

  if (process.env.NODE_ENV === "production") {
    app.use(express.static(webDistPath));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/") || req.path === "/health") {
        return next();
      }

      return res.sendFile(join(webDistPath, "index.html"));
    });
  }

  app.use(errorHandler);

  return app;
}
