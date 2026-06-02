const express = require("express");
const { all, run } = require("../db/database");
const { authRequired, roleAllowed } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { toInt } = require("../utils/helpers");

const router = express.Router();

router.get(
  "/:userId",
  authRequired,
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (req.auth.role === "family" && req.auth.boundUserId !== userId) {
      return res.status(403).json({ message: "无权限查看该用户记录" });
    }

    const rows = all(
      `SELECT id, user_id, observed_at, gait_score, voice_score, eeg_score, composite_score, level, factors, suggestions
       FROM observations
       WHERE user_id = ?
       ORDER BY datetime(observed_at) ASC`,
      [userId]
    ).map((row) => ({
      ...row,
      factors: JSON.parse(row.factors || "[]"),
      suggestions: JSON.parse(row.suggestions || "[]")
    }));

    return res.json({ items: rows });
  })
);

router.post(
  "/:userId",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const body = req.body || {};

    const gait = toInt(body.gaitScore, 72);
    const voice = toInt(body.voiceScore, 68);
    const eeg = toInt(body.eegScore, 70);
    const composite = toInt(body.compositeScore, Math.round(gait * 0.35 + voice * 0.3 + eeg * 0.35));
    const level = body.level || (composite >= 80 ? "稳定" : composite >= 65 ? "轻度关注" : "重点关注");
    const factors = JSON.stringify(body.factors || ["演示因素A", "演示因素B"]);
    const suggestions = JSON.stringify(body.suggestions || ["建议按计划复测"]);

    run(
      `INSERT INTO observations (user_id, observed_at, gait_score, voice_score, eeg_score, composite_score, level, factors, suggestions)
       VALUES (?, datetime('now'), ?, ?, ?, ?, ?, ?, ?)`,
      [userId, gait, voice, eeg, composite, level, factors, suggestions]
    );

    run(
      "UPDATE users SET composite_score = ?, status = ?, last_observe = datetime('now'), updated_at = datetime('now') WHERE id = ?",
      [composite, level, userId]
    );

    return res.status(201).json({ message: "记录已新增", userId, compositeScore: composite, level });
  })
);

module.exports = router;
