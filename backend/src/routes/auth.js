const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { get, run } = require("../db/database");
const { env } = require("../config/env");
const { asyncHandler } = require("../utils/asyncHandler");
const { authRequired } = require("../middleware/auth");
const { isDemoEmail } = require("../utils/helpers");

const router = express.Router();

function signToken(row) {
  return jwt.sign(
    {
      id: row.id,
      account: row.account,
      role: row.role,
      name: row.name,
      region: row.region,
      staffName: row.staff_name,
      boundUserId: row.bound_user_id
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { account, password, role } = req.body || {};
    if (!account || !password) {
      return res.status(400).json({ message: "请输入账号/邮箱与密码" });
    }

    const row = get(
      "SELECT * FROM accounts WHERE account = ? OR lower(email) = lower(?) LIMIT 1",
      [account, account]
    );
    if (!row) return res.status(401).json({ message: "账号或密码错误" });

    let ok = false;
    if (String(row.password_hash || "").startsWith("plain:")) {
      ok = String(row.password_hash).slice(6) === password;
    } else {
      ok = await bcrypt.compare(password, row.password_hash);
    }
    if (!ok) return res.status(401).json({ message: "账号或密码错误" });
    if (role && row.role !== role) {
      return res.status(400).json({ message: `角色不匹配，当前账号角色为：${row.role}` });
    }

    const token = signToken(row);
    return res.json({
      token,
      user: {
        id: row.id,
        account: row.account,
        name: row.name,
        email: row.email,
        role: row.role,
        region: row.region,
        staffName: row.staff_name,
        boundUserId: row.bound_user_id
      }
    });
  })
);

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const {
      account,
      name,
      email,
      password,
      role = "org_admin",
      region = "南昌示例区",
      staffName = name || ""
    } = req.body || {};

    if (!account || !name || !password) {
      return res.status(400).json({ message: "请完整填写账号、姓名和密码" });
    }
    if (email && !isDemoEmail(email)) {
      return res.status(400).json({ message: "邮箱格式不正确" });
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password)) {
      return res.status(400).json({ message: "密码至少8位，且包含字母和数字" });
    }

    const exists = get(
      "SELECT id FROM accounts WHERE account = ? OR (? <> '' AND lower(email) = lower(?)) LIMIT 1",
      [account, email || "", email || ""]
    );
    if (exists) return res.status(409).json({ message: "账号或邮箱已存在" });

    const hash = await bcrypt.hash(password, 10);
    const inserted = run(
      "INSERT INTO accounts (account, name, email, password_hash, role, region, staff_name, bound_user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, datetime('now'), datetime('now'))",
      [account, name, email || null, hash, role, region, staffName]
    );
    const created = get("SELECT id, account, name, email, role, region, staff_name, bound_user_id FROM accounts WHERE id = ?", [inserted.lastInsertRowid]);
    return res.status(201).json({ message: "注册成功", user: created });
  })
);

router.get(
  "/me",
  authRequired,
  asyncHandler(async (req, res) => {
    const row = get(
      "SELECT id, account, name, email, role, region, staff_name, bound_user_id FROM accounts WHERE id = ?",
      [req.auth.id]
    );
    if (!row) return res.status(404).json({ message: "账号不存在" });
    return res.json({ user: row });
  })
);

module.exports = router;
