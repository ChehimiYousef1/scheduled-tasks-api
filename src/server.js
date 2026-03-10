// ═══════════════════════════════════════════════════════════════════
//  ENVIRONMENT
// ═══════════════════════════════════════════════════════════════════
require("dotenv").config();

// ═══════════════════════════════════════════════════════════════════
//  CORE
// ═══════════════════════════════════════════════════════════════════
const http = require("http");
const express = require("express");
const morgan = require("morgan");
const helmet = require("helmet");
const cors = require("cors");

// ═══════════════════════════════════════════════════════════════════
//  SWAGGER
// ═══════════════════════════════════════════════════════════════════
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");

// ═══════════════════════════════════════════════════════════════════
//  INTERNAL — Config / Utils
// ═══════════════════════════════════════════════════════════════════
const connectDB = require("./config/db");
const swaggerOptions = require("./config/swagger");
const logger = require("./utils/logger");

// ═══════════════════════════════════════════════════════════════════
//  INTERNAL — Features
// ═══════════════════════════════════════════════════════════════════
const runMigrations = require("./migration/run_migration");
const startScheduler = require("./scheduler");

// ═══════════════════════════════════════════════════════════════════
//  ROUTES
// ═══════════════════════════════════════════════════════════════════
const jobRoutes = require("./routes/jobs.routes");

// ═══════════════════════════════════════════════════════════════════
//  ERROR HANDLERS
// ═══════════════════════════════════════════════════════════════════
const notFoundHandler = require("./middleware/404_error_handler");
const badRequestHandler = require("./middleware/400_bad_request_handler");
const errorHandler = require("./middleware/500_server_error_handler");

// ═══════════════════════════════════════════════════════════════════
//  VALIDATE ENV
// ═══════════════════════════════════════════════════════════════════
const REQUIRED_ENV = ["MONGO_URI", "PORT"];
const validateEnv = () => {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
  if (missing.length) {
    logger.error(`❌ Missing required environment variables: ${missing.join(", ")}`);
    process.exit(1);
  }
};

// ═══════════════════════════════════════════════════════════════════
//  APP FACTORY
// ═══════════════════════════════════════════════════════════════════
const createApp = () => {
  const app = express();

  // ── Security
  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));

  // ── Parsing
  app.use(express.json({ limit: "10kb" }));
  app.use(express.urlencoded({ extended: true, limit: "10kb" }));

  // ── Logging
  app.use(
    morgan("combined", {
      stream: { write: (msg) => logger.http(msg.trim()) },
      skip: (req) => req.url === "/health",
    })
  );

  // ── Swagger
  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "Scheduled Tasks API Docs",
    explorer: true,
  }));

  // Expose raw OpenAPI JSON
  app.get("/swagger.json", (_req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.send(swaggerSpec);
  });

  // ── Home (optional)
  app.get("/", (_req, res) => {
    res.json({
      name: "Scheduled Tasks API",
      author: "Youssef El Chehimi",
      docs: "/api-docs",
      health: "/health",
    });
  });

  // ── Health Check
  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "UP",
      uptime: `${Math.floor(process.uptime())}s`,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
    });
  });

  // ── API Routes
  app.use("/api/jobs", jobRoutes);

  // ── Error Handlers (order matters)
  app.use(notFoundHandler);
  app.use(badRequestHandler);
  app.use(errorHandler);

  return app;
};

// ═══════════════════════════════════════════════════════════════════
//  GRACEFUL SHUTDOWN
// ═══════════════════════════════════════════════════════════════════
const gracefulShutdown = (server, signal) => {
  logger.warn(`⚠️  ${signal} received — shutting down gracefully...`);

  server.close(async () => {
    try {
      const mongoose = require("mongoose");
      await mongoose.connection.close();
      logger.info("✅ MongoDB connection closed.");
      logger.info("👋 Process exiting cleanly.");
      process.exit(0);
    } catch (err) {
      logger.error(`Shutdown error: ${err.message}`);
      process.exit(1);
    }
  });

  // Force exit after 10s if still hanging
  setTimeout(() => {
    logger.error("⛔ Forced shutdown after timeout.");
    process.exit(1);
  }, 10_000);
};

// ═══════════════════════════════════════════════════════════════════
//  UNHANDLED ERRORS
// ═══════════════════════════════════════════════════════════════════
process.on("unhandledRejection", (reason) => {
  logger.error(`🔴 Unhandled Rejection: ${reason}`);
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  logger.error(`💥 Uncaught Exception: ${err.message}`);
  process.exit(1);
});

// ═══════════════════════════════════════════════════════════════════
//  BOOTSTRAP
// ═══════════════════════════════════════════════════════════════════
const startServer = async () => {
  validateEnv();

  const app = createApp();
  const server = http.createServer(app);

  const PORT = parseInt(process.env.PORT, 10) || 3000;
  const ENV = process.env.NODE_ENV || "development";

  try {
    // 1. Connect to database
    await connectDB();

    // 2. Run migrations / seed data
    await runMigrations();

    // 3. Start cron scheduler
    startScheduler();

    // 4. Start HTTP server
    server.listen(PORT, () => {
      logger.info("═══════════════════════════════════════");
      logger.info(`🚀  Server     → http://localhost:${PORT}`);
      logger.info(`📖  Swagger    → http://localhost:${PORT}/api-docs`);
      logger.info(`❤️   Health     → http://localhost:${PORT}/health`);
      logger.info(`🌍  Env        → ${ENV}`);
      logger.info("═══════════════════════════════════════");
    });

    // 5. Register shutdown hooks
    process.on("SIGTERM", () => gracefulShutdown(server, "SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown(server, "SIGINT"));

  } catch (err) {
    logger.error(`❌ Startup failed: ${err.message}`);
    process.exit(1);
  }
};

startServer();