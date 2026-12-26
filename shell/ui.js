/* NH.ui — tiny DOM helpers shared by every screen. */
(function () {
  window.NH = window.NH || {};

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  var toastTimer = null;
  function toast(msg, kind) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.className = "toast" + (kind ? " " + kind : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = "toast hidden"; }, 2400);
  }

  var lastDialog = null;

  function dialog(opts) {
    var wrap = el("div", { class: "dialog-wrap" });
    var err = el("div", { class: "err" });
    var extra = opts.body ? (Array.isArray(opts.body) ? opts.body : [opts.body]) : [];
    var kids = [
      el("h3", { text: opts.title }),
      el("div", { class: "body" }, (opts.fields || []).concat(extra).concat([err]))
    ];
    /* A dialog whose own buttons are the only choices gets no foot at all. */
    if (!opts.noFoot) {
      kids.push(el("div", { class: "foot" }, opts.hideFoot ? [
        el("button", { class: "btn", text: opts.closeLabel || "تمام", onclick: close })
      ] : [
        el("button", { class: "btn primary", text: opts.okLabel || "موافق", onclick: submit }),
        el("button", { class: "btn", text: "إلغاء", onclick: close })
      ]));
    }
    var dlg = el("div", { class: "dialog" }, kids);
    wrap.appendChild(dlg);
    document.body.appendChild(wrap);
    function close() { wrap.remove(); }
    function submit() {
      var r = opts.onOk ? opts.onOk() : null;
      if (r && r.ok === false) { err.textContent = r.error || "حصلت مشكلة."; return; }
      close();
      if (opts.after) opts.after(r);
    }
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    lastDialog = { close: close, el: dlg };
    return lastDialog;
  }

  function field(label, input) {
    return el("div", { class: "field" }, [el("label", { text: label }), input]);
  }

  document.addEventListener("pointerdown", function () {
    var t = document.getElementById("toast");
    if (t && !t.classList.contains("hidden")) { t.className = "toast hidden"; clearTimeout(toastTimer); }
  }, true);

  NH.ui = {
    el: el, toast: toast, dialog: dialog, field: field,
    closeDialog: function () { if (lastDialog) { lastDialog.close(); lastDialog = null; } }
  };
})();
