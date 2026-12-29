"""Local desktop launcher for Xingjian. Only serves the packaged static site."""
from __future__ import annotations

import base64
import html
import io
import ipaddress
import json
import os
import secrets
import socket
import subprocess
import sys
import threading
import time
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

import segno

ROOT = Path(__file__).resolve().parent
WEB = zipfile.ZipFile(ROOT / "app.zip")
TEMPLATE = (ROOT / "panel.html").read_text(encoding="utf-8")
MIME = {
    ".js": "text/javascript; charset=utf-8", ".html": "text/html; charset=utf-8",
    ".json": "application/json", ".webmanifest": "application/manifest+json",
    ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
    ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml",
}
ASSETS = {name for name in WEB.namelist() if Path(name).suffix in MIME}
assert "index.html" in ASSETS
PRIVATE = tuple(ipaddress.ip_network(n) for n in ("10.0.0.0/8","172.16.0.0/12","192.168.0.0/16"))
LOCAL = "127.0.0.1"
BASE_PORT = 32117
LIFETIME = 8 * 3600
csrf = secrets.token_urlsafe(24)
lock = threading.RLock()
active = None
allowed = {}


def private(ip):
    return any(ip in subnet for subnet in PRIVATE)


def adapters():
    """Read active local IPv4 addresses. No HTTP requests or system changes."""
    choices = {}
    if sys.platform == "win32":
        cmd = """
$ErrorActionPreference = 'Stop'
$defaultIds = @(Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue |
                Select-Object -ExpandProperty InterfaceIndex)
$addresses = @(Get-NetIPAddress -AddressFamily IPv4 -AddressState Preferred |
  Where-Object { $_.InterfaceIndex -in $defaultIds } |
  Select-Object -Property IPAddress,PrefixLength)
ConvertTo-Json -InputObject $addresses -Compress
"""
        try:
            shell = Path(os.getenv("SystemRoot", "C:/Windows")) / "System32/WindowsPowerShell/v1.0/powershell.exe"
            out = subprocess.run([str(shell), "-NoProfile", "-NonInteractive", "-Command", cmd],
                                 stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=9, check=True,
                                 creationflags=subprocess.CREATE_NO_WINDOW)
            for row in json.loads(out.stdout.decode("utf-8-sig")) or []:
                info = ipaddress.IPv4Interface(f"{row['IPAddress']}/{row['PrefixLength']}")
                if private(info.ip) and info.network.prefixlen < 32:
                    choices[str(info.ip)] = info.network
        except (OSError, ValueError, KeyError, subprocess.SubprocessError):
            pass
    if not choices:
        try:
            for entry in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET, socket.SOCK_STREAM):
                addr = entry[4][0]
                if private(ipaddress.ip_address(addr)):
                    choices[addr] = ipaddress.ip_network(addr + "/24", strict=False)
        except OSError:
            pass
    return choices


def make_qr(url):
    data = io.BytesIO()
    segno.make(url, error="m", micro=False).save(
        data, kind="png", scale=10, border=4, dark="#0c1424", light="#ffffff")
    return "data:image/png;base64," + base64.b64encode(data.getvalue()).decode("ascii")


def accessible(ip, subnet):
    addr = ipaddress.ip_address(ip)
    return addr in subnet and (private(addr) or addr.is_loopback and subnet.network_address.is_loopback)


class SiteServer(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 32
    allow_reuse_address = os.name != "nt"

    def __init__(self, addr, port, net=None):
        self.is_panel = net is None
        self.subnet = net
        self.path_prefix = "/app/" if self.is_panel else "/s/" + secrets.token_urlsafe(18) + "/"
        self.expires = 0 if self.is_panel else time.monotonic() + LIFETIME
        super().__init__((addr, port), Handler)
        self.host = f"{addr}:{self.server_port}"
        self.origin = "http://" + self.host
        self.link = self.origin + self.path_prefix

    def verify_request(self, request, client_address):
        request.settimeout(12)
        if self.is_panel:
            return client_address[0] == LOCAL
        return time.monotonic() < self.expires and accessible(client_address[0], self.subnet)

    def handle_error(self, request, client_address):
        # Clients cancel parallel asset requests while navigating.
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            print("有一项静态资源未载入，刷新页面即可重试。", flush=True)


def create_server(addr, subnet=None):
    try:
        return SiteServer(addr, BASE_PORT, subnet)
    except OSError:
        return SiteServer(addr, 0, subnet)


def start_in_thread(server):
    threading.Thread(target=server.serve_forever, daemon=True).start()


def stop_share():
    global active
    with lock:
        if active is not None:
            old, active = active, None
            old.expires = 0
            old.shutdown()
            old.server_close()


def open_share(ip):
    global active
    with lock:
        if ip not in allowed:
            raise ValueError("选取的网卡已变化，请重新启动程序。")
        if active and active.server_address[0] == ip and active.expires > time.monotonic():
            return
        stop_share()
        server = create_server(ip, allowed[ip])
        start_in_thread(server)
        active = server


def render_panel(message=""):
    with lock:
        values = {
            "message": html.escape(message),
            "nonce": csrf,
            "addresses": "".join(
                f'<option value="{ip}">{ip}</option>' for ip in allowed),
            "mode": "live" if active else ("ready" if allowed else "offline"),
            "expiry": "",
            "link": "",
            "qr": "",
        }
        if active:
            expiry = time.time() + max(0, active.expires - time.monotonic())
            values["expiry"] = time.strftime("%m 月 %d 日 %H:%M", time.localtime(expiry))
            values["link"] = html.escape(active.link)
            values["qr"] = make_qr(active.link)
        page = TEMPLATE
        for key, value in values.items():
            page = page.replace("[[" + key + "]]", value)
        return page.encode("utf-8")

class Handler(BaseHTTPRequestHandler):
    server_version = "Xingjian"
    sys_version = ""
    protocol_version = "HTTP/1.0"

    def log_message(self, fmt, *args):
        pass  # Never log QR links, navigation or browser information.

    def reply(self, code, data=b"", kind="text/plain; charset=utf-8", *, panel=False, redirect=False):
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "same-origin" if panel else "no-referrer")
        self.send_header("Cache-Control", "no-store" if panel or code != 200 else "private, no-cache")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        if panel:
            self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
        if redirect:
            self.send_header("Location", "/")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def valid_host(self):
        return self.headers.get("Host") == self.server.host

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if not self.valid_host():
            return self.reply(403)
        path = urlsplit(self.path).path
        if self.server.is_panel and path == "/":
            return self.reply(200, render_panel(), MIME[".html"], panel=True)
        if not path.startswith(self.server.path_prefix):
            return self.reply(404)
        filename = unquote(path[len(self.server.path_prefix):]) or "index.html"
        if filename not in ASSETS:
            return self.reply(404)
        self.reply(200, WEB.read(filename), MIME[Path(filename).suffix])

    def do_POST(self):
        if not (self.server.is_panel and self.valid_host() and self.path in ("/start", "/stop") and
                (self.headers.get("Origin") == self.server.origin or
                 (self.headers.get("Origin") in (None, "null") and self.headers.get("Sec-Fetch-Site") == "same-origin")) and
                self.headers.get_content_type() == "application/x-www-form-urlencoded"):
            return self.reply(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 512:
                return self.reply(400)
            form = parse_qs(self.rfile.read(size).decode("ascii"), max_num_fields=4)
            if not secrets.compare_digest(form.get("nonce", [""])[0].encode(), csrf.encode()):
                return self.reply(403)
            if self.path == "/stop":
                stop_share()
            else:
                open_share(form.get("ip", [""])[0])
        except (TypeError, ValueError, OSError):
            msg = "网卡不可用或地址已变化。请检查 Wi-Fi 连接，重启启动器再试。"
            return self.reply(409, render_panel(msg), MIME[".html"], panel=True)
        return self.reply(303, panel=True, redirect=True)


def run(find_adapters=adapters, show=True, signal_file=None):
    global allowed
    print("正在查找本机网络，尚未开启手机访问…", flush=True)
    allowed = find_adapters()
    desktop = create_server(LOCAL)
    start_in_thread(desktop)
    address = desktop.origin + "/"
    print("星笺控制页", address, flush=True)
    print("请保留此窗口。按 Ctrl+C 或关闭本窗口，即可结束本地访问。", flush=True)
    if show:
        try:
            webbrowser.open(address)
        except (OSError, webbrowser.Error):
            pass
    try:
        while signal_file is None or not signal_file.exists():
            time.sleep(0.5)
            if active and time.monotonic() >= active.expires:
                stop_share()
    except KeyboardInterrupt:
        pass
    finally:
        stop_share()
        desktop.shutdown()
        desktop.server_close()
        WEB.close()


if __name__ == "__main__":
    run()
