const express = require("express");
const fs = require("fs");
const path = require("path");
const { authRequired, roleAllowed } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { all, get, run } = require("../db/database");
const { env } = require("../config/env");

const router = express.Router();

function ensureReportDir() {
  if (!fs.existsSync(env.reportDir)) fs.mkdirSync(env.reportDir, { recursive: true });
}

function buildReportText(user, format) {
  return [
    "认知评估系统 - 本地脱敏演示报告",
    "================================",
    `导出格式: ${format.toUpperCase()}（演示文件）`,
    `用户编号: ${user.id}`,
    `用户姓名: ${user.name}`,
    `性别/年龄: ${user.gender}/${user.age}`,
    `当前状态: ${user.status}`,
    `综合评分: ${user.composite_score}`,
    `生成时间: ${new Date().toLocaleString("zh-CN", { hour12: false })}`,
    "",
    "说明：本文件为本地脱敏演示版导出结果，不包含真实个人隐私信息。"
  ].join("\n");
}

router.get(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const { userId } = req.query;
    const rows = all(
      `SELECT id, user_id, format, title, file_url, status, created_at
       FROM reports
       ${userId ? "WHERE user_id = ?" : ""}
       ORDER BY datetime(created_at) DESC`,
      userId ? [userId] : []
    );
    return res.json({ items: rows });
  })
);

router.post(
  "/generate",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff", "family"),
  asyncHandler(async (req, res) => {
    const { userId, format = "pdf" } = req.body || {};
    if (!userId) return res.status(400).json({ message: "缺少 userId" });
    if (!["pdf", "docx"].includes(String(format).toLowerCase())) {
      return res.status(400).json({ message: "仅支持 pdf/docx" });
    }
    if (req.auth.role === "family" && req.auth.boundUserId !== userId) {
      return res.status(403).json({ message: "无权限导出该用户报告" });
    }

    const user = get("SELECT * FROM users WHERE id = ?", [userId]);
    if (!user) return res.status(404).json({ message: "用户不存在" });

    ensureReportDir();
    const fmt = String(format).toLowerCase();
    const fileName = `report_${userId}_${Date.now()}.${fmt}`;
    const fullPath = path.join(env.reportDir, fileName);
    fs.writeFileSync(fullPath, buildReportText(user, fmt), "utf-8");
    const fileUrl = `/reports/${fileName}`;

    run(
      "INSERT INTO reports (user_id, format, title, file_url, status, created_at) VALUES (?, ?, ?, ?, 'completed', datetime('now'))",
      [userId, fmt, `${user.name} 状态参考报告`, fileUrl]
    );

    return res.status(201).json({
      message: "报告已生成（演示版）",
      fileUrl,
      format: fmt
    });
  })
);

router.post(
  "/batch-export",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  asyncHandler(async (req, res) => {
    const { userIds = [], format = "pdf" } = req.body || {};
    if (!Array.isArray(userIds) || !userIds.length) {
      return res.status(400).json({ message: "请提供 userIds 列表" });
    }
    return res.json({
      message: "批量导出请求已接收（演示）",
      accepted: userIds.length,
      format
    });
  })
);

module.exports = router;
