const {
  supabaseRequest,
  sendJson,
  verifyAdminToken,
  mapAdminGuest,
} = require("../_lib/supabase");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  try {
    const session = verifyAdminToken(req);
    if (!session) {
      return sendJson(res, 401, {
        error: "Sesi admin habis atau belum login.",
      });
    }

    const rows = await supabaseRequest(
      "/rsvp_guests?select=*&order=created_at.desc"
    );

    return sendJson(res, 200, {
      guests: Array.isArray(rows) ? rows.map(mapAdminGuest) : [],
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      error: err.message || "Gagal mengambil data tamu.",
    });
  }
};
