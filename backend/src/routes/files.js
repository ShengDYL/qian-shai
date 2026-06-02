const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { authRequired, roleAllowed } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { env } = require("../config/env");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

function ensureUploadDir() {
  if (!fs.existsSync(env.uploadDir)) fs.mkdirSync(env.uploadDir, { recursive: true });
}

router.post(
  "/upload-image",
  authRequired,
  roleAllowed("super_admin", "org_admin", "staff"),
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "请选择图片文件" });

    ensureUploadDir();
    const ext = path.extname(req.file.originalname || "").toLowerCase();
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".png";
    const fileName = `img_${Date.now()}_${Math.random().toString(16).slice(2, 8)}${safeExt}`;
    const fullPath = path.join(env.uploadDir, fileName);
    fs.writeFileSync(fullPath, req.file.buffer);

    return res.status(201).json({
      message: "上传成功",
      url: `/uploads/${fileName}`,
      fileName
    });
  })
);

module.exports = router;
