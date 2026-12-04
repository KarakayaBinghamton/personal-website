// Privacy-friendly visit logger (see /privacy/).
// - Skips bots, automated browsers, Do Not Track and Global Privacy Control.
// - Logs each page at most once per browser session.
// - Stores a shortened IP (last part removed), approximate location,
//   the referring site (domain only) and the page path. No cookies.
// - Opt out on this browser: add ?notrack to any URL. Opt back in: ?track
(function () {
  var LOG_URL = "https://script.google.com/macros/s/AKfycbyfSRj7HsNE4UnGs22eiPewhfKeukni35PJJzKdf_aM3tZSk9hBuP-nnr4IsRh2laZx7w/exec";
  var GEO_URL = "https://ipapi.co/json/";

  try {
    var nav = window.navigator || {};
    if (nav.webdriver) return;
    if (nav.doNotTrack === "1" || window.doNotTrack === "1" || nav.globalPrivacyControl === true) return;
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|embedly|monitor/i.test(nav.userAgent || "")) return;

    var store = null;
    try { store = window.localStorage; } catch (e) { store = null; }
    var params = new URLSearchParams(window.location.search);
    if (params.has("notrack")) { try { store && store.setItem("mfk-notrack", "1"); } catch (e) {} return; }
    if (params.has("track")) { try { store && store.removeItem("mfk-notrack"); } catch (e) {} }
    try { if (store && store.getItem("mfk-notrack") === "1") return; } catch (e) {}

    var seenKey = "mfk-seen:" + window.location.pathname;
    try {
      if (window.sessionStorage.getItem(seenKey)) return;
      window.sessionStorage.setItem(seenKey, "1");
    } catch (e) {}

    var referrer = "direct";
    if (document.referrer) {
      try {
        var r = new URL(document.referrer);
        referrer = r.origin === window.location.origin ? "internal" : r.origin + "/";
      } catch (e) { referrer = "unknown"; }
    }

    var shorten = function (ip) {
      if (!ip || typeof ip !== "string") return "";
      if (ip.indexOf(":") !== -1) return ip.split(":").slice(0, 3).join(":") + "::";
      var p = ip.split(".");
      return p.length === 4 ? p[0] + "." + p[1] + "." + p[2] + ".0" : "";
    };
    var clip = function (v, n) { return String(v || "").slice(0, n); };

    var send = function (geo) {
      geo = geo || {};
      var q = new URLSearchParams({
        ip: shorten(geo.ip),
        city: clip(geo.city, 80),
        region: clip(geo.region, 80),
        country: clip(geo.country_name, 80),
        isp: clip(geo.org, 120),
        referrer: clip(referrer, 200),
        page: clip(window.location.pathname, 120)
      });
      fetch(LOG_URL + "?" + q.toString(), { mode: "no-cors", credentials: "omit", keepalive: true }).catch(function () {});
    };

    // Try each location provider in turn; log the visit even if all fail.
    var normalize = {
      "ipapi.co": function (d) {
        return d && d.ip && !d.error ? { ip: d.ip, city: d.city, region: d.region, country_name: d.country_name, org: d.org } : null;
      },
      "ipwho.is": function (d) {
        return d && d.success !== false && d.ip ? { ip: d.ip, city: d.city, region: d.region, country_name: d.country, org: d.connection && (d.connection.isp || d.connection.org) } : null;
      },
      "geojs.io": function (d) {
        return d && d.ip ? { ip: d.ip, city: d.city, region: d.region, country_name: d.country, org: d.organization_name } : null;
      }
    };
    var providers = [
      { url: "https://ipapi.co/json/", map: normalize["ipapi.co"] },
      { url: "https://ipwho.is/", map: normalize["ipwho.is"] },
      { url: "https://get.geojs.io/v1/ip/geo.json", map: normalize["geojs.io"] }
    ];
    var lookup = function (i) {
      if (i >= providers.length) { send({}); return; }
      var done = false;
      var next = function () { if (!done) { done = true; lookup(i + 1); } };
      var timer = setTimeout(next, 4000);
      fetch(providers[i].url, { credentials: "omit" })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (done) return;
          var geo = null;
          try { geo = providers[i].map(data); } catch (e) {}
          if (geo) { done = true; clearTimeout(timer); send(geo); }
          else { clearTimeout(timer); next(); }
        }, function () { clearTimeout(timer); next(); });
    };
    lookup(0);
  } catch (e) { /* never break the page */ }
})();
