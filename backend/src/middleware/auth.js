const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

function authRequired(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "未登录或令牌缺失" });
  }
  try {
    req.auth = jwt.verify(token, env.jwtSecret);
    return next();
  } catch (error) {
    return res.status(401).json({ message: "令牌无效或已过期" });
  }
}

function roleAllowed(...roles) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).json({ message: "未登录" });
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ message: "无权限访问该资源" });
    }
    return next();
  };
}

module.exports = { authRequired, roleAllowed };
