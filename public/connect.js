/* Work Office App install code for websites built elsewhere.
 * Counts visits without cookies and, when switched on, adds a small "Message us" button whose
 * messages arrive in the owner's Work Office App enquiries. No personal data is stored in the browser. */
(function () {
  "use strict";
  var me = document.currentScript;
  if (!me) return;
  var site = me.getAttribute("data-site") || "";
  if (!/^[0-9a-f-]{36}$/i.test(site) || window["__caspa_" + site]) return;
  window["__caspa_" + site] = true;
  var base;
  try { base = new URL(me.src).origin; } catch (e) { return; }

  // Text bodies avoid a CORS preflight; the server checks the Origin header against the website.
  function post(path, data, cb) {
    var body = JSON.stringify(data);
    if (!cb && navigator.sendBeacon) { try { if (navigator.sendBeacon(base + path, new Blob([body], { type: "text/plain" }))) return; } catch (e) {} }
    fetch(base + path, { method: "POST", body: body, headers: { "Content-Type": "text/plain" }, keepalive: !cb, credentials: "omit" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (cb) cb(r.ok, j); }); })
      .catch(function () { if (cb) cb(false, {}); });
  }

  var last = "";
  function hit() {
    var path = location.pathname || "/";
    if (path === last) return;
    var ref = last ? "" : document.referrer;
    last = path;
    post("/api/connect/hit", { siteId: site, path: path, referrer: ref });
  }
  hit();
  // Websites that change page without reloading (React, Vue...) still count each page.
  ["pushState", "replaceState"].forEach(function (k) {
    var orig = history[k];
    if (typeof orig !== "function") return;
    history[k] = function () { var r = orig.apply(this, arguments); setTimeout(hit, 0); return r; };
  });
  window.addEventListener("popstate", function () { setTimeout(hit, 0); });

  if (me.getAttribute("data-button") !== "on") return;

  function ready(fn) { if (document.body) fn(); else document.addEventListener("DOMContentLoaded", fn); }
  ready(function () {
    var label = (me.getAttribute("data-label") || "Message us").slice(0, 40);
    var host = document.createElement("div");
    host.setAttribute("data-caspa", "");
    document.body.appendChild(host);
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    root.innerHTML =
      '<style>' +
      ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
      '.b{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px;border:0;border-radius:999px;background:#111;color:#fff;font-size:15px;font-weight:600;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.22)}' +
      '.b:focus-visible,.x:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #7c6cf0;outline-offset:2px}' +
      '.p{position:fixed;right:20px;bottom:80px;z-index:2147483001;width:min(360px,calc(100vw - 40px));max-height:calc(100vh - 110px);overflow:auto;padding:20px;border-radius:18px;background:#fff;color:#111;box-shadow:0 18px 50px rgba(0,0,0,.25)}' +
      '.h{display:flex;justify-content:space-between;align-items:center;margin:0 0 12px}.t{margin:0;font-size:17px;font-weight:650}' +
      '.x{border:0;background:#f2f2f2;border-radius:999px;width:30px;height:30px;font-size:18px;line-height:1;cursor:pointer;color:#333}' +
      'label{display:block;margin:10px 0 4px;font-size:13px;color:#444}input,textarea{width:100%;padding:10px 12px;border:1px solid #d6d6d6;border-radius:10px;font-size:15px;color:#111;background:#fff}textarea{min-height:96px;resize:vertical}' +
      '.s{margin-top:14px;width:100%;height:44px;border:0;border-radius:12px;background:#111;color:#fff;font-size:15px;font-weight:600;cursor:pointer}.s[disabled]{opacity:.6}' +
      '.m{margin:10px 0 0;font-size:13px}.e{color:#b42318}.ok{font-size:15px;line-height:1.5;margin:4px 0 0}.hp{position:absolute;left:-9999px}' +
      '@media (prefers-color-scheme:dark){.p{background:#1d1d1f;color:#f5f5f5}label{color:#bbb}input,textarea{background:#2a2a2d;border-color:#444;color:#f5f5f5}.x{background:#333;color:#eee}.b,.s{background:#f5f5f5;color:#111}}' +
      '</style>' +
      '<button class="b" type="button" aria-expanded="false" aria-controls="cp"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span></span></button>' +
      '<div class="p" id="cp" role="dialog" aria-modal="false" aria-labelledby="ct" hidden><div class="h"><p class="t" id="ct"></p><button class="x" type="button" aria-label="Close">&times;</button></div>' +
      '<form novalidate><label for="cn">Your name</label><input id="cn" name="name" autocomplete="name" required maxlength="200">' +
      '<label for="ce">Email</label><input id="ce" name="email" type="email" autocomplete="email" required maxlength="254">' +
      '<label for="cf">Phone (optional)</label><input id="cf" name="phone" type="tel" autocomplete="tel" maxlength="50">' +
      '<label for="cm">Message</label><textarea id="cm" name="message" required maxlength="5000"></textarea>' +
      '<input class="hp" name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button class="s" type="submit">Send message</button><p class="m e" role="alert" hidden></p></form></div>';
    var btn = root.querySelector(".b"), panel = root.querySelector(".p"), form = root.querySelector("form"), err = root.querySelector(".e");
    btn.querySelector("span").textContent = label;
    root.querySelector(".t").textContent = label;
    function open(on) { panel.hidden = !on; btn.setAttribute("aria-expanded", on ? "true" : "false"); if (on) { var f = form && form.querySelector("input"); if (f) f.focus(); } else btn.focus(); }
    btn.addEventListener("click", function () { open(panel.hidden); });
    root.querySelector(".x").addEventListener("click", function () { open(false); });
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = {}; ["name", "email", "phone", "message", "company_website"].forEach(function (k) { d[k] = (form.elements[k].value || "").trim(); });
      if (!d.name || !d.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { err.textContent = "Please fill in your name, a valid email and a message."; err.hidden = false; return; }
      var send = form.querySelector(".s"); send.disabled = true; err.hidden = true;
      d.siteId = site; d.path = location.pathname || "/";
      post("/api/connect/enquiry", d, function (ok, j) {
        send.disabled = false;
        if (!ok) { err.textContent = (j && j.error) || "Your message couldn't be sent. Please try again."; err.hidden = false; return; }
        var done = document.createElement("p"); done.className = "ok"; done.setAttribute("role", "status");
        done.textContent = "Thank you, your message has been sent. We'll get back to you soon.";
        form.replaceWith(done);
      });
    });
  });
})();
