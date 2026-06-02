function notFound(req, res) {
  return res.status(404).json({ message: "接口不存在" });
}

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error("Server Error:", err);
  return res.status(err.status || 500).json({
    message: err.message || "服务器内部错误"
  });
}

module.exports = { notFound, errorHandler };
