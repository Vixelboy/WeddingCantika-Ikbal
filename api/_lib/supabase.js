const crypto = require("node:crypto");

function getEnvConfig() {
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const sessionSecret = (
    process.env.ADMIN_SESSION_SECRET ||
    serviceKey ||
    "dev-fallback-secret-change-me"
  ).trim();

  if (!url || !serviceKey) {
    const err = new Error(
      "Environment variable SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi di Vercel."
    );
    err.statusCode = 500;
    throw err;
  }

  return { url, serviceKey, sessionSecret };
}

async function supabaseRequest(path, options = {}) {
  const { url, serviceKey } = getEnvConfig();
  const headers = Object.assign(
    {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    options.headers || {}
  );

  const response = await fetch(`${url}/rest/v1${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const msg =
      (data && (data.message || data.error_description || data.error)) ||
      `Supabase error (${response.status})`;
    const err = new Error(msg);
    err.statusCode = response.status;
    err.details = data;
    throw err;
  }

  return data;
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function signAdminToken(user) {
  const { sessionSecret } = getEnvConfig();
  const payload = {
    sub: user.id || user.username,
    username: user.username,
    role: user.role || "admin",
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 hari
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", sessionSecret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyAdminToken(req) {
  const { sessionSecret } = getEnvConfig();
  const authHeader = req.headers.authorization || "";
  const tokenHeader = req.headers["x-admin-token"] || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : String(tokenHeader).trim();

  if (!token || !token.includes(".")) {
    return null;
  }

  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", sessionSecret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    );
    if (!payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function generateTicketCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `CI-${suffix}`;
}

function mapPublicWish(row) {
  return {
    name: row.name || "",
    status: row.status === "tidak" ? "tidak" : "hadir",
    message: row.message || "",
    createdAt: row.created_at || "",
  };
}

function mapAdminGuest(row) {
  return {
    ticketCode: row.ticket_code || "",
    name: row.name || "",
    whatsapp: row.whatsapp || "",
    status: row.status === "tidak" ? "tidak" : "hadir",
    message: row.message || "",
    createdAt: row.created_at || "",
    checkedIn: Boolean(row.checked_in),
    checkedInAt: row.checked_in_at || "",
  };
}

module.exports = {
  supabaseRequest,
  sendJson,
  readJsonBody,
  signAdminToken,
  verifyAdminToken,
  generateTicketCode,
  mapPublicWish,
  mapAdminGuest,
};
