const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { env } = require("../config/env");

let db = null;

function ensureDir(targetPath) {
  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function loadSql(filePath) {
  return fs.readFileSync(filePath, "utf-8");
}

function initDatabase() {
  ensureDir(env.dbPath);
  db = new DatabaseSync(env.dbPath);
  db.exec("PRAGMA foreign_keys = ON;");

  const initSql = loadSql(env.initSqlPath);
  db.exec(initSql);

  const tableCountStmt = db.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE type='table' AND name='accounts'");
  const tableCount = Number(tableCountStmt.get().count || 0);
  if (!tableCount) {
    throw new Error("数据库初始化失败，缺少 accounts 表");
  }

  const accountCountStmt = db.prepare("SELECT COUNT(*) AS count FROM accounts");
  const accountCount = Number(accountCountStmt.get().count || 0);
  if (accountCount === 0) {
    const demoSql = loadSql(env.demoSqlPath);
    db.exec(demoSql);
  }
}

function getDb() {
  if (!db) throw new Error("数据库尚未初始化");
  return db;
}

function all(sql, params = []) {
  const stmt = getDb().prepare(sql);
  return stmt.all(...params);
}

function get(sql, params = []) {
  const stmt = getDb().prepare(sql);
  return stmt.get(...params);
}

function run(sql, params = []) {
  const stmt = getDb().prepare(sql);
  return stmt.run(...params);
}

module.exports = { initDatabase, getDb, all, get, run };
