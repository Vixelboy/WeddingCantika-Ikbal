const {
  supabaseRequest,
  sendJson,
  readJsonBody,
  signAdminToken,
} = require("../_lib/supabase");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  try {
    const body = await readJsonBody(req);
    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    if (!username || !password) {
      return sendJson(res, 400, {
        error: "ID dan password admin wajib diisi.",
      });
    }

    const rows = await supabaseRequest("/rpc/verify_admin_login", {
      method: "POST",
      body: {
        p_username: username,
        p_password: password,
      },
    });

    const user = Array.isArray(rows) ? rows[0] : null;
    if (!user) {
      return sendJson(res, 401, {
        error: "ID atau password admin salah.",
      });
    }

    const token = signAdminToken(user);
    return sendJson(res, 200, {
      ok: true,
      token,
      user: {
        username: user.username,
        role: user.role,
      },
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      error: err.message || "Gagal login admin.",
    });
  }
};
