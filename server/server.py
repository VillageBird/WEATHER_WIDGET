"""
Weather server for the signage widgets (LG webOS screens, LED wall).

* Fetches the weather from Open-Meteo ONE time every REFRESH seconds (for all screens together).
* Serves the html/css/js files of the "web" folder.
* For every .html page it embeds the weather inside the page (window.WX_DATA),
  so the screens need no extra request and the page appears instantly.
* /api returns the same weather as JSON (fallback for the pages).

Run:   python server.py
Open:  http://localhost:8081/led        (LED widget, 256x500 style)
       http://localhost:8081/           (landscape widget)
"""
import http.server, urllib.request, threading, time, os, json

# ---------------- SETTINGS ----------------
PORT = 8081

# folder with index.html, index_led.html, led.css, led.js
# (default: the "web" folder next to the "server" folder; or set the WEATHER_ROOT variable)
ROOT = os.path.abspath(
    os.environ.get("WEATHER_ROOT")
    or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web")
)

LATITUDE  = 37.9353          # Flisvos Marina, Palaio Faliro, Athens
LONGITUDE = 23.6790
TIMEZONE  = "Europe/Athens"  # e.g. "Europe/Moscow" for another city

REFRESH = 3600               # seconds between Open-Meteo requests (3600 = 24 requests/day)
# ------------------------------------------

URL = ("https://api.open-meteo.com/v1/forecast"
       "?latitude={lat}&longitude={lon}"
       "&current=temperature_2m,weather_code"
       "&daily=weather_code,temperature_2m_max,temperature_2m_min"
       "&forecast_days=4&temperature_unit=celsius&timezone={tz}"
       ).format(lat=LATITUDE, lon=LONGITUDE, tz=TIMEZONE.replace("/", "%2F"))

# URL path -> html file inside ROOT (weather data is injected into these pages)
PAGES = {
    "/":                "index.html",
    "/index.html":      "index.html",
    "/led":             "index_led.html",
    "/led/":            "index_led.html",
    "/index_led.html":  "index_led.html",
}

latest = {"t": 0, "body": None}


def find_html(wanted):
    """real file name in ROOT that matches 'wanted' ignoring upper/lower case (or None)"""
    try:
        for name in os.listdir(ROOT):
            if name.lower() == wanted.lower() and name.lower().endswith(".html"):
                return name
    except OSError:
        pass
    return None


def refresh_loop():
    while True:
        try:
            body = urllib.request.urlopen(URL, timeout=15).read()
            json.loads(body)                 # make sure it is valid JSON
            latest["body"] = body
            latest["t"] = time.time()
            print("weather updated", time.strftime("%H:%M:%S"))
            time.sleep(REFRESH)
        except Exception as e:
            print("weather update failed:", e)
            time.sleep(60)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map)
    extensions_map[".js"]  = "application/javascript; charset=utf-8"
    extensions_map[".css"] = "text/css; charset=utf-8"

    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        # static files (css/js/...): the screen asks "changed?" each time (cheap 304), so edits show up
        if not getattr(self, "_cc", False):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def reply(self, body, ctype):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._cc = True
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]

        if path == "/api":
            if latest["body"]:
                self.reply(latest["body"], "application/json")
            else:
                self.send_error(503)
            return

        # which html page is this? (not case sensitive: /index_LED.html == /index_led.html)
        page = PAGES.get(path.lower())
        if page is None and path.lower().endswith(".html"):
            page = find_html(os.path.basename(path))   # any other .html in ROOT also gets the weather

        if page:
            try:
                with open(os.path.join(ROOT, page), "rb") as f:
                    html = f.read()
            except OSError:
                self.send_error(404)
                return
            if latest["body"]:
                # put the weather directly inside the page (before any other script runs)
                inject = b"<script>window.WX_DATA=" + latest["body"] + b";</script>\n"
                if b"</head>" in html:
                    html = html.replace(b"</head>", inject + b"</head>", 1)
                else:
                    html = html.replace(b"<script", inject + b"<script", 1)
            self.reply(html, "text/html; charset=utf-8")
            return

        super().do_GET()


if __name__ == "__main__":
    threading.Thread(target=refresh_loop, daemon=True).start()
    http.server.ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
