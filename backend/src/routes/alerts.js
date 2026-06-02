const express = require("express");
const { all, get, run } = require("../db/database");
const { authRequired } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.get(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const params = [];
    let where = "";

    if (req.auth.role === "family") {
      where = "WHERE user_id = ?";
      params.push(req.auth.boundUserId);
    }

    const rows = all(
      `SELECT id, user_id, type, title, content, severity, is_read, created_at
       FROM alerts
       ${where}
       ORDER BY datetime(created_at) DESC
       LIMIT 50`,
      params
    );

    return res.json({ items: rows });
  })
);

router.post(
  "/:id/read",
  authRequired,
  asyncHandler(async (req, res) => {
    const row = get("SELECT id FROM alerts WHERE id = ?", [req.params.id]);
    if (!row) return res.status(404).json({ message: "提醒不存在" });

    run("UPDATE alerts SET is_read = 1 WHERE id = ?", [req.params.id]);
    return res.json({ message: "已标记为已读", id: Number(req.params.id) });
  })
);

module.exports = router;
