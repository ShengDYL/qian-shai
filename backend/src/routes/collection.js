const express = require("express");
const { authRequired, roleAllowed } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();
const jobs = new Map();

function getStatusByElapsed(ms) {
  if (ms < 3000) return { status: "connecting", progress: 20 };
  if (ms < 7000) return { status: "receiving", progress: 45 };
  if (ms < 11000) return { status: "analyzing", progress: 78 };
  return { status: "completed", progress: 100 };
}

router.post(
  "/start",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  asyncHandler(async (req, res) => {
    const { userId } = req.body || {};
    if (!userId) return res.status(400).json({ message: "缺少 userId" });

    const id = `job_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
    jobs.set(id, { id, userId, createdAt: Date.now() });
    return res.status(201).json({ jobId: id, status: "connecting", progress: 12 });
  })
);

router.get(
  "/:jobId",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  asyncHandler(async (req, res) => {
    const job = jobs.get(req.params.jobId);
    if (!job) return res.status(404).json({ message: "任务不存在" });

    const elapsed = Date.now() - job.createdAt;
    const step = getStatusByElapsed(elapsed);
    return res.json({
      jobId: job.id,
      userId: job.userId,
      status: step.status,
      progress: step.progress
    });
  })
);

module.exports = router;
