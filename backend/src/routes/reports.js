const express = require("express");
const { authRequired, roleAllowed } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { all, get, run } = require("../db/database");

const router = express.Router();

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

    const fmt = String(format).toLowerCase();
    const fileUrl = `/reports/report_${userId}_${Date.now()}.${fmt}`;

    run(
      "INSERT INTO reports (user_id, format, title, file_url, status, created_at) VALUES (?, ?, ?, ?, 'completed', datetime('now'))",
      [userId, fmt, `${user.name} 状态参考报告`, fileUrl]
    );

    return res.status(201).json({
      message: "报告记录已生成",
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
