// Visit logger (see /privacy/).
// - Records every page view: page, time, referring site (domain only),
//   shortened IP and approximate location (added by Cloudflare). No cookies.
// - Skips known bots and automated browsers.
// - Opt out on this browser: add ?notrack to any URL. Opt back in: ?track
(function () {
  var ENDPOINT = "https://mfk-relay.mfkrky.workers.dev/v";

  try {
    var nav = window.navigator || {};
    if (nav.webdriver) return;
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|embedly|monitor/i.test(nav.userAgent || "")) return;

    var store = null;
    try { store = window.localStorage; } catch (e) { store = null; }
    var params = new URLSearchParams(window.location.search);
    if (params.has("notrack")) { try { store && store.setItem("mfk-notrack", "1"); } catch (e) {} return; }
    if (params.has("track")) { try { store && store.removeItem("mfk-notrack"); } catch (e) {} }
    try { if (store && store.getItem("mfk-notrack") === "1") return; } catch (e) {}

    var referrer = "direct";
    if (document.referrer) {
      try {
        var r = new URL(document.referrer);
        referrer = r.origin === window.location.origin ? "internal" : r.origin + "/";
      } catch (e) { referrer = "unknown"; }
    }

    var data = JSON.stringify({
      page: String(window.location.pathname || "/").slice(0, 120),
      referrer: referrer.slice(0, 200)
    });

    var sent = false;
    try { if (nav.sendBeacon) sent = nav.sendBeacon(ENDPOINT, data); } catch (e) { sent = false; }
    if (!sent) {
      fetch(ENDPOINT, { method: "POST", body: data, credentials: "omit", keepalive: true }).catch(function () {});
    }
  } catch (e) { /* never break the page */ }
})();
