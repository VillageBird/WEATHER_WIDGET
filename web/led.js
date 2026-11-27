var BASE_W = 390;
var BASE_H = 500;

function applyInnerScale() { /* not needed in this layout */ }

function fitToScreen() {
    var w = window.innerWidth  || document.documentElement.clientWidth;
    var h = window.innerHeight || document.documentElement.clientHeight;

    var sc = Math.min(w / BASE_W, h / BASE_H);
    var W  = w / sc;
    var H  = h / sc;

    var el = document.getElementById("widget");
    el.style.width  = W + "px";
    el.style.height = H + "px";
    el.style.webkitTransform = "scale(" + sc + ")";
    el.style.transform       = "scale(" + sc + ")";

    if (location.search.indexOf("debug") !== -1) {
        document.getElementById("status").innerHTML =
            w + "x" + h + " dpr" + (window.devicePixelRatio || 1) + " k" + sc.toFixed(2);
    }
}

fitToScreen();
window.onresize = fitToScreen;

/* =====================================
   HELPERS
===================================== */

function twoDigits(number) {
    if (number < 10) {
        return "0" + number;
    }
    return number;
}

var DAYS = ["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];

var MONTHS = ["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου",
              "Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"];


/* =====================================
   CLOCK + DATE (from the player)
===================================== */

function updateClock() {

    var now = new Date();

    document.getElementById("time").innerHTML =
        twoDigits(now.getHours()) + ":" + twoDigits(now.getMinutes());

    document.getElementById("day").innerHTML =
        DAYS[now.getDay()];

    document.getElementById("date").innerHTML =
        now.getDate() + " " + MONTHS[now.getMonth()];
}

updateClock();
setInterval(updateClock, 1000);


/* =====================================
   WEATHER ANIMATION MARKUP
===================================== */

function animInner(code) {

    /* CLEAR SKY */

    if (code === 0) {

        var rays = '';

        for (var i = 0; i < 12; i++) {
            rays += '<div class="ray' + (i % 2 ? ' s' : '') + '" ' +
                    'style="-webkit-transform:rotate(' + (i * 30) + 'deg);' +
                    'transform:rotate(' + (i * 30) + 'deg)"></div>';
        }

        return '<div class="sun">' +
                   '<div class="sunGlow"></div>' +
                   '<div class="sunRays">' + rays + '</div>' +
                   '<div class="sunCore"></div>' +
               '</div>';
    }

    if (code === 1 || code === 2) {
        return '<div class="partly">' +
                   '<div class="sunSmall"></div>' +
                   '<div class="cloudSmall"></div>' +
               '</div>';
    }

    if (code === 3) {
        return '<div class="cloud"></div>';
    }

    if (code === 45 || code === 48) {
        return '<div class="fog">' +
                   '<div class="fogLine"></div>' +
                   '<div class="fogLine"></div>' +
                   '<div class="fogLine"></div>' +
               '</div>';
    }

    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
        return '<div class="rain">' +
                   '<div class="rainCloud"></div>' +
                   '<div class="drop drop1"></div>' +
                   '<div class="drop drop2"></div>' +
                   '<div class="drop drop3"></div>' +
               '</div>';
    }

    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
        return '<div class="snow">' +
                   '<div class="snowCloud"></div>' +
                   '<div class="flake flake1">&#10022;</div>' +
                   '<div class="flake flake2">&#10022;</div>' +
                   '<div class="flake flake3">&#10022;</div>' +
               '</div>';
    }

    if (code >= 95) {
        return '<div class="storm">' +
                   '<div class="stormCloud"></div>' +
                   '<div class="lightning"></div>' +
               '</div>';
    }

    return '<div class="cloud"></div>';
}

function animHTML(code, size) {
    return '<div class="holder ' + size + '">' +
               '<div class="stage">' + animInner(code) + '</div>' +
           '</div>';
}


/* =====================================
   OPEN-METEO
===================================== */

/* The PC server fetches the weather from Open-Meteo (one request every few minutes)
   and embeds it directly into this page (window.WX_DATA).
   This page NEVER calls Open-Meteo itself: if the data is missing it only asks
   the same server (/api), which answers from its own copy. */

var API_URLS  = [
    "/api"
];

var CACHE_KEY = "wx_cache_v1";
var META_KEY  = "wx_meta_v1";
var MAX_AGE   = 30 * 60 * 1000;   /* new request only if data older than 30 min */

function todayKey() {
    var n = new Date();
    return n.getFullYear() + "-" + n.getMonth() + "-" + n.getDate();
}

function render(data) {

    var cur   = data.current;
    var daily = data.daily;

    /* CURRENT ANIMATION + TEMPERATURE */

    document.getElementById("mainAnim").innerHTML =
        animHTML(cur.weather_code, "big");

    document.getElementById("temperature").innerHTML =
        Math.round(cur.temperature_2m) + "\u00B0C";

    /* TODAY RANGE (index 0) */

    document.getElementById("range").innerHTML =
        '<span class="mn">' + Math.round(daily.temperature_2m_min[0]) + "\u00B0</span> / " +
        '<span class="mx">' + Math.round(daily.temperature_2m_max[0]) + "\u00B0</span>";

    /* NEXT 3 DAYS (index 1, 2, 3) */

    var html = "";

    for (var i = 1; i <= 3; i++) {

        var parts = daily.time[i].split("-");

        var d = new Date(
            parseInt(parts[0], 10),
            parseInt(parts[1], 10) - 1,
            parseInt(parts[2], 10)
        );

        var name = DAYS[d.getDay()].substring(0, 3);

        html +=
            '<div class="fday">' +
                '<div class="fname">' + name + '</div>' +
                animHTML(daily.weather_code[i], "small") +
                '<div class="frange">' +
                    '<div class="mx">' + Math.round(daily.temperature_2m_max[i]) + "\u00B0</div>" +
                    '<div class="mn">' + Math.round(daily.temperature_2m_min[i]) + "\u00B0</div>" +
                '</div>' +
            '</div>';
    }

    document.getElementById("forecast").innerHTML = html;
    applyInnerScale();
}

/* show the last known data instantly.
   returns true only if the data is still fresh (same day, < MAX_AGE) */

function loadCache() {
    try {
        var raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
            render(JSON.parse(raw));
            var meta = JSON.parse(localStorage.getItem(META_KEY) || "null");
            return !!(meta &&
                      meta.day === todayKey() &&
                      (new Date().getTime() - meta.t) < MAX_AGE);
        }
    } catch (e) {}
    return false;
}

function getWeather(attempt) {

    attempt = attempt || 0;

    function fail(msg) {
        document.getElementById("status").innerHTML = msg + " [" + (attempt + 1) + "/" + API_URLS.length + "]";
        if (attempt + 1 < API_URLS.length) {
            getWeather(attempt + 1);
        } else {
            setTimeout(function() { getWeather(0); }, 30000);
        }
    }

    var xhr = new XMLHttpRequest();

    /* the server decides the place (see server.py), so no coordinates here */
    var url = API_URLS[attempt] + "?_=" + new Date().getTime();

    xhr.open("GET", url, true);
    xhr.timeout = 8000;

    xhr.onload = function() {

        if (xhr.status >= 200 && xhr.status < 300) {

            try {

                var data = JSON.parse(xhr.responseText);

                render(data);

                try {
                    localStorage.setItem(CACHE_KEY, xhr.responseText);
                    localStorage.setItem(META_KEY, JSON.stringify({ t: new Date().getTime(), day: todayKey() }));
                } catch (e) {}

                document.getElementById("status").innerHTML = "";

            }

            catch (error) {
                fail("Weather data error");
            }

        }

        else {
            fail("HTTP ERROR " + xhr.status);
        }
    };

    xhr.onerror = function() {
        fail("Connection error");
    };

    xhr.ontimeout = function() {
        fail("Connection timeout");
    };

    xhr.send();
}


/* =====================================
   START + UPDATE EVERY 1 HOUR
===================================== */

if (window.WX_DATA) {
    /* normal case: the server put the weather inside the page */
    try { render(window.WX_DATA); }
    catch (e) { loadCache(); getWeather(0); }
} else {
    /* no embedded data: show the last known data at once, then ALWAYS ask our own
       server for the newest (/api is local, it does not call Open-Meteo) */
    loadCache();
    getWeather(0);
}

setInterval(function() { getWeather(0); }, 3600000);


/* =====================================
   REFRESH WHEN THE DAY CHANGES (00:00)
===================================== */

var lastDay = new Date().getDate();

setInterval(function() {

    var d = new Date().getDate();

    if (d !== lastDay) {
        lastDay = d;
        getWeather();
    }

}, 1000);
