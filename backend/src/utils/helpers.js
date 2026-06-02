function nowIso() {
  return new Date().toISOString();
}

function buildUserId() {
  const n = Math.floor(10000 + Math.random() * 89999);
  return `U-${n}`;
}

function isDemoEmail(value) {
  return /^[^@]+@[^@]+\.[^@]+$/.test(String(value || ""));
}

function toInt(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

module.exports = { nowIso, buildUserId, isDemoEmail, toInt };
