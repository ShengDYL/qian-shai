const express = require("express");
const path = require("path");
const fs = require("fs");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const { env } = require("./config/env");
const { initDatabase } = require("./db/database");
const { notFound, errorHandler } = require("./middleware/error");

const healthRoutes = require("./routes/health");
const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const observationsRoutes = require("./routes/observations");
const dashboardRoutes = require("./routes/dashboard");
const alertsRoutes = require("./routes/alerts");
const filesRoutes = require("./routes/files");
const reportsRoutes = require("./routes/reports");
const collectionRoutes = require("./routes/collection");

function ensureDirs() {
  [env.uploadDir, env.reportDir, env.frontendDir, env.assetsDir].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
}

function createCorsOptions() {
  const allowList = String(env.corsOrigin || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (!allowList.length || allowList.includes(origin)) return callback(null, true);
      return callback(new Error("CORS blocked"));
    },
    credentials: true
  };
}

function createApp() {
  initDatabase();
  ensureDirs();

  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(cors(createCorsOptions()));
  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan("dev"));

  app.use("/uploads", express.static(env.uploadDir));
  app.use("/reports", express.static(env.reportDir));
  app.use("/assets", express.static(env.assetsDir));

  app.use("/api/health", healthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/users", usersRoutes);
  app.use("/api/observations", observationsRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/alerts", alertsRoutes);
  app.use("/api/files", filesRoutes);
  app.use("/api/reports", reportsRoutes);
  app.use("/api/collection", collectionRoutes);

  app.use(express.static(env.frontendDir));
  const entryFile = fs.existsSync(path.join(env.frontendDir, "index(2).html")) ? "index(2).html" : "index.html";
  app.get("*", (req, res) => {
    res.sendFile(path.join(env.frontendDir, entryFile));
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };

