const {
  supabaseRequest,
  sendJson,
  readJsonBody,
  verifyAdminToken,
  mapAdminGuest,
} = require("../_lib/supabase");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  try {
    const session = verifyAdminToken(req);
    if (!session) {
      return sendJson(res, 401, {
        error: "Sesi admin habis atau belum login.",
      });
    }

    const body = await readJsonBody(req);
    const rawQr = String(body.qrData || "").trim();
    let ticketCode = String(body.ticketCode || "").trim().toUpperCase();

    if (!ticketCode && rawQr) {
      try {
        const parsed = JSON.parse(rawQr);
        if (parsed && typeof parsed === "object" && parsed.code) {
          ticketCode = String(parsed.code).trim().toUpperCase();
        }
      } catch {
        ticketCode = rawQr.toUpperCase();
      }
    }

    if (!ticketCode) {
      return sendJson(res, 400, { error: "Kode QR tidak valid." });
    }

    const foundRows = await supabaseRequest(
      `/rsvp_guests?ticket_code=eq.${encodeURIComponent(ticketCode)}&limit=1`
    );
    let found = Array.isArray(foundRows) ? foundRows[0] : null;

    if (!found) {
      return sendJson(res, 404, {
        error: `Data tamu dengan kode ${ticketCode} tidak ditemukan.`,
      });
    }

    const alreadyCheckedIn = Boolean(found.checked_in);
    if (!alreadyCheckedIn) {
      const updatedRows = await supabaseRequest(
        `/rsvp_guests?id=eq.${encodeURIComponent(found.id)}`,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: {
            checked_in: true,
            checked_in_at: new Date().toISOString(),
          },
        }
      );
      if (Array.isArray(updatedRows) && updatedRows[0]) {
        found = updatedRows[0];
      }
    }

    const allRows = await supabaseRequest(
      "/rsvp_guests?select=*&order=created_at.desc"
    );

    return sendJson(res, 200, {
      ok: true,
      alreadyCheckedIn,
      guest: mapAdminGuest(found),
      guests: Array.isArray(allRows) ? allRows.map(mapAdminGuest) : [],
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      error: err.message || "Gagal melakukan check-in.",
    });
  }
};
