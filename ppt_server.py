"""
PPT Remote - Laptop Server
Run this on your laptop BEFORE using the mobile app.

Requirements:
    pip install pynput

Usage:
    python ppt_server.py

Then open  http://<YOUR-IP>:8000  on your phone browser.
"""

from http.server import BaseHTTPRequestHandler, HTTPServer
from pynput.keyboard import Key, Controller
import json, socket, os, base64

PORT = 8000
keyboard = Controller()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MANIFEST = json.dumps({
    "name": "YIT Inauguration Remote",
    "short_name": "YIT Remote",
    "description": "Yenepoya Institute of Technology Inauguration Remote Control",
    "start_url": "/",
    "display": "standalone",
    "orientation": "portrait",
    "background_color": "#0A0F1E",
    "theme_color": "#F59E0B",
    "icons": [
        {"src": "/icon.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
        {"src": "/icon.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}
    ]
})

# Minimal 1x1 gold PNG as placeholder icon (base64)
ICON_PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhQGAWjR9awAAAABJRU5ErkJggg=="
)

SW_JS = """const CACHE='yit-v2';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=='yit-v2').map(k=>caches.delete(k)))).then(()=>caches.open(CACHE).then(c=>c.add('/'))))});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))});
"""

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except:
        return "127.0.0.1"
    finally:
        s.close()


class Handler(BaseHTTPRequestHandler):

    def log_message(self, fmt, *args):
        print(f"  [{self.address_string()}] {fmt % args}")

    def send_json(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def send_html(self, path):
        try:
            with open(path, "rb") as f:
                body = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
            self._cors()
            self.end_headers()
            self.wfile.write(body)
        except FileNotFoundError:
            self.send_json(404, {"error": "webapp.html not found"})

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(200)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path in ('/', '/index.html'):
            self.send_html(os.path.join(BASE_DIR, 'webapp.html'))
        elif self.path == '/manifest.json':
            body = MANIFEST.encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/manifest+json')
            self.send_header('Content-Length', str(len(body)))
            self._cors()
            self.end_headers()
            self.wfile.write(body)
        elif self.path == '/sw.js':
            body = SW_JS.encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/javascript')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Service-Worker-Allowed', '/')
            self._cors()
            self.end_headers()
            self.wfile.write(body)
        elif self.path == '/icon.png':
            self.send_response(200)
            self.send_header('Content-Type', 'image/png')
            self.send_header('Content-Length', str(len(ICON_PNG)))
            self.end_headers()
            self.wfile.write(ICON_PNG)
        elif self.path == '/ping':
            self.send_json(200, {'status': 'ok'})
        else:
            self.send_json(404, {'error': 'Not found'})

    def do_POST(self):
        if self.path == "/next":
            keyboard.press(Key.right)
            keyboard.release(Key.right)
            print("  >> Next slide")
            self.send_json(200, {"action": "next", "status": "ok"})
        elif self.path == "/prev":
            keyboard.press(Key.left)
            keyboard.release(Key.left)
            print("  << Prev slide")
            self.send_json(200, {"action": "prev", "status": "ok"})
        else:
            self.send_json(404, {"error": "Unknown"})


if __name__ == "__main__":
    ip = get_local_ip()
    print()
    print("=" * 52)
    print("   YENEPOYA INSTITUTE OF TECHNOLOGY")
    print("   PowerPoint Remote Server")
    print("=" * 52)
    print(f"   Laptop IP : {ip}")
    print(f"   Port      : {PORT}")
    print("-" * 52)
    print(f"   Open on phone browser:")
    print(f"   http://{ip}:{PORT}")
    print("=" * 52)
    print("   Waiting for commands... (Ctrl+C to stop)")
    print()

    server = HTTPServer(("0.0.0.0", PORT), Handler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  Server stopped.")
        server.server_close()
