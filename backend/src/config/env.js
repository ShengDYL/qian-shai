const path = require("path");
const dotenv = require("dotenv");

const rootEnvPath = path.resolve(__dirname, "../../../.env");
dotenv.config({ path: rootEnvPath });

function readBool(value, fallback = false) {
  if (value === undefined || value === null || value === "") return fallback;
  return String(value).toLowerCase() === "true";
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT || 5000),
  corsOrigin: process.env.CORS_ORIGIN || "http://127.0.0.1:5000",
  jwtSecret: process.env.JWT_SECRET || "please_change_this_secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  dbPath: path.resolve(__dirname, "../../../", process.env.DB_PATH || "./database/demo.db"),
  initSqlPath: path.resolve(__dirname, "../../../", process.env.DB_INIT_SQL || "./database/init.sql"),
  demoSqlPath: path.resolve(__dirname, "../../../", process.env.DB_DEMO_SQL || "./database/demo_data.sql"),
  uploadDir: path.resolve(__dirname, "../../../", process.env.UPLOAD_DIR || "./backend/uploads"),
  reportDir: path.resolve(__dirname, "../../../", process.env.REPORT_DIR || "./backend/reports"),
  frontendDir: path.resolve(__dirname, "../../../", process.env.FRONTEND_DIR || "./frontend"),
  assetsDir: path.resolve(__dirname, "../../../", process.env.ASSETS_DIR || "./assets"),
  allowLan: readBool(process.env.ALLOW_LAN, false)
};

module.exports = { env };
