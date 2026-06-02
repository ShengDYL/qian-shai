const express = require("express");
const { all, get, run } = require("../db/database");
const { authRequired, roleAllowed } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { buildUserId, toInt } = require("../utils/helpers");

const router = express.Router();

function whereByScope(auth, scope) {
  const parts = [];
  const params = [];
  if (auth.role === "family") {
    parts.push("id = ?");
    params.push(auth.boundUserId);
  } else if (scope === "mine" && auth.role === "staff") {
    parts.push("staff = ?");
    params.push(auth.staffName || auth.name);
  } else if (scope === "region" && auth.region) {
    parts.push("region = ?");
    params.push(auth.region);
  }
  return { parts, params };
}

router.get(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const { q = "", status = "", scope = "all", page = "1", pageSize = "20" } = req.query;
    const scoped = whereByScope(req.auth, scope);
    const parts = [...scoped.parts];
    const params = [...scoped.params];

    if (q) {
      parts.push("(name LIKE ? OR id LIKE ? OR IFNULL(staff,'') LIKE ?)");
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (status) {
      parts.push("status = ?");
      params.push(status);
    }

    const where = parts.length ? `WHERE ${parts.join(" AND ")}` : "";
    const p = Math.max(1, Number(page) || 1);
    const size = Math.max(1, Math.min(100, Number(pageSize) || 20));
    const offset = (p - 1) * size;

    const items = all(
      `SELECT id, name, gender, age, phone, email, staff, region, status, risk_level, avatar_url, note, last_observe, composite_score
       FROM users ${where}
       ORDER BY datetime(updated_at) DESC
       LIMIT ? OFFSET ?`,
      [...params, size, offset]
    );
    const totalRow = get(`SELECT COUNT(*) AS total FROM users ${where}`, params);

    return res.json({
      page: p,
      pageSize: size,
      total: Number(totalRow.total || 0),
      items
    });
  })
);

router.get(
  "/:id",
  authRequired,
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (req.auth.role === "family" && req.auth.boundUserId !== id) {
      return res.status(403).json({ message: "无权限查看该档案" });
    }
    const user = get("SELECT * FROM users WHERE id = ?", [id]);
    if (!user) return res.status(404).json({ message: "用户不存在" });

    const history = all(
      `SELECT id, user_id, observed_at, gait_score, voice_score, eeg_score, composite_score, level, factors, suggestions
       FROM observations
       WHERE user_id = ?
       ORDER BY datetime(observed_at) DESC
       LIMIT 24`,
      [id]
    ).map((row) => ({
      ...row,
      factors: JSON.parse(row.factors || "[]"),
      suggestions: JSON.parse(row.suggestions || "[]")
    }));

    return res.json({ user, history });
  })
);

router.post(
  "/",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.name || !body.gender || !body.age) {
      return res.status(400).json({ message: "姓名、性别、年龄为必填" });
    }

    const id = body.id || buildUserId();
    const exists = get("SELECT id FROM users WHERE id = ?", [id]);
    if (exists) return res.status(409).json({ message: "编号已存在" });

    run(
      `INSERT INTO users (
        id, name, gender, age, phone, email, staff, region, status, risk_level, avatar_url, note, last_observe, composite_score, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, datetime('now'), datetime('now'))`,
      [
        id,
        body.name,
        body.gender,
        toInt(body.age, 70),
        body.phone || "13800000000",
        body.email || "demo@example.com",
        body.staff || req.auth.staffName || "服务人员A",
        body.region || req.auth.region || "南昌示例区",
        body.status || "轻度关注",
        body.riskLevel || "中",
        body.avatarUrl || null,
        body.note || "本数据为系统演示数据，不代表真实个体",
        toInt(body.compositeScore, 72)
      ]
    );

    const created = get("SELECT * FROM users WHERE id = ?", [id]);
    return res.status(201).json({ message: "新增成功", item: created });
  })
);

router.put(
  "/:id",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const old = get("SELECT * FROM users WHERE id = ?", [id]);
    if (!old) return res.status(404).json({ message: "用户不存在" });

    const body = req.body || {};
    run(
      `UPDATE users
       SET name = ?, gender = ?, age = ?, phone = ?, email = ?, staff = ?, region = ?, status = ?, risk_level = ?, avatar_url = ?, note = ?, composite_score = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [
        body.name || old.name,
        body.gender || old.gender,
        toInt(body.age, old.age),
        body.phone ?? old.phone,
        body.email ?? old.email,
        body.staff ?? old.staff,
        body.region ?? old.region,
        body.status ?? old.status,
        body.riskLevel ?? old.risk_level,
        body.avatarUrl ?? old.avatar_url,
        body.note ?? old.note,
        toInt(body.compositeScore, old.composite_score),
        id
      ]
    );

    const updated = get("SELECT * FROM users WHERE id = ?", [id]);
    return res.json({ message: "更新成功", item: updated });
  })
);

router.delete(
  "/:id",
  authRequired,
  roleAllowed("super_admin", "org_admin"),
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const row = get("SELECT id FROM users WHERE id = ?", [id]);
    if (!row) return res.status(404).json({ message: "用户不存在" });

    run("DELETE FROM users WHERE id = ?", [id]);
    return res.json({ message: "删除成功", id });
  })
);

router.post(
  "/batch/assign-staff",
  authRequired,
  roleAllowed("super_admin", "org_admin"),
  asyncHandler(async (req, res) => {
    const { ids = [], staff } = req.body || {};
    if (!Array.isArray(ids) || !ids.length || !staff) {
      return res.status(400).json({ message: "请提供 ids 与 staff" });
    }

    const stmt = "UPDATE users SET staff = ?, updated_at = datetime('now') WHERE id = ?";
    ids.forEach((id) => run(stmt, [staff, id]));
    return res.json({ message: "批量分配成功", count: ids.length });
  })
);

router.post(
  "/batch/update-status",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  asyncHandler(async (req, res) => {
    const { ids = [], status } = req.body || {};
    if (!Array.isArray(ids) || !ids.length || !status) {
      return res.status(400).json({ message: "请提供 ids 与 status" });
    }

    const stmt = "UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?";
    ids.forEach((id) => run(stmt, [status, id]));
    return res.json({ message: "批量更新成功", count: ids.length });
  })
);

module.exports = router;
