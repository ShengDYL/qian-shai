const express = require("express");
const { all, get } = require("../db/database");
const { authRequired } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.get(
  "/summary",
  authRequired,
  asyncHandler(async (req, res) => {
    const role = req.auth.role;
    const whereParts = [];
    const params = [];

    if (role === "staff") {
      whereParts.push("staff = ?");
      params.push(req.auth.staffName || req.auth.name);
    } else if (role === "family") {
      whereParts.push("id = ?");
      params.push(req.auth.boundUserId);
    }

    const where = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

    const total = get(`SELECT COUNT(*) AS total FROM users ${where}`, params);
    const statusDistribution = all(
      `SELECT status, COUNT(*) AS count FROM users ${where} GROUP BY status ORDER BY count DESC`,
      params
    );
    const highRisk = all(
      `SELECT id, name, status, composite_score, last_observe
       FROM users
       ${where ? `${where} AND` : "WHERE"} composite_score < 65
       ORDER BY composite_score ASC
       LIMIT 10`,
      params
    );

    return res.json({
      total: Number(total.total || 0),
      statusDistribution,
      highRisk
    });
  })
);

module.exports = router;
