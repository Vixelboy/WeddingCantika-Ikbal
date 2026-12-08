import json
import os
import secrets
import threading
from datetime import datetime, timezone, timedelta
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PORT = 8080
ADMIN_USERNAME = os.environ.get("UNDANGAN_ADMIN_USER", "admin")
ADMIN_PASSWORD = os.environ.get("UNDANGAN_ADMIN_PASSWORD", "cniq123#")
ACTIVE_TOKENS = set()
DATA_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rsvp_data.json")
DATA_LOCK = threading.Lock()
WIB = timezone(timedelta(hours=7))


def now_iso_wib():
    return datetime.now(WIB).isoformat(timespec="seconds")


def generate_ticket_code(existing_codes):
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(50):
        suffix = "".join(secrets.choice(alphabet) for _ in range(6))
        code = f"CI-{suffix}"
        if code not in existing_codes:
            return code
    return f"CI-{secrets.token_hex(4).upper()}"


def load_entries():
    if not os.path.exists(DATA_FILE):
        return []
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            if not isinstance(data, list):
                return []
            changed = False
            codes = {item.get("ticketCode") for item in data if item.get("ticketCode")}
            for item in data:
                if not item.get("ticketCode"):
                    code = generate_ticket_code(codes)
                    codes.add(code)
                    item["ticketCode"] = code
                    changed = True
                if "checkedIn" not in item:
                    item["checkedIn"] = False
                    item["checkedInAt"] = ""
                    changed = True
            if changed:
                save_entries(data)
            return data
    except Exception:
        return []


def save_entries(entries):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(entries, f, ensure_ascii=False, indent=2)


def public_wishes(entries):
    return [
        {
            "name": item.get("name", ""),
            "status": item.get("status", "hadir"),
            "message": item.get("message", ""),
            "createdAt": item.get("createdAt", ""),
        }
        for item in entries
    ]


def admin_entries(entries):
    return [
        {
            "ticketCode": item.get("ticketCode", ""),
            "name": item.get("name", ""),
            "whatsapp": item.get("whatsapp", ""),
            "status": item.get("status", "hadir"),
            "message": item.get("message", ""),
            "createdAt": item.get("createdAt", ""),
            "checkedIn": bool(item.get("checkedIn", False)),
            "checkedInAt": item.get("checkedInAt", ""),
        }
        for item in entries
    ]


class InvitationHandler(SimpleHTTPRequestHandler):
    def _send_json(self, status_code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _is_admin_authorized(self):
        auth = (self.headers.get("Authorization") or "").strip()
        if auth.startswith("Bearer "):
            token = auth[7:].strip()
        else:
            token = (self.headers.get("X-Admin-Token") or "").strip()
        return bool(token and token in ACTIVE_TOKENS)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path in ("/rsvp_data.json", "/server.py", "/.env", "/supabase_schema.sql"):
            self._send_json(403, {"error": "Forbidden"})
            return

        if parsed.path == "/api/rsvp":
            with DATA_LOCK:
                entries = load_entries()
            self._send_json(200, {"wishes": public_wishes(entries)})
            return

        if parsed.path == "/api/admin/rsvp":
            if not self._is_admin_authorized():
                self._send_json(401, {"error": "Sesi admin habis atau belum login."})
                return
            with DATA_LOCK:
                entries = load_entries()
            self._send_json(200, {"guests": admin_entries(entries)})
            return

        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)

        if parsed.path == "/api/rsvp":
            try:
                data = self._read_json()
            except Exception:
                self._send_json(400, {"error": "Invalid JSON"})
                return

            name = str(data.get("name", "")).strip()[:60]
            whatsapp = str(data.get("whatsapp", "")).strip()[:20]
            message = str(data.get("message", "")).strip()[:400]
            status = "tidak" if data.get("status") == "tidak" else "hadir"
            created_at = str(data.get("createdAt", "")).strip() or now_iso_wib()

            if not name or not whatsapp or not message:
                self._send_json(400, {"error": "Nama, nomor WhatsApp, dan ucapan wajib diisi."})
                return

            with DATA_LOCK:
                entries = load_entries()
                existing_codes = {item.get("ticketCode") for item in entries}
                ticket_code = generate_ticket_code(existing_codes)
                entry = {
                    "ticketCode": ticket_code,
                    "name": name,
                    "whatsapp": whatsapp,
                    "status": status,
                    "message": message,
                    "createdAt": created_at,
                    "checkedIn": False,
                    "checkedInAt": "",
                }
                entries.insert(0, entry)
                save_entries(entries)

            self._send_json(
                201,
                {
                    "wishes": public_wishes(entries),
                    "ticket": entry,
                },
            )
            return

        if parsed.path == "/api/admin/auth":
            try:
                data = self._read_json()
            except Exception:
                self._send_json(400, {"error": "Invalid JSON"})
                return
            username = str(data.get("username", "")).strip()
            password = str(data.get("password", ""))
            if username.lower() != ADMIN_USERNAME.lower() or password != ADMIN_PASSWORD:
                self._send_json(401, {"error": "ID atau password admin salah."})
                return
            token = secrets.token_urlsafe(24)
            ACTIVE_TOKENS.add(token)
            self._send_json(200, {"ok": True, "token": token, "user": {"username": ADMIN_USERNAME, "role": "admin"}})
            return

        if parsed.path == "/api/admin/checkin":
            if not self._is_admin_authorized():
                self._send_json(401, {"error": "Unauthorized"})
                return
            try:
                data = self._read_json()
            except Exception:
                self._send_json(400, {"error": "Invalid JSON"})
                return

            raw_qr = str(data.get("qrData", "")).strip()
            ticket_code = str(data.get("ticketCode", "")).strip().upper()

            if not ticket_code and raw_qr:
                try:
                    qr_obj = json.loads(raw_qr)
                    if isinstance(qr_obj, dict) and qr_obj.get("code"):
                        ticket_code = str(qr_obj["code"]).strip().upper()
                except Exception:
                    ticket_code = raw_qr.strip().upper()

            if not ticket_code:
                self._send_json(400, {"error": "Kode QR tidak valid."})
                return

            with DATA_LOCK:
                entries = load_entries()
                found = None
                for item in entries:
                    if str(item.get("ticketCode", "")).upper() == ticket_code:
                        found = item
                        break

                if not found:
                    self._send_json(404, {"error": f"Data tamu dengan kode {ticket_code} tidak ditemukan."})
                    return

                already_checked_in = bool(found.get("checkedIn", False))
                if not already_checked_in:
                    found["checkedIn"] = True
                    found["checkedInAt"] = now_iso_wib()
                    save_entries(entries)

                guest_payload = admin_entries([found])[0]

            self._send_json(
                200,
                {
                    "ok": True,
                    "alreadyCheckedIn": already_checked_in,
                    "guest": guest_payload,
                    "guests": admin_entries(entries),
                },
            )
            return

        self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    server = ThreadingHTTPServer(("0.0.0.0", PORT), InvitationHandler)
    print(f"Serving invitation at http://localhost:{PORT} (Admin ID: {ADMIN_USERNAME})")
    server.serve_forever()
