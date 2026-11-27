# LED Weather Widget

A small, fast weather widget for digital signage: an LG webOS screen or an LED wall that
shows the **day, time, current weather and a 3-day forecast**. It is plain HTML, CSS and JavaScript
(ES5, no libraries), so it also runs on old webOS players.

A tiny Python server fetches the weather once an hour and puts it **inside the page**, so the screens
open it instantly and never call the weather API themselves.

![LED widget: sunny, rain, snow, storm](docs/images/led-overview.png)

*Screenshots use sample data. The LED layout is designed for a 390 x 500 zone and scales to any size.*

Landscape widget for big screens:

![Landscape widget](docs/images/landscape.png)

## Features

- **Two widgets**: `web/index_led.html` (vertical, LED-optimised) and `web/index.html` (landscape, big screens).
- **Fits any zone size**: set `BASE_W` / `BASE_H` in `web/led.js` and the layout scales to the real size.
- **LED-friendly look**: pure black background, bold text, flat colours, no glow or gradients, stepped animations.
- **Animated icons made with CSS only** (sun, partly cloudy, cloud, rain, snow, storm, fog). No images.
- **One request per hour** to the weather API for all screens together (`REFRESH` in `server/server.py`).
- **Fast**: the weather is embedded in the page, so there is no waiting for a network request.
- Works behind a router with port forwarding (for example together with the LG SuperSign CMS).

## How it works

```
Open-Meteo API  --(1 request / hour)-->  server/server.py  -->  screens (LG webOS, LED wall)
                                          serves web/*.html,        open  http://<server>:8081/led
                                          embeds window.WX_DATA
```

1. `server.py` requests the forecast from [Open-Meteo](https://open-meteo.com/) every `REFRESH` seconds.
2. When a screen opens a page, the server adds `<script>window.WX_DATA = {...}</script>` before `</head>`.
3. `led.js` draws the widget from `WX_DATA`. If it is missing, it asks the same server at `/api`.
   The page never talks to Open-Meteo directly.

## Quick start

Requires Python 3.6+ (standard library only).

```bash
git clone https://github.com/<your-user>/led-weather-widget.git
cd led-weather-widget/server
python server.py
```

Open in a browser:

| URL | Widget |
|-----|--------|
| `http://localhost:8081/led` | Vertical LED widget |
| `http://localhost:8081/` | Landscape widget |
| `http://localhost:8081/api` | Raw weather data (JSON) |
| `http://localhost:8081/led?debug` | LED widget + the size the player gives the page |

## Configuration

Settings are at the top of [`server/server.py`](server/server.py):

```python
LATITUDE  = 37.9353          # place of the weather
LONGITUDE = 23.6790
TIMEZONE  = "Europe/Athens"  # e.g. "Europe/Moscow"
REFRESH   = 3600             # seconds between Open-Meteo requests (3600 = 24 per day)
```

Restart the server after changing it. The size of the widget zone is set in [`web/led.js`](web/led.js):

```javascript
var BASE_W = 390;   // zone width
var BASE_H = 500;   // zone height
```

Font sizes, colours and the height of the three sections are in [`web/led.css`](web/led.css).

## Use with a screen or the LG SuperSign CMS

Add the page as web / URL content, for example `http://<server-ip>:8081/led`.
To reach the server from another network, forward port **8081** on the router that the server PC is behind.

Notes:

- Old webOS players may not support modern HTTPS, so the pages use plain `http://`.
- The server has **no login**. It only serves the `web` folder and the weather JSON, and keeps `server.py` outside of it.
  Expose it to the internet only if you are comfortable with that.
- To make a screen reload changed files, change the URL a little (`.../led?v=2`).

## Project layout

```
server/server.py      weather server
web/index_led.html    LED widget (structure)
web/led.css           LED widget (look and icons)
web/led.js            LED widget (logic)
web/index.html        landscape widget (single file)
docs/                 notes (Greek), code walkthrough notebook, images
```

The `docs/` folder also has a **Jupyter notebook** that explains every part of the code
(open it in VS Code with the Jupyter extension) and Greek notes about the whole setup.

## Weather data

Weather data by [Open-Meteo.com](https://open-meteo.com/), licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The free Open-Meteo API is for **non-commercial use** (fewer than 10,000 calls per day).
For commercial use, see the [Open-Meteo pricing](https://open-meteo.com/en/pricing).

## License

No license has been chosen yet. Add a `LICENSE` file before sharing the code (for example MIT).
