/* NH.play — the loop: each person has a machine, each machine has a fault, and
   the fault is only fixed when the right part is sitting in the right slot, the
   drive is plugged, and the panel is back on with its four screws. */
(function () {
  window.NH = window.NH || {};
  var SLOTS = ["cooler", "ram1", "ram2", "storage", "psu"];
  var SLOT_NAME = {
    cooler: "المبرد", ram1: "الرام الأولى", ram2: "الرام التانية",
    storage: "الهارد", psu: "الباور"
  };
  var SLOT_CODE = { cooler: "FAN1", ram1: "DIMM_A1", ram2: "DIMM_B1", storage: "SATA 0", psu: "PSU" };
  var SLOT_KIND = { cooler: "cooler", ram1: "ram", ram2: "ram", storage: "storage", psu: "psu" };
  var S = null;

  function blankMachine() {
    return {
      slots: { cooler: "cooler-stock", ram1: "ram-8", ram2: "ram-8", storage: "ssd-256", psu: "psu-600" },
      fault: null, fixed: false, heard: false,
      screws: [true, true, true, true],
      panel: true,
      cable: true,
      tray: []
    };
  }

  function blank() {
    var machines = {};
    NH.people.forEach(function (p) { machines[p.id] = blankMachine(); });
    return { points: 0, fixed: 0, machines: machines, pool: [], told: {} };
  }

  function person(id) {
    for (var i = 0; i < NH.people.length; i++) if (NH.people[i].id === id) return NH.people[i];
    return null;
  }

  function save() { if (NH.progress && NH.progress.saveSoon) NH.progress.saveSoon(); }

  NH.play = {
    SLOTS: SLOTS,
    SLOT_NAME: SLOT_NAME,
    SLOT_CODE: SLOT_CODE,
    SLOT_KIND: SLOT_KIND,

    init: function (saved) {
      S = saved && saved.machines ? saved : blank();
      NH.people.forEach(function (p) {
        var m = S.machines[p.id];
        if (!m) { S.machines[p.id] = blankMachine(); return; }
        if (!m.screws) m.screws = [true, true, true, true];
        if (typeof m.panel !== "boolean") m.panel = true;
        if (typeof m.cable !== "boolean") m.cable = true;
        if (!m.tray) m.tray = [];
      });
      if (!S.pool || !S.pool.length) {
        S.pool = NH.faults.map(function (f) { return f.id; });
        for (var i = S.pool.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = S.pool[i]; S.pool[i] = S.pool[j]; S.pool[j] = t;
        }
      }
      return S;
    },

    state: function () { return S; },
    person: person,
    machine: function (pid) { return S.machines[pid]; },
    slotName: function (slot) { return SLOT_NAME[slot] || slot; },
    slotCode: function (slot) { return SLOT_CODE[slot] || slot; },
    slotKind: function (slot) { return SLOT_KIND[slot]; },
    partIn: function (pid, slot) {
      var m = S.machines[pid];
      return m && m.slots[slot] ? NH.parts.byId[m.slots[slot]] : null;
    },

    /* The first time he walks up to someone, they have a problem. */
    hear: function (pid) {
      var m = S.machines[pid], p = person(pid);
      if (!m || m.fixed) return null;
      if (!m.fault) {
        var id = S.pool.length ? S.pool.shift() : NH.faults[Math.floor(Math.random() * NH.faults.length)].id;
        var f = NH.faultById(id);
        m.fault = f.id;
        for (var k in f.start) m.slots[k] = f.start[k];
      }
      m.heard = true;
      return NH.faultById(m.fault);
    },

    /* ---- the physical bits ---- */
    unscrew: function (pid, i) {
      var m = S.machines[pid];
      if (!m || !m.panel) return { ok: false, error: "الغطا مش راكب أصلاً." };
      if (!m.screws[i]) return { ok: false, error: "البرغي ده محلول." };
      m.screws[i] = false;
      m.tray.push({ kind: "screw" });
      save();
      return { ok: true };
    },

    screwBack: function (pid, i) {
      var m = S.machines[pid];
      if (!m) return { ok: false, error: "مفيش جهاز." };
      if (!m.panel) return { ok: false, error: "ركّب الغطا الأول." };
      if (m.screws[i]) return { ok: false, error: "البرغي راكب." };
      var at = -1;
      for (var k = 0; k < m.tray.length; k++) if (m.tray[k].kind === "screw") { at = k; break; }
      if (at < 0) return { ok: false, error: "مفيش براغي في العلبة." };
      m.tray.splice(at, 1);
      m.screws[i] = true;
      save();
      return { ok: true };
    },

    takePanel: function (pid) {
      var m = S.machines[pid];
      if (!m) return { ok: false, error: "مفيش جهاز." };
      for (var i = 0; i < m.screws.length; i++) {
        if (m.screws[i]) return { ok: false, error: "فيه براغي لسه راكبة." };
      }
      m.panel = false;
      save();
      return { ok: true };
    },

    fitPanel: function (pid) {
      var m = S.machines[pid];
      if (!m) return { ok: false, error: "مفيش جهاز." };
      m.panel = true;
      save();
      return { ok: true };
    },

    /* everything open at once, the way the case screen leaves it after a failed boot */
    openUp: function (pid) {
      var m = S.machines[pid];
      if (!m) return { ok: false, error: "مفيش جهاز." };
      m.screws.forEach(function (s, i) { if (s) NH.play.unscrew(pid, i); });
      m.panel = false;
      m.cable = false;
      save();
      return { ok: true };
    },

    setCable: function (pid, on) {
      var m = S.machines[pid];
      if (!m) return { ok: false, error: "مفيش جهاز." };
      m.cable = !!on;
      save();
      return { ok: true };
    },

    remove: function (pid, slot) {
      var m = S.machines[pid];
      if (!m) return { ok: false, error: "مفيش جهاز." };
      if (m.panel) return { ok: false, error: "الغطا راكب. فكّه الأول." };
      if (!m.slots[slot]) return { ok: false, error: "المكان فاضي أصلاً." };
      if (slot === "storage" && m.cable) return { ok: false, error: "افصل كابل الكهربا عن الهارد الأول." };
      var id = m.slots[slot];
      m.slots[slot] = null;
      m.tray.push({ kind: "part", id: id });
      save();
      return { ok: true, id: id };
    },

    fit: function (pid, slot, partId) {
      var m = S.machines[pid], part = NH.parts.byId[partId];
      if (!m) return { ok: false, error: "مفيش جهاز." };
      if (m.panel) return { ok: false, error: "الغطا راكب. فكّه الأول." };
      if (!part) return { ok: false, error: "مفيش القطعة دي في العلبة." };
      if (part.broken) return { ok: false, error: "القطعة دي بايظة، مش هتركبها." };
      if (part.kind !== SLOT_KIND[slot]) return { ok: false, error: "القطعة دي مش بتدخل في المكان ده." };
      if (slot === "storage" && m.cable) {
        return { ok: false, error: "كابل الكهربا لسه في الهارد القديم. افصله الأول." };
      }
      var old = m.slots[slot];
      m.slots[slot] = partId;
      if (old) m.tray.push({ kind: "part", id: old });
      save();
      return { ok: true };
    },

    /* Are the parts themselves right? (what the inside of the case has to say) */
    checkSlots: function (pid) {
      var m = S.machines[pid];
      if (!m) return { ok: false, why: "مفيش جهاز." };
      var empty = SLOTS.filter(function (s) { return !m.slots[s]; });
      if (empty.length) {
        return { ok: false, why: "الجهاز ناقصه " + empty.map(function (s) { return SLOT_NAME[s]; }).join(" و") + "." };
      }
      var f = NH.faultById(m.fault);
      if (!f) return { ok: true };
      if (f.accept.indexOf(m.slots[f.slot]) === -1) {
        return { ok: false, why: "لسه فيه حاجة مش مظبوطة. " + f.tell };
      }
      return { ok: true };
    },

    /* What is wrong right now, from the machine's real state. */
    check: function (pid) {
      var m = S.machines[pid];
      if (!m) return { ok: false, why: "مفيش جهاز." };
      if (!m.panel) return { ok: false, why: "الغطا مش راكب." };
      var loose = 0;
      m.screws.forEach(function (s) { if (!s) loose++; });
      if (loose) return { ok: false, why: "فيه " + loose + " برغي مش مربوط." };
      if (!m.cable) return { ok: false, why: "كابل كهربا الهارد مفصول." };
      return NH.play.checkSlots(pid);
    },

    power: function (pid) {
      var m = S.machines[pid];
      if (!m) return { ok: false, why: "مفيش جهاز." };
      var r = NH.play.check(pid);
      if (r.ok && !m.fixed) {
        m.fixed = true;
        S.fixed += 1;
        S.points += 20;
        save();
      }
      return r;
    },

    /* The boot log: what the machine itself says, line by line. */
    diagnose: function (pid) {
      var m = S.machines[pid];
      var lines = [], beep = 1;
      function add(t, kind) { lines.push({ t: t, kind: kind || "" }); }

      add("NILE " + (person(pid) ? person(pid).host : "") + "  BIOS v1.4", "dim");
      add("CPU .............. OK");

      var f = NH.faultById(m.fault);
      var empty = SLOTS.filter(function (s) { return !m.slots[s]; });
      var memEmpty = empty.filter(function (s) { return s === "ram1" || s === "ram2"; });
      var memBad = m.slots.ram1 === "ram-4-dead" || m.slots.ram2 === "ram-4-dead";

      if (empty.indexOf("psu") >= 0) {
        add("POWER RAIL ...... NO SUPPLY");
        add("SYSTEM HALTED", "bad");
        return { ok: false, beep: 0, lines: lines, why: "مفيش باور خالص. مافيش صوت ولا لمبة." };
      }
      add("POWER RAIL ...... 12V OK");

      if (memEmpty.length || memBad) {
        function dimm(slot) {
          var p = NH.parts.byId[m.slots[slot]];
          if (!p) return "NOT DETECTED";
          return p.broken ? "FAILED" : "8192 MB";
        }
        add("DIMM_A1 ......... " + dimm("ram1"));
        add("DIMM_B1 ......... " + dimm("ram2"));
        add("MEMORY TEST ..... FAILED", "bad");
        add("BEEP: 1-3-3  MEMORY ERROR", "bad");
        add("SYSTEM HALTED", "bad");
        return { ok: false, beep: 3, lines: lines, why: "البيب ده معناه مشكلة في الرام." };
      }
      add("MEMORY TEST ..... " + (m.slots.ram1 && m.slots.ram2 ? "16384 MB OK" : "8192 MB OK"));

      if (empty.indexOf("cooler") >= 0) {
        add("CPU FAN ......... NOT DETECTED", "bad");
        add("BEEP: 1-2  FAN ERROR", "bad");
        add("SYSTEM HALTED — CPU TOO HOT", "bad");
        return { ok: false, beep: 2, lines: lines, why: "المبرد مش راكب. الجهاز بيقف قبل ما يسخن." };
      }
      add("CPU FAN ......... 1420 RPM");

      if (!m.cable) {
        add("SATA 0 .......... NO DEVICE", "bad");
        add("BOOT DEVICE NOT FOUND", "bad");
        add("SYSTEM HALTED", "bad");
        return { ok: false, beep: 0, lines: lines, why: "مفيش كابل على الهارد، فالجهاز مش شايفه." };
      }

      var drive = NH.parts.byId[m.slots.storage];
      if (!drive) {
        add("SATA 0 .......... EMPTY", "bad");
        add("BOOT DEVICE NOT FOUND", "bad");
        add("SYSTEM HALTED", "bad");
        return { ok: false, beep: 0, lines: lines, why: "مفيش هارد في الجهاز." };
      }
      add("SATA 0 .......... " + drive.name);

      if (f && f.accept.indexOf(m.slots[f.slot]) === -1) {
        if (f.id === "storage-dead") {
          add("READ ERROR AT LBA 0", "bad");
          add("BOOT DEVICE NOT FOUND", "bad");
          add("SYSTEM HALTED", "bad");
          return { ok: false, beep: 0, lines: lines, why: "الهارد بيرد بأخطاء قراءة." };
        }
        if (f.id === "slow-hdd") {
          add("S.M.A.R.T ........ WARNING", "bad");
          add("BOOTING (4 MIN 12 S)", "bad");
          add("SYSTEM HALTED — TIMEOUT", "bad");
          return { ok: false, beep: 0, lines: lines, why: "الهارد بيقرا ببطء شديد، الجهاز بيقف في النص." };
        }
        if (f.id === "psu-weak") {
          add("POST OK");
          add("BOOTING NILE-OS ...");
          add("POWER RAIL 12V DROPPED TO 10.4V", "bad");
          add("SYSTEM SHUT DOWN UNEXPECTEDLY", "bad");
          return { ok: false, beep: 0, lines: lines, why: "الباور بيفصل تحت الحمل." };
        }
        add("POST OK");
        add("DEVICE NOT READY", "bad");
        return { ok: false, beep: 1, lines: lines, why: "لسه فيه حاجة مش مظبوطة." };
      }

      add("S.M.A.R.T ........ OK");
      add("POST OK");
      add("BOOTING NILE-OS ...");
      add("LOGIN: nile\\it", "good");
      return { ok: true, beep: 1, lines: lines, why: "" };
    },

    snapshot: function () {
      return { points: S.points, fixed: S.fixed, machines: S.machines, pool: S.pool, told: S.told };
    },

    restore: function (data) {
      if (!data || !data.machines) return false;
      S = { points: data.points || 0, fixed: data.fixed || 0, machines: data.machines, pool: data.pool || [], told: data.told || {} };
      NH.people.forEach(function (p) { if (!S.machines[p.id]) S.machines[p.id] = blankMachine(); });
      return true;
    },

    reset: function () { S = blank(); NH.play.init(); }
  };
})();
