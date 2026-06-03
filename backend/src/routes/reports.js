const express = require("express");
const fs = require("fs");
const path = require("path");
const { authRequired, roleAllowed } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { all, get, run } = require("../db/database");
const { env } = require("../config/env");

const router = express.Router();

function writeDemoReportFile(user, format) {
  const stamp = Date.now();
  const fileName = `report_${user.id}_${stamp}.txt`;
  const filePath = path.join(env.reportDir, fileName);
  const fileUrl = `/reports/${fileName}`;
  const content = [
    "NeuroTrack 脑健康状态参考报告（演示归档文件）",
    "",
    `用户编号：${user.id}`,
    `姓名：${user.name}`,
    `年龄：${user.age || "-"}`,
    `服务人员：${user.staff || "-"}`,
    `当前状态：${user.status || "-"}`,
    `综合评分：${user.composite_score || "-"}`,
    `请求格式：${format}`,
    "",
    "说明：当前交付版为本地运行脱敏演示系统。前端负责生成 PDF/Word 演示文件，后端保留可访问的归档记录，确保报告链接可跳转。",
    "边界：本结果仅用于脑健康状态参考与日常观察，不作为医学诊断依据。"
  ].join("\n");

  fs.mkdirSync(env.reportDir, { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
  return fileUrl;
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

    const fmt = String(format).toLowerCase();
    const fileUrl = writeDemoReportFile(user, fmt);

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
