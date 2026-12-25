// Raise APP_VERSION by 1 each time you upload a new version of the app.
var APP_VERSION = 1;
// Copies admin content into the app, and blocks old versions when the admin asks for an update.
(function () {
  var panel = /panel/.test(location.pathname);
  function gate(u) {
    var old = u && APP_VERSION < u.min, box = document.getElementById("upd");
    if (!old) { if (box) box.remove(); return; }
    if (box) return;
    box = document.createElement("div"); box.id = "upd"; box.setAttribute("role", "alertdialog");
    box.style.cssText = "position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;background:#120d1f;color:#fff;font:15px Outfit,system-ui,sans-serif";
    var h = document.createElement("h2"), p = document.createElement("p"), b = document.createElement("button");
    h.textContent = "Update needed"; p.textContent = u.msg || "Update the app to continue."; b.textContent = "Update"; b.type = "button";
    b.style.cssText = "min-height:48px;padding:0 32px;border:0;border-radius:999px;background:#8b5cf6;color:#fff;font:600 15px system-ui";
    b.onclick = function () { location.replace(location.pathname + "?u=" + Date.now()); };
    box.append(h, p, b); document.body.appendChild(box);
  }
  function sync() {
    if (panel) return;
    var s; try { s = JSON.parse(localStorage.getItem("cx_auth")); } catch (e) {}
    Auth.call("/rest/v1/content?select=*", null, s && s.a).then(function (rows) {
      var changed = false, up = null;
      rows.forEach(function (r) {
        if (r.key === "rw_update") { up = r.value; return; }
        var v = JSON.stringify(r.value);
        if (localStorage.getItem(r.key) !== v) { localStorage.setItem(r.key, v); changed = true; }
      });
      gate(up);
      if (changed) location.reload();
    }).catch(function () {});
  }
  var signIn = Auth.signIn;
  Auth.signIn = function (e, p) { return signIn(e, p).then(function (u) { setTimeout(sync, 800); return u; }); };
  addEventListener("DOMContentLoaded", function () { Auth.check(function () { location.reload(); }).then(sync); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) Auth.check(function () { location.reload(); }).then(sync); });
})();
