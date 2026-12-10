import json
import os
import secrets
import threading
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PORT = 8080
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ENV_FILE = os.path.join(BASE_DIR, ".env")
DATA_FILE = os.path.join(BASE_DIR, "rsvp_data.json")
DATA_LOCK = threading.Lock()
WIB = timezone(timedelta(hours=7))


def load_dotenv():
    if not os.path.exists(ENV_FILE):
        return
    with open(ENV_FILE, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())


load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
USE_SUPABASE = bool(SUPABASE_URL and SUPABASE_SERVICE_KEY)

ADMIN_USERNAME = os.environ.get("UNDANGAN_ADMIN_USER", "admin")
ADMIN_PASSWORD = os.environ.get("UNDANGAN_ADMIN_PASSWORD", "cniq123#")
ACTIVE_TOKENS = set()


def now_iso_wib():
    return datetime.now(WIB).isoformat(timespec="seconds")


def generate_ticket_code(existing_codes=None):
    existing_codes = existing_codes or set()
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(50):
        suffix = "".join(secrets.choice(alphabet) for _ in range(6))
        code = f"CI-{suffix}"
        if code not in existing_codes:
            return code
    return f"CI-{secrets.token_hex(4).upper()}"


def supabase_request(path, method="GET", body=None, extra_headers=None):
    headers = {
        "apikey": SUPABASE_SERVICE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
        "Content-Type": "application/json",
    }
    if extra_headers:
        headers.update(extra_headers)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(
        f"{SUPABASE_URL}/rest/v1{path}", data=data, headers=headers, method=method
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="ignore")
        try:
            err_json = json.loads(raw)
            msg = err_json.get("message") or err_json.get("error") or raw
        except Exception:
            msg = raw or str(e)
        raise RuntimeError(f"Supabase {e.code}: {msg}")


def map_public_wish(row):
    return {
        "name": row.get("name", ""),
        "status": "tidak" if row.get("status") == "tidak" else "hadir",
        "message": row.get("message", ""),
        "createdAt": row.get("created_at") or row.get("createdAt") or "",
    }


def map_admin_guest(row):
    return {
        "ticketCode": row.get("ticket_code") or row.get("ticketCode") or "",
        "name": row.get("name", ""),
        "whatsapp": row.get("whatsapp", ""),
        "status": "tidak" if row.get("status") == "tidak" else "hadir",
        "message": row.get("message", ""),
        "createdAt": row.get("created_at") or row.get("createdAt") or "",
        "checkedIn": bool(row.get("checked_in") if "checked_in" in row else row.get("checkedIn", False)),
        "checkedInAt": row.get("checked_in_at") or row.get("checkedInAt") or "",
    }


def load_entries():
    if not os.path.exists(DATA_FILE):
        return []
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def save_entries(entries):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(entries, f, ensure_ascii=False, indent=2)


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
            try:
                if USE_SUPABASE:
                    rows = supabase_request(
                        "/rsvp_guests?select=name,status,message,created_at&order=created_at.desc"
                    ) or []
                    self._send_json(200, {"wishes": [map_public_wish(r) for r in rows]})
                else:
                    with DATA_LOCK:
                        entries = load_entries()
                    self._send_json(200, {"wishes": [map_public_wish(r) for r in entries]})
            except Exception as e:
                self._send_json(500, {"error": str(e)})
            return

        if parsed.path == "/api/admin/rsvp":
            if not self._is_admin_authorized():
                self._send_json(401, {"error": "Sesi admin habis atau belum login."})
                return
            try:
                if USE_SUPABASE:
                    rows = supabase_request("/rsvp_guests?select=*&order=created_at.desc") or []
                    self._send_json(200, {"guests": [map_admin_guest(r) for r in rows]})
                else:
                    with DATA_LOCK:
                        entries = load_entries()
                    self._send_json(200, {"guests": [map_admin_guest(r) for r in entries]})
            except Exception as e:
                self._send_json(500, {"error": str(e)})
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

            if not name or not whatsapp or not message:
                self._send_json(400, {"error": "Nama, nomor WhatsApp, dan ucapan wajib diisi."})
                return

            try:
                if USE_SUPABASE:
                    ticket_code = generate_ticket_code()
                    inserted = supabase_request(
                        "/rsvp_guests",
                        method="POST",
                        extra_headers={"Prefer": "return=representation"},
                        body={
                            "ticket_code": ticket_code,
                            "name": name,
                            "whatsapp": whatsapp,
                            "status": status,
                            "message": message,
                            "checked_in": False,
                        },
                    )
                    row = inserted[0] if isinstance(inserted, list) else inserted
                    wish_rows = supabase_request(
                        "/rsvp_guests?select=name,status,message,created_at&order=created_at.desc"
                    ) or []
                    self._send_json(
                        201,
                        {
                            "wishes": [map_public_wish(r) for r in wish_rows],
                            "ticket": map_admin_guest(row),
                        },
                    )
                else:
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
                            "createdAt": now_iso_wib(),
                            "checkedIn": False,
                            "checkedInAt": "",
                        }
                        entries.insert(0, entry)
                        save_entries(entries)
                    self._send_json(
                        201,
                        {
                            "wishes": [map_public_wish(r) for r in entries],
                            "ticket": map_admin_guest(entry),
                        },
                    )
            except Exception as e:
                self._send_json(500, {"error": str(e)})
            return

        if parsed.path == "/api/admin/auth":
            try:
                data = self._read_json()
            except Exception:
                self._send_json(400, {"error": "Invalid JSON"})
                return

            username = str(data.get("username", "")).strip()
            password = str(data.get("password", ""))

            try:
                if USE_SUPABASE:
                    rows = supabase_request(
                        "/rpc/verify_admin_login",
                        method="POST",
                        body={"p_username": username, "p_password": password},
                    ) or []
                    if not rows:
                        self._send_json(401, {"error": "ID atau password admin salah."})
                        return
                    user_info = rows[0]
                else:
                    if username.lower() != ADMIN_USERNAME.lower() or password != ADMIN_PASSWORD:
                        self._send_json(401, {"error": "ID atau password admin salah."})
                        return
                    user_info = {"username": ADMIN_USERNAME, "role": "admin"}

                token = secrets.token_urlsafe(24)
                ACTIVE_TOKENS.add(token)
                self._send_json(200, {"ok": True, "token": token, "user": user_info})
            except Exception as e:
                self._send_json(500, {"error": str(e)})
            return

        if parsed.path == "/api/admin/checkin":
            if not self._is_admin_authorized():
                self._send_json(401, {"error": "Sesi admin habis atau belum login."})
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

            try:
                if USE_SUPABASE:
                    encoded_code = urllib.parse.quote(ticket_code, safe="")
                    found_rows = supabase_request(
                        f"/rsvp_guests?ticket_code=eq.{encoded_code}&limit=1"
                    ) or []
                    if not found_rows:
                        self._send_json(404, {"error": f"Data tamu dengan kode {ticket_code} tidak ditemukan."})
                        return
                    found = found_rows[0]
                    already = bool(found.get("checked_in"))
                    if not already:
                        encoded_id = urllib.parse.quote(str(found["id"]), safe="")
                        updated = supabase_request(
                            f"/rsvp_guests?id=eq.{encoded_id}",
                            method="PATCH",
                            extra_headers={"Prefer": "return=representation"},
                            body={"checked_in": True, "checked_in_at": now_iso_wib()},
                        )
                        if isinstance(updated, list) and updated:
                            found = updated[0]
                    all_rows = supabase_request("/rsvp_guests?select=*&order=created_at.desc") or []
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "alreadyCheckedIn": already,
                            "guest": map_admin_guest(found),
                            "guests": [map_admin_guest(r) for r in all_rows],
                        },
                    )
                else:
                    with DATA_LOCK:
                        entries = load_entries()
                        found = next(
                            (x for x in entries if str(x.get("ticketCode", "")).upper() == ticket_code),
                            None,
                        )
                        if not found:
                            self._send_json(404, {"error": f"Data tamu dengan kode {ticket_code} tidak ditemukan."})
                            return
                        already = bool(found.get("checkedIn", False))
                        if not already:
                            found["checkedIn"] = True
                            found["checkedInAt"] = now_iso_wib()
                            save_entries(entries)
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "alreadyCheckedIn": already,
                            "guest": map_admin_guest(found),
                            "guests": [map_admin_guest(r) for r in entries],
                        },
                    )
            except Exception as e:
                self._send_json(500, {"error": str(e)})
            return

        self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    os.chdir(BASE_DIR)
    mode = "SUPABASE" if USE_SUPABASE else "LOCAL JSON"
    server = ThreadingHTTPServer(("0.0.0.0", PORT), InvitationHandler)
    print(f"Serving invitation at http://localhost:{PORT} [Mode: {mode}]")
    server.serve_forever()
