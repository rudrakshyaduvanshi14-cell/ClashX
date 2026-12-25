(function () {
  var C = window.CFG || {}, K = "cx_auth";
  function get() { try { return JSON.parse(localStorage.getItem(K)); } catch (e) { return null; } }
  function set(s) { try { s ? localStorage.setItem(K, JSON.stringify(s)) : localStorage.removeItem(K); } catch (e) {} }
  function clear() { set(null); try { localStorage.removeItem("mg_session"); } catch (e) {} }
  function call(path, body, token, method) {
    if (!C.url || !C.key) return Promise.reject(new Error("The app is not connected to the database yet."));
    var h = { apikey: C.key, "Content-Type": "application/json" };
    if (token) h.Authorization = "Bearer " + token;
    return fetch(C.url.replace(/\/$/, "") + path, { method: method || (body ? "POST" : "GET"), headers: h, body: body ? JSON.stringify(body) : undefined })
      .catch(function () { throw new Error("Network error. Try again."); })
      .then(function (r) {
        return r.text().then(function (t) {
          var d = {}; try { d = t ? JSON.parse(t) : {}; } catch (e) {}
          if (!r.ok) { var er = new Error(d.msg || d.error_description || d.message || "Something went wrong. Try again."); er.status = r.status; throw er; }
          return d;
        });
      });
  }
  function save(d) { set({ a: d.access_token, r: d.refresh_token, exp: Date.now() + d.expires_in * 1000 }); }
  window.Auth = {
    call: call,
    signIn: function (email, password) {
      return call("/auth/v1/token?grant_type=password", { email: email, password: password }).then(function (d) {
        save(d);
        return call("/rest/v1/profiles?select=*&id=eq." + d.user.id, null, d.access_token).then(function (rows) {
          var p = rows[0] || {};
          return { id: d.user.id, name: p.name || email, username: p.username || "", email: email, phone: p.phone || "" };
        });
      }).catch(function (e) { set(null); throw e; });
    },
    signUp: function (email, password, data) {
      return call("/auth/v1/signup?redirect_to=" + encodeURIComponent(location.origin + "/"), { email: email, password: password, data: data });
    },
    recover: function (email) { return call("/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + "/reset.html"), { email: email }); },
    signOut: function () { var s = get(); clear(); if (s) call("/auth/v1/logout", {}, s.a).catch(function () {}); },
    check: function (onOut) {
      var s = get();
      if (!s || s.exp - Date.now() > 60000) return Promise.resolve();
      return call("/auth/v1/token?grant_type=refresh_token", { refresh_token: s.r }).then(save).catch(function (e) { if (e.status) { clear(); onOut(); } });
    }
  };
  // keep login tokens from e-mail links out of the address bar and history
  if (/access_token=/.test(location.hash) && !/reset/.test(location.pathname)) history.replaceState(null, "", location.pathname);
  if (!get()) clear();
})();
