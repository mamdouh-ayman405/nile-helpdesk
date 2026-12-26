/* NH.case — the machine at the desk, opened by hand: screws, panel, cable,
   parts out of the box, panel back, power, and the boot log that tells the truth. */
(function () {
  window.NH = window.NH || {};
  var cur = null;
  var TURNS_TO_OPEN = 2;      // full turns on a screw before it drops out
  var stageEl, heldEl;

  function el(tag, attrs, kids) { return NH.ui.el(tag, attrs, kids); }
  function m() { return NH.play.machine(cur); }
  function toast(t, k) { NH.ui.toast(t, k); }

  /* ---------------- drag plumbing ---------------- */
  function startDrag(ev, opts) {
    ev.preventDefault();
    var sx = ev.clientX, sy = ev.clientY, ghost = null, moved = false;
    function move(e) {
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 6) {
        moved = true;
        if (opts.label) {
          ghost = el("div", { class: "rp-ghost", text: opts.label });
          document.body.appendChild(ghost);
        }
      }
      if (ghost) { ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px"; }
      if (opts.move) opts.move(dx, dy, e);
    }
    function up(e) {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (ghost) ghost.remove();
      if (opts.up) opts.up(e.clientX - sx, e.clientY - sy, e, moved);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  function dropTarget(x, y) {
    var n = document.elementFromPoint(x, y);
    while (n && n !== document.body) {
      if (n.dataset && n.dataset.slot) return { kind: "slot", slot: n.dataset.slot, el: n };
      if (n.id === "rp-tray") return { kind: "tray", el: n };
      if (n.dataset && n.dataset.hole !== undefined) return { kind: "hole", i: +n.dataset.hole, el: n };
      if (n.id === "rp-panel") return { kind: "panel", el: n };
      n = n.parentElement;
    }
    return { kind: "none" };
  }

  /* ---------------- panel + screws ---------------- */
  function screwEl(i) {
    var fitted = m().screws[i];
    var b = el("div", { class: "rp-screw" + (fitted ? "" : " gone"), "data-hole": i }, [
      el("div", { class: "rp-screw-head" })
    ]);
    b.dataset.hole = i;
    if (!fitted) return b;

    b.addEventListener("pointerdown", function (ev) {
      if (!m().panel) return;
      ev.preventDefault();
      var r = b.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var last = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      var turned = 0;
      var head = b.querySelector(".rp-screw-head");
      b.classList.add("turning");
      startDrag(ev, {
        move: function (dx, dy, e) {
          var a = Math.atan2(e.clientY - cy, e.clientX - cx);
          var d = a - last;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          turned += d;
          last = a;
          head.style.transform = "rotate(" + (turned * 57.3) + "deg)";
          b.classList.toggle("half", Math.abs(turned) >= Math.PI * TURNS_TO_OPEN / 2);
        },
        up: function () {
          b.classList.remove("turning", "half");
          if (Math.abs(turned) >= Math.PI * 2 * TURNS_TO_OPEN) {
            var res = NH.play.unscrew(cur, i);
            if (res.ok) { toast("البرغي في العلبة.", "good"); render(); }
            else toast(res.error, "bad");
          } else {
            head.style.transform = "";
            if (Math.abs(turned) > 0.2) toast("لسه. لف كمان شوية.", "");
          }
        }
      });
    });
    return b;
  }

  function panelView() {
    var m0 = m();
    var loose = m0.screws.filter(function (s) { return !s; }).length;
    var wrap = el("div", { class: "rp-panel", id: "rp-panel" }, [
      el("div", { class: "rp-panel-vent" }),
      el("div", { class: "rp-panel-brand", text: "NILE" })
    ]);
    wrap.style.backgroundImage = "url(" + NH.art.box("case_panel").url + ")";
    [0, 1, 2, 3].forEach(function (i) { wrap.appendChild(screwEl(i)); });

    wrap.addEventListener("pointerdown", function (ev) {
      if (m().panel === false) return;
      var hitScrew = ev.target.closest(".rp-screw");
      if (hitScrew && !hitScrew.classList.contains("gone")) return;
      if (m().screws.some(function (s) { return s; })) {
        toast("فيه براغي لسه. لفها الأول.", "bad");
        return;
      }
      startDrag(ev, {
        move: function (dx) {
          wrap.style.transform = "translateX(" + Math.max(-20, Math.min(320, dx)) + "px) rotate(" + Math.min(6, dx / 40) + "deg)";
        },
        up: function (dx) {
          if (Math.abs(dx) > 110) {
            var r = NH.play.takePanel(cur);
            if (r.ok) { wrap.style.transform = "translateX(120%)"; setTimeout(render, 140); }
            else { wrap.style.transform = ""; toast(r.error, "bad"); }
          } else {
            wrap.style.transform = "";
            if (m().screws.some(function (s) { return s; })) toast("فك البراغي الأول.", "bad");
            else toast("اسحب الغطا لبرّه.", "");
          }
        }
      });
    });
    return wrap;
  }

  /* ---------------- interior ---------------- */
  function slotEl(slot) {
    var part = NH.play.partIn(cur, slot);
    var cls = "rp-slot s-" + slot + (part ? (part.broken ? " bad" : " full") : " empty");
    var b = el("div", { class: cls }, [
      el("span", { class: "rp-slot-name", text: NH.play.slotName(slot) }),
      el("span", { class: "rp-slot-part", text: part ? part.name : "فاضي" })
    ]);
    b.dataset.slot = slot;

    if (part) {
      b.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        startDrag(ev, {
          label: part.name,
          up: function (dx, dy, e, moved) {
            if (!moved) { openSlot(slot); return; }
            var t = dropTarget(e.clientX, e.clientY);
            if (t.kind === "tray") {
              var r = NH.play.remove(cur, slot);
              if (r.ok) { toast("شلت " + part.name + ".", "good"); render(); }
              else toast(r.error, "bad");
            } else if (t.kind === "slot" && t.slot !== slot) {
              toast("القطعة دي بتاعت " + NH.play.slotName(slot) + ".", "bad");
            }
          }
        });
      });
    } else {
      b.addEventListener("click", function () { openSlot(slot); });
    }
    return b;
  }

  function cableEl() {
    var plugged = m().cable;
    var b = el("div", { class: "rp-cable" + (plugged ? "" : " off") }, [
      el("div", { class: "rp-wire" }),
      el("div", { class: "rp-plug" }, [el("span", { class: "rp-plug-label", text: "SATA" })])
    ]);
    b.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      startDrag(ev, {
        move: function (dx, dy) {
          b.style.transform = "translate(" + dx + "px," + dy + "px)";
        },
        up: function (dx, dy, e, moved) {
          b.style.transform = "";
          if (!moved) { toast(plugged ? "اسحب الفيشة لبرّه تفصلها." : "اسحبها على مكانها تركب.", ""); return; }
          if (plugged) {
            if (Math.hypot(dx, dy) > 45) {
              NH.play.setCable(cur, false);
              toast("فصلت كابل الهارد.", "good");
              render();
            }
          } else {
            var t = dropTarget(e.clientX, e.clientY);
            if (t.kind === "slot" && t.slot === "storage") {
              NH.play.setCable(cur, true);
              toast("الكابل ركب.", "good");
              render();
            } else {
              toast("الفيشة بتركب على الهارد.", "bad");
            }
          }
        }
      });
    });
    return b;
  }

  function insideView() {
    var board = el("div", { class: "rp-board" }, [el("div", { class: "rp-board-glow" })]);
    board.style.backgroundImage = "url(" + NH.art.box("case_inside").url + ")";
    NH.play.SLOTS.forEach(function (s) { board.appendChild(slotEl(s)); });
    board.appendChild(cableEl());
    return board;
  }

  /* ---------------- parts box + tray ---------------- */
  function boxEl() {
    var box = el("div", { class: "rp-box", id: "rp-box" }, [
      el("div", { class: "rp-box-title", text: "علبة القطع" })
    ]);
    var row = el("div", { class: "rp-box-row" });
    NH.parts.tray.forEach(function (p) {
      var chip = el("div", { class: "rp-chip", "data-part": p.id }, [
        el("span", { class: "rp-chip-name", text: p.name }),
        el("span", { class: "rp-chip-note", text: p.note || "" })
      ]);
      chip.addEventListener("pointerdown", function (ev) {
        if (m().panel) { toast("الغطا راكب. فكّه الأول.", "bad"); return; }
        ev.preventDefault();
        startDrag(ev, {
          label: p.name,
          up: function (dx, dy, e, moved) {
            if (!moved) { toast("اسحب القطعة على مكانها.", ""); return; }
            var t = dropTarget(e.clientX, e.clientY);
            if (t.kind !== "slot") { toast("اسحبها على مكانها في الجهاز.", "bad"); return; }
            var r = NH.play.fit(cur, t.slot, p.id);
            if (r.ok) { toast("ركّبت " + p.name + ".", "good"); render(); }
            else toast(r.error, "bad");
          }
        });
      });
      row.appendChild(chip);
    });
    box.appendChild(row);
    return box;
  }

  function trayEl() {
    var tray = el("div", { class: "rp-tray", id: "rp-tray" }, [
      el("span", { class: "rp-tray-title", text: "العلبة" })
    ]);
    var items = m().tray;
    if (!items.length) tray.appendChild(el("span", { class: "rp-tray-empty", text: "فاضية" }));
    items.forEach(function (it, idx) {
      var isScrew = it.kind === "screw";
      var part = isScrew ? null : NH.parts.byId[it.id];
      var chip = el("div", { class: "rp-chip small" + (isScrew ? " screw" : "") }, [
        el("span", { class: "rp-chip-name", text: isScrew ? "برغي" : part.name })
      ]);
      chip.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        if (isScrew) {
          startDrag(ev, {
            label: "برغي",
            up: function (dx, dy, e, moved) {
              if (!moved) { toast("اسحب البرغي على مكانه في الغطا.", ""); return; }
              var t = dropTarget(e.clientX, e.clientY);
              if (t.kind !== "hole") { toast("البرغي بيركب في الغطا.", "bad"); return; }
              var r = NH.play.screwBack(cur, t.i);
              if (r.ok) { toast("البرغي ركب.", "good"); render(); }
              else toast(r.error, "bad");
            }
          });
        } else {
          startDrag(ev, {
            label: part.name,
            up: function (dx, dy, e, moved) {
              if (!moved) return;
              var t = dropTarget(e.clientX, e.clientY);
              if (t.kind !== "slot") { toast("اسحبها على مكانها في الجهاز.", "bad"); return; }
              var r = NH.play.fit(cur, t.slot, it.id);
              if (r.ok) {
                m().tray.splice(idx, 1);
                toast("ركّبت " + part.name + ".", "good");
                render();
              } else toast(r.error, "bad");
            }
          });
        }
      });
      tray.appendChild(chip);
    });
    return tray;
  }

  /* ---------------- slot sheet (plain list, still there for a quick swap) ---------------- */
  function openSlot(slot) {
    if (m().panel) { toast("فك الغطا الأول.", "bad"); return; }
    var part = NH.play.partIn(cur, slot);
    var body = [];
    body.push(el("p", { class: "muted", text: "المكان: " + NH.play.slotName(slot) + " — " + (part ? part.name : "فاضي") }));
    var kids = [];
    if (part) {
      var out = el("button", { class: "btn", text: "شيل القطعة" });
      out.addEventListener("click", function () {
        var r = NH.play.remove(cur, slot);
        NH.ui.closeDialog();
        if (!r.ok) toast(r.error, "bad"); else toast("شلت القطعة.", "good");
        render();
      });
      kids.push(out);
    }
    NH.parts.ofKind(NH.play.slotKind(slot)).forEach(function (p) {
      var b = el("button", { class: "btn", text: "ركّب: " + p.name + (p.note ? " — " + p.note : "") });
      b.addEventListener("click", function () {
        var r = NH.play.fit(cur, slot, p.id);
        NH.ui.closeDialog();
        if (!r.ok) toast(r.error, "bad"); else toast("ركّبت " + p.name + ".", "good");
        render();
      });
      kids.push(b);
    });
    body.push(el("div", { class: "col" }, kids));
    NH.ui.dialog({ title: NH.play.slotName(slot), body: body, hideFoot: true, closeLabel: "تمام", onOk: function () { return true; } });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var mm = m();
    if (mm.panel === false) { toast("الغطا مفتوح. اقفله الأول.", "bad"); return; }
    if (mm.screws.some(function (s) { return !s; })) { toast("فيه براغي مش مربوطة.", "bad"); return; }

    var d = NH.play.diagnose(cur);
    var overlay = el("div", { class: "rp-boot", id: "rp-boot" }, [
      el("div", { class: "rp-crt" }, [
        el("div", { class: "rp-crt-head", text: "NILE-OS · POST" }),
        el("pre", { class: "rp-log", id: "rp-log" })
      ])
    ]);
    document.getElementById("case").appendChild(overlay);
    var log = overlay.querySelector("#rp-log");
    var i = 0;
    function step() {
      if (i >= d.lines.length) { done(); return; }
      var ln = d.lines[i++];
      var row = el("div", { class: "rp-line " + (ln.kind || ""), text: ln.t });
      log.appendChild(row);
      log.scrollTop = log.scrollHeight;
      setTimeout(step, ln.kind === "bad" ? 420 : 230);
    }
    function done() {
      var foot = el("div", { class: "rp-boot-foot" });
      if (d.ok) {
        var r = NH.play.power(cur);
        foot.appendChild(el("div", { class: "rp-boot-ok", text: r.ok ? "الجهاز فتح." : "مافتحش." }));
        if (r.ok) {
          foot.appendChild(el("p", { class: "muted", text: "شكراً، والله كنت هتجنن. · +20 نقطة" }));
          var b = el("button", { class: "btn primary", text: "أرجع للمكتب" });
          b.addEventListener("click", function () { overlay.remove(); NH.case.close(); });
          foot.appendChild(b);
        }
      } else {
        foot.appendChild(el("div", { class: "rp-boot-bad", text: "مافتحش." }));
        if (d.why) foot.appendChild(el("p", { class: "muted", text: d.why }));
        var b2 = el("button", { class: "btn primary", text: "أفتح الكيس تاني" });
        b2.addEventListener("click", function () { overlay.remove(); openUp(); });
        foot.appendChild(b2);
      }
      overlay.appendChild(foot);
      if (NH.refreshAll) NH.refreshAll();
    }
    setTimeout(step, 260);
  }

  function openUp() {
    var mm = m();
    mm.screws.forEach(function (s, i) { if (s) NH.play.unscrew(cur, i); });
    NH.play.takePanel(cur);
    render();
  }

  /* ---------------- screen ---------------- */
  function render() {
    var p = NH.play.person(cur), mm = m();
    document.getElementById("case-who").textContent = p.name + " · " + p.role;
    document.getElementById("case-pc").textContent = p.host;

    var host = document.getElementById("rp-stage");
    host.innerHTML = "";
    host.appendChild(mm.panel ? panelView() : insideView());
    host.className = "rp-stage " + (mm.panel ? "shut" : "open");

    var trayHost = document.getElementById("rp-trayhost");
    trayHost.innerHTML = "";
    trayHost.appendChild(trayEl());

    var boxHost = document.getElementById("rp-boxhost");
    boxHost.innerHTML = "";
    if (!mm.panel) boxHost.appendChild(boxEl());

    var close = document.getElementById("case-close");
    close.classList.toggle("hidden", mm.panel);
    var power = document.getElementById("case-power");
    power.disabled = !mm.panel || mm.screws.some(function (s) { return !s; });

    var fault = document.getElementById("case-fault");
    if (mm.fixed) fault.textContent = "الجهاز شغال تمام.";
    else {
      var f = NH.faultById(mm.fault);
      fault.textContent = f ? "العَرَض: " + f.symptom : "";
    }
    var hint = document.getElementById("case-hint");
    if (mm.fixed) hint.textContent = "الجهاز خلص.";
    else if (mm.panel && mm.screws.some(function (s) { return s; })) {
      var left = mm.screws.filter(function (s) { return s; }).length;
      hint.textContent = "لف المفك على كل برغي في الغطا — فاضل " + left;
    }
    else if (mm.panel) hint.textContent = "اسحب الغطا لبرّه.";
    else hint.textContent = "اسحب القطع من العلبة على مكانها، والفيشة على الهارد.";
  }

  function guide() {
    var rows = NH.faults.map(function (f) {
      return el("div", { class: "guide-row" }, [
        el("div", { class: "guide-sym", text: f.symptom }),
        el("div", { class: "guide-fix", text: "بص على: " + NH.play.slotName(f.slot) + " — " + f.tell })
      ]);
    });
    rows.push(el("p", { class: "guide-credit" }, [
      "الرسومات من باكات مجانية بترخيص ",
      el("span", { class: "ltr", text: "CC0" }),
      ": Kestrelwick · Pulse · isaiah658 · semtex99 · Kenney"
    ]));
    NH.ui.dialog({ title: "دليل الأعطال", body: rows, hideFoot: true, closeLabel: "تمام", onOk: function () { return true; } });
  }

  NH.case = {
    guide: guide,
    open: function (pid) {
      cur = pid;
      var mm = NH.play.machine(pid);
      if (!mm.fixed && !mm.fault) NH.play.hear(pid);
      document.getElementById("office").classList.add("hidden");
      document.getElementById("case").classList.remove("hidden");
      document.getElementById("app").classList.add("on-case");
      render();
    },
    close: function () {
      document.getElementById("case").classList.add("hidden");
      document.getElementById("office").classList.remove("hidden");
      document.getElementById("app").classList.remove("on-case");
      NH.refreshAll && NH.refreshAll();
    },
    init: function () {
      document.getElementById("case-back").addEventListener("click", function () { NH.case.close(); });
      document.getElementById("case-guide").addEventListener("click", guide);
      document.getElementById("case-close").addEventListener("click", function () {
        var r = NH.play.fitPanel(cur);
        if (!r.ok) { toast(r.error, "bad"); return; }
        render();
      });
      document.getElementById("case-power").addEventListener("click", boot);
    }
  };
})();
