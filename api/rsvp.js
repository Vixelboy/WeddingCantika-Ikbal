const {
  supabaseRequest,
  sendJson,
  readJsonBody,
  generateTicketCode,
  mapPublicWish,
  mapAdminGuest,
} = require("./_lib/supabase");

module.exports = async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const rows = await supabaseRequest(
        "/rsvp_guests?select=name,status,message,created_at&order=created_at.desc"
      );
      return sendJson(res, 200, {
        wishes: Array.isArray(rows) ? rows.map(mapPublicWish) : [],
      });
    }

    if (req.method === "POST") {
      const body = await readJsonBody(req);
      const name = String(body.name || "").trim().slice(0, 60);
      const whatsapp = String(body.whatsapp || "").trim().slice(0, 20);
      const message = String(body.message || "").trim().slice(0, 400);
      const status = body.status === "tidak" ? "tidak" : "hadir";

      if (!name || !whatsapp || !message) {
        return sendJson(res, 400, {
          error: "Nama, nomor WhatsApp, dan ucapan wajib diisi.",
        });
      }

      let inserted = null;
      let lastError = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const ticketCode = generateTicketCode();
        try {
          const rows = await supabaseRequest("/rsvp_guests", {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: {
              ticket_code: ticketCode,
              name,
              whatsapp,
              status,
              message,
              checked_in: false,
            },
          });
          inserted = Array.isArray(rows) ? rows[0] : rows;
          break;
        } catch (err) {
          lastError = err;
          if (err.statusCode !== 409) throw err;
        }
      }

      if (!inserted) {
        throw lastError || new Error("Gagal membuat kode tiket.");
      }

      const wishRows = await supabaseRequest(
        "/rsvp_guests?select=name,status,message,created_at&order=created_at.desc"
      );

      return sendJson(res, 201, {
        wishes: Array.isArray(wishRows) ? wishRows.map(mapPublicWish) : [],
        ticket: mapAdminGuest(inserted),
      });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      error: err.message || "Terjadi kesalahan server.",
    });
  }
};
